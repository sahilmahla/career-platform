import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { handleRouteError } from "@/lib/http";
import { formatPlanLabel } from "@/modules/billing/entitlements";

export const runtime = "nodejs";

const checkoutSchema = z.object({
  plan: z.enum(["sprint_7d", "pro_monthly", "pass_90d", "lifetime"]),
  regionCode: z.enum(["US", "UK", "EU", "CA", "AU", "IN", "ROW"]).default("US"),
});

function billingProviderConfig() {
  const provider = (process.env.BILLING_PROVIDER ?? "").trim().toLowerCase();
  const webhookSecret = (process.env.BILLING_WEBHOOK_SECRET ?? "").trim();
  const checkoutUrls: Record<string, string | undefined> = {
    sprint_7d: process.env.BILLING_CHECKOUT_URL_SPRINT_7D?.trim(),
    pro_monthly: process.env.BILLING_CHECKOUT_URL_PRO_MONTHLY?.trim(),
    pass_90d: process.env.BILLING_CHECKOUT_URL_PASS_90D?.trim(),
    lifetime: process.env.BILLING_CHECKOUT_URL_LIFETIME?.trim(),
  };
  const configured = Boolean(
    provider &&
      webhookSecret &&
      (checkoutUrls.sprint_7d || checkoutUrls.pro_monthly || checkoutUrls.pass_90d || checkoutUrls.lifetime),
  );
  return { provider: provider || "paddle", configured, checkoutUrls };
}

export async function GET() {
  const cfg = billingProviderConfig();
  return NextResponse.json({
    billingConfigured: cfg.configured,
    provider: cfg.provider,
    dbConfigured: isDatabaseConfigured(),
  });
}

export async function POST(request: Request) {
  try {
    const body = checkoutSchema.parse(await request.json());
    const cfg = billingProviderConfig();

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          configured: false,
          dbConfigured: false,
          plan: body.plan,
          message:
            "Billing and synced accounts require DATABASE_URL and payment provider keys. Use the local preview plan switch while testing.",
        },
        { status: 200 },
      );
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: { code: "unauthorized", message: "Sign in before upgrading your plan." } },
        { status: 401 },
      );
    }

    const baseCheckoutUrl = cfg.checkoutUrls[body.plan];
    if (!cfg.configured || !baseCheckoutUrl) {
      return NextResponse.json(
        {
          configured: false,
          dbConfigured: true,
          plan: body.plan,
          message: `${formatPlanLabel(body.plan)} checkout is not live yet. Set BILLING_PROVIDER, BILLING_WEBHOOK_SECRET, and checkout URLs to accept real payments.`,
        },
        { status: 200 },
      );
    }

    const target = new URL(baseCheckoutUrl);
    target.searchParams.set("passthrough_user_id", user.id);
    target.searchParams.set("passthrough_plan", body.plan);
    target.searchParams.set("region", body.regionCode);
    target.searchParams.set("email", user.email);

    return NextResponse.json({
      configured: true,
      provider: cfg.provider,
      checkoutUrl: target.toString(),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
