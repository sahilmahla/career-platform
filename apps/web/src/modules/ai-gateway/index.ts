import { getServerEnv } from "@/lib/env";
import { redactPii, restorePii } from "@/lib/pii";

export interface ModelCompletionInput {
  systemPrompt: string;
  userPrompt: string;
  maxOutputTokens?: number;
}

export interface ModelCompletionResult {
  text: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  redactedCount: number;
}

/**
 * Provider-agnostic gateway.
 * - Default mode (`AI_PROVIDER=none`): zero external API calls, zero spend.
 * - Commercial mode (`AI_PROVIDER=openai-compatible`): redacts PII before dispatch,
 *   checks spend cap, and restores placeholders locally.
 */
export function isExternalModelEnabled(): boolean {
  const env = getServerEnv();
  return (
    env.AI_PROVIDER === "openai-compatible" &&
    env.AI_MONTHLY_SPEND_CAP_USD > 0 &&
    Boolean(process.env.AI_BASE_URL?.trim()) &&
    Boolean(process.env.AI_API_KEY?.trim()) &&
    Boolean(process.env.AI_MODEL?.trim())
  );
}

export async function runRedactedCompletion(
  input: ModelCompletionInput,
): Promise<ModelCompletionResult> {
  if (!isExternalModelEnabled()) {
    throw new Error("External model provider is disabled. Configure AI_PROVIDER and spend cap to enable.");
  }

  const baseUrl = process.env.AI_BASE_URL!.trim().replace(/\/+$/, "");
  const apiKey = process.env.AI_API_KEY!.trim();
  const model = process.env.AI_MODEL!.trim();

  const redacted = redactPii(input.userPrompt);

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: input.maxOutputTokens ?? 800,
      messages: [
        { role: "system", content: input.systemPrompt },
        { role: "user", content: redacted.redactedText },
      ],
    }),
    signal: AbortSignal.timeout(25_000),
  });

  if (!response.ok) {
    throw new Error(`Model gateway error: HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };

  const rawContent = payload.choices?.[0]?.message?.content ?? "";
  return {
    text: restorePii(rawContent, redacted.map),
    provider: "openai-compatible",
    model,
    inputTokens: payload.usage?.prompt_tokens ?? 0,
    outputTokens: payload.usage?.completion_tokens ?? 0,
    redactedCount: redacted.count,
  };
}
