/**
 * SINGLE source of truth for product branding.
 * Renaming the product later = edit this file (+ optional logo/domain env vars).
 */
const resolvedAppUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://127.0.0.1:3000");

export const brand = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "ProofFit",
  tagline: "Evidence-first job fit & honest ATS resume tailoring.",
  description:
    "Check how well your resume matches any job description with transparent, rule-based scoring and zero invented achievements.",
  appUrl: resolvedAppUrl,
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@example.com",
  version: "0.1.0",
  pricing: {
    free: { label: "Free", priceUsd: "$0", priceInr: "₹0" },
    sprint7d: { label: "7-Day Sprint", priceUsd: "$11", priceInr: "₹299" },
    proMonthly: { label: "Pro Monthly", priceUsd: "$26/mo", priceInr: "₹699/mo" },
    pass90d: { label: "90-Day Pass", priceUsd: "$69", priceInr: "₹1,799" },
    lifetime: { label: "Lifetime Access", priceUsd: "$99", priceInr: "₹2,999" },
  },
} as const;
