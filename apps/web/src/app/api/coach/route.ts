import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { redactPii, restorePii } from "@/lib/pii";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";
import { isExternalModelEnabled, runRedactedCompletion } from "@/modules/ai-gateway";
import { getEntitlements } from "@/modules/billing/entitlements";

export const runtime = "nodejs";

/**
 * Explicit HTTPS provider allowlist for optional user-supplied free-tier keys.
 * Prevents SSRF by never fetching arbitrary user-supplied URLs.
 */
const ALLOWED_PROVIDERS: Record<
  "gemini" | "groq" | "openrouter",
  { baseUrl: string; defaultModel: string }
> = {
  gemini: {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash",
  },
  groq: {
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
  },
  openrouter: {
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "google/gemini-2.0-flash-exp:free",
  },
};

const cardSchema = z.object({
  id: z.string(),
  title: z.string().max(120),
  kind: z.enum(["skill", "project"]),
  column: z.enum(["todo", "learning", "done"]),
  priority: z.enum(["core", "optional"]),
  week: z.number().int().min(1).max(52),
  hours: z.number().min(1).max(120),
  note: z.string().max(400).optional(),
});

const requestSchema = z.object({
  prompt: z.string().trim().min(1).max(4000),
  board: z.object({
    name: z.string().max(80),
    goal: z.string().max(300),
    weeklyHours: z.number().min(1).max(60),
    targetWeeks: z.number().int().min(1).max(104).nullable(),
    cards: z.array(cardSchema).max(60),
  }),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "coach"]),
        text: z.string().max(1000),
      }),
    )
    .max(10)
    .optional(),
  byo: z
    .object({
      provider: z.enum(["gemini", "groq", "openrouter"]),
      apiKey: z.string().trim().min(10).max(256),
      model: z.string().trim().min(2).max(100).optional(),
    })
    .optional(),
});

const operationSchema = z.object({
  op: z.enum(["add", "update", "remove", "move", "set_meta", "clear"]),
  cardId: z.string().optional(),
  matchTitle: z.string().optional(),
  title: z.string().optional(),
  kind: z.enum(["skill", "project"]).optional(),
  column: z.enum(["todo", "learning", "done"]).optional(),
  priority: z.enum(["core", "optional"]).optional(),
  week: z.number().optional(),
  hours: z.number().optional(),
  note: z.string().optional(),
  practiceTask: z.string().optional(),
  resources: z.array(z.object({ title: z.string(), url: z.string() })).optional(),
  subtasks: z.array(z.string()).optional(),
  name: z.string().optional(),
  goal: z.string().optional(),
  weeklyHours: z.number().optional(),
  targetWeeks: z.number().nullable().optional(),
});

const aiReplySchema = z.object({
  reply: z.string().min(1).max(2500),
  operations: z.array(operationSchema).max(25).default([]),
});

const SYSTEM_PROMPT = `You are Coach, a practical personal career & learning planner.
Given the user's current board JSON and message, return ONLY valid JSON matching:
{
  "reply": "Clear, concise, honest coaching answer (plain text, no markdown code fences).",
  "operations": [
    // Optional mutations to apply to the board. Use [] for pure Q&A.
    // Supported ops:
    // { "op": "set_meta", "name"?: string, "goal"?: string, "weeklyHours"?: number, "targetWeeks"?: number|null }
    // { "op": "add", "title": string, "kind": "skill"|"project", "column": "todo"|"learning"|"done", "priority": "core"|"optional", "week"?: number, "hours": number, "note": string, "practiceTask"?: string, "subtasks"?: string[], "resources"?: [{"title":string,"url":"https://..."}] }
    // { "op": "update", "cardId"?: string, "matchTitle"?: string, "title"?: string, "hours"?: number, "priority"?: "core"|"optional", "week"?: number, "note"?: string, "column"?: "todo"|"learning"|"done", "subtasks"?: string[] }
    // { "op": "move", "cardId"?: string, "matchTitle"?: string, "column"?: "todo"|"learning"|"done", "week"?: number }
    // { "op": "remove", "cardId"?: string, "matchTitle"?: string }
    // { "op": "clear" }
  ]
}
Rules:
- Respect the user's weekly hours and target weeks! Keep total remaining hours realistic (<= targetWeeks * weeklyHours when specified).
- If the user says they already know a skill, mark matching cards "done" or skip them.
- Keep plans focused (typically 5-9 concrete cards) with real practice subtasks.
- Never invent fake URLs. Only include resource URLs you are certain exist (official docs).
- Return strictly raw JSON without surrounding text or fences.`;

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Invalid JSON response from model");
  }
}

