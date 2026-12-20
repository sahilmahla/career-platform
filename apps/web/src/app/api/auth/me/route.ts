import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { handleRouteError } from "@/lib/http";
import { getEntitlements } from "@/modules/billing/entitlements";

export async function GET() {
  try {
    const dbConfigured = isDatabaseConfigured();
    const billingConfigured = Boolean(
      process.env.BILLING_PROVIDER?.trim() &&
        process.env.BILLING_WEBHOOK_SECRET?.trim() &&
        (process.env.BILLING_CHECKOUT_URL_SPRINT_7D?.trim() ||
          process.env.BILLING_CHECKOUT_URL_PRO_MONTHLY?.trim() ||
          process.env.BILLING_CHECKOUT_URL_PASS_90D?.trim()),
    );
    const user = await getCurrentUser();
    const entitlements = getEntitlements(user?.plan ?? "free", user?.planExpiresAt ?? null);

    return NextResponse.json({
      dbConfigured,
      billingConfigured,
      user,
      entitlements,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
