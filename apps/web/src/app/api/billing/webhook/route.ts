import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool, isDatabaseConfigured } from "@/lib/db";
import { PLAN_DURATION_DAYS, normalizePlan } from "@/modules/billing/entitlements";

export const runtime = "nodejs";

const webhookSchema = z.object({
  eventId: z.string().min(1).max(160),
  eventType: z.string().min(1).max(120),
  userId: z.string().uuid(),
  plan: z.enum(["free", "sprint_7d", "pro_monthly", "pass_90d", "lifetime"]),
  regionCode: z.enum(["US", "UK", "EU", "CA", "AU", "IN", "ROW"]).default("US"),
  currency: z.string().min(3).max(4).default("USD"),
  externalSubscriptionId: z.string().max(160).optional(),
  status: z.enum(["active", "past_due", "cancelled", "expired"]).default("active"),
});

function verifySignature(secret: string, payload: string, providedHex: string): boolean {
  if (!secret || !providedHex) return false;
  const expectedHex = createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(providedHex.trim().toLowerCase(), "hex");
  const b = Buffer.from(expectedHex, "hex");
  if (a.length === 0 || a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Provider-agnostic billing webhook using HMAC-SHA256 signature verification
 * (matching services/api/internal/billing/billing.go). Idempotent via
 * billing_events.external_event_id.
 */
export async function POST(request: Request) {
  const secret = (process.env.BILLING_WEBHOOK_SECRET ?? "").trim();
  const provider = (process.env.BILLING_PROVIDER ?? "paddle").trim().toLowerCase();

  if (!secret || !isDatabaseConfigured()) {
    return NextResponse.json(
      { error: { code: "billing_unconfigured", message: "Webhook secret or database not configured." } },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const sig =
    request.headers.get("x-billing-signature") ??
    request.headers.get("x-webhook-signature") ??
    "";

  if (!verifySignature(secret, rawBody, sig)) {
    return NextResponse.json(
      { error: { code: "invalid_signature", message: "Invalid webhook signature." } },
      { status: 401 },
    );
  }

  let event: z.infer<typeof webhookSchema>;
  try {
    event = webhookSchema.parse(JSON.parse(rawBody));
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_payload", message: "Malformed webhook payload." } },
      { status: 400 },
    );
  }

  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("begin");

    const inserted = await client.query(
      `insert into billing_events (provider, external_event_id, user_id, event_type, payload_json)
       values ($1, $2, $3, $4, $5::jsonb)
       on conflict (external_event_id) do nothing
       returning id`,
      [provider, event.eventId, event.userId, event.eventType, rawBody],
    );

    if (inserted.rowCount === 0) {
      await client.query("commit");
      return NextResponse.json({ ok: true, duplicate: true });
    }

    const plan = event.status === "active" ? normalizePlan(event.plan) : "free";
    const expiresAt =
      plan === "free"
        ? null
        : new Date(Date.now() + PLAN_DURATION_DAYS[plan] * 86_400_000).toISOString();

    await client.query(
      `update users
          set plan = $2,
              plan_expires_at = $3,
              updated_at = now()
        where id = $1`,
      [event.userId, plan, expiresAt],
    );

    if (event.externalSubscriptionId) {
      await client.query(
        `insert into subscriptions
           (user_id, provider, external_subscription_id, plan_code, region_code, currency, status, current_period_end)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         on conflict (external_subscription_id) do update set
           plan_code = excluded.plan_code,
           status = excluded.status,
           current_period_end = excluded.current_period_end,
           updated_at = now()`,
        [
          event.userId,
          provider,
          event.externalSubscriptionId,
          plan,
          event.regionCode,
          event.currency,
          event.status,
          expiresAt,
        ],
      );
    }

    await client.query("commit");
    return NextResponse.json({ ok: true, plan, expiresAt });
  } catch (err) {
    await client.query("rollback");
    const msg = err instanceof Error ? err.message : "Webhook processing failed.";
    return NextResponse.json({ error: { code: "webhook_error", message: msg } }, { status: 500 });
  } finally {
    client.release();
  }
}