export async function GET() {
  return NextResponse.json({
    serverAiEnabled: isExternalModelEnabled(),
    providers: Object.entries(ALLOWED_PROVIDERS).map(([id, cfg]) => ({
      id,
      defaultModel: cfg.defaultModel,
    })),
  });
}

export async function POST(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  const rl = checkRateLimit(`coach:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  let body: z.infer<typeof requestSchema>;
  try {
    body = requestSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid coach request payload." }, { status: 400 });
  }

  const hasServer = isExternalModelEnabled();
  if (!hasServer && !body.byo) {
    return NextResponse.json({ available: false }, { status: 200 });
  }

  // Server-funded AI requires an active paid plan when accounts are live.
  // Users supplying their own free-tier API key can always run Coach directly.
  if (!body.byo && isDatabaseConfigured()) {
    const user = await getCurrentUser();
    const ent = getEntitlements(user?.plan ?? "free", user?.planExpiresAt ?? null);
    if (!ent.coachServerAi) {
      return NextResponse.json(
        {
          error: "Built-in live AI coaching is included on paid plans. Upgrade or connect your own free-tier API key under Model settings.",
          upgradeRequired: true,
        },
        { status: 402 },
      );
    }
  }

  const historyText = (body.history ?? [])
    .slice(-6)
    .map((m) => `${m.role === "user" ? "User" : "Coach"}: ${m.text}`)
    .join("\n");

  const userPrompt = [
    `Current board JSON:\n${JSON.stringify(body.board)}`,
    historyText ? `Recent conversation:\n${historyText}` : "",
    `Latest user message:\n${body.prompt}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  try {
    let rawText = "";
    let usedModel = "";

    if (body.byo) {
      const cfg = ALLOWED_PROVIDERS[body.byo.provider];
      const model = body.byo.model || cfg.defaultModel;
      const redacted = redactPii(userPrompt);
      const upstream = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${body.byo.apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.25,
          max_tokens: 1400,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: redacted.redactedText },
          ],
        }),
        signal: AbortSignal.timeout(30_000),
      });

      if (!upstream.ok) {
        const msg =
          upstream.status === 401 || upstream.status === 403
            ? "Invalid API key for selected provider."
            : upstream.status === 429
              ? "Provider rate limit reached. Try again shortly."
              : `Provider returned HTTP ${upstream.status}.`;
        return NextResponse.json({ error: msg }, { status: 502 });
      }

      const payload = (await upstream.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = restorePii(payload.choices?.[0]?.message?.content ?? "", redacted.map);
      usedModel = model;
    } else {
      const res = await runRedactedCompletion({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt,
        maxOutputTokens: 1400,
      });
      rawText = res.text;
      usedModel = res.model;
    }

    const parsed = aiReplySchema.safeParse(extractJsonObject(rawText));
    if (!parsed.success) {
      return NextResponse.json({
        available: true,
        reply: rawText.trim().slice(0, 2000) || "I couldn't parse structured board updates from the model.",
        operations: [],
        model: usedModel,
        source: "ai",
      });
    }

    return NextResponse.json({
      available: true,
      reply: parsed.data.reply,
      operations: parsed.data.operations,
      model: usedModel,
      source: "ai",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Coach request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
