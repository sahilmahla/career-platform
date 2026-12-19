/**
 * SINGLE source of truth for product branding.
 * Renaming the product later = edit this file (+ optional logo/domain env vars).
 */
export const brand = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "CareerPlatform",
  tagline: "Evidence-first job fit & honest ATS resume tailoring.",
  description:
    "Check how well your resume matches any job description with transparent, rule-based scoring and zero invented achievements.",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@example.com",
  version: "0.1.0",
  pricing: {
    free: { label: "Free", priceUsd: "$0", priceInr: "₹0" },
    sprint7d: { label: "7-Day Sprint", priceUsd: "$9", priceInr: "₹199" },
    proMonthly: { label: "Pro Monthly", priceUsd: "$19/mo", priceInr: "₹499/mo" },
    pass90d: { label: "90-Day Pass", priceUsd: "$39", priceInr: "₹999" },
  },
} as const;
