"use client";

import { Check, Minus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAudience } from "@/components/AudienceProvider";
import { useAuth } from "@/components/AuthProvider";
import { RegionBadge, useRegion } from "@/components/RegionProvider";
import type { UserPlan } from "@/modules/billing/entitlements";

const COMPARISON_ROWS: Array<{ feature: string; free: string | boolean; paid: string | boolean }> = [
  { feature: "Direct job search & applications", free: true, paid: true },
  { feature: "PDF/DOCX ATS checks", free: "3 / month", paid: "Unlimited" },
  { feature: "Resume Studio versions", free: "1 version", paid: "Unlimited" },
  { feature: "Resume templates", free: "12 core", paid: "All 56" },
  { feature: "DOCX export (Resume Studio)", free: false, paid: true },
  { feature: "Job Tailor drafts", free: "2 / month", paid: "Unlimited" },
  { feature: "Interview Prep mock rounds", free: "3 / month", paid: "Unlimited" },
  { feature: "Coach boards & cards", free: "1 board · 10 cards", paid: "Unlimited" },
  { feature: "Coach live AI model access", free: "BYO key only", paid: "Included + BYO" },
  { feature: "Tracked applications", free: "15 active", paid: "Unlimited" },
  { feature: "Tracker CSV export", free: false, paid: true },
];

export function PricingSection({ defaultAudience }: { defaultAudience?: "b2c" | "b2b" }) {
  const { pricing } = useRegion();
  const { audience: siteAudience } = useAudience();
  const { activePlan, openAuthModal, openUpgradeModal } = useAuth();
  const mappedSiteAudience: "b2c" | "b2b" = siteAudience === "candidates" ? "b2c" : "b2b";
  const [audience, setAudience] = useState<"b2c" | "b2b">(defaultAudience ?? mappedSiteAudience);

  useEffect(() => {
    if (!defaultAudience) setAudience(mappedSiteAudience);
  }, [mappedSiteAudience, defaultAudience]);

  const b2bPlans = [
    {
      name: "Free Pilot",
      price: `${pricing.symbol}0`,
      period: "one trial batch",
      desc: "Validate shortlist accuracy on a real open role before paying.",
      items: ["1 bulk batch (up to 10 CVs)", "Must-have skill hard gates", "Evidence quotes + sample CSV"],
      cta: "Run free pilot",
      href: "/employer/shortlist",
      primary: false,
      planId: undefined as UserPlan | undefined,
    },
    {
      name: "Direct Job Post",
      price: pricing.b2b.directJobPost,
      period: "per 30-day listing",
      desc: "Native on-platform Direct Apply — zero redirects to rival boards.",
      items: ["Public /jobs/[slug] SEO page", "Auto-ranked applicant inbox", "Pipeline stages & notes", `Optional Featured boost (+${pricing.b2b.featuredBoost})`],
      cta: "Post a job",
      href: "/employer/post-job",
      primary: false,
      planId: undefined as UserPlan | undefined,
    },
    {
      name: "HR Growth",
      price: pricing.b2b.hrGrowthMonthly,
      period: "per month",
      desc: "For growing startups and internal HR teams hiring continuously.",
      items: ["5 active direct-apply jobs", "500 bulk CV screens / month", "3 team seats & scorecards", "Blind screening + CSV/PDF export"],
      cta: "Start HR Growth",
      href: "/employer/shortlist",
      primary: true,
      planId: undefined as UserPlan | undefined,
    },
    {
      name: "Agency / Scale",
      price: pricing.b2b.agencyScaleMonthly,
      period: "per month",
      desc: "For recruitment agencies managing multiple client pipelines.",
      items: ["20 active jobs across clients", "2,500 CV screens / month", "10 team seats + audit trail", "Client-ready shortlist exports"],
      cta: "Manage billing",
      href: "/employer/billing",
      primary: false,
      planId: undefined as UserPlan | undefined,
    },
  ];

  const b2cPlans: Array<{
    name: string;
    price: string;
    period: string;
    desc: string;
    items: string[];
    cta: string;
    href?: string;
    primary: boolean;
    planId: UserPlan;
  }> = [
    {
      name: "Free",
      price: `${pricing.symbol}0`,
      period: "forever",
      desc: "Check fit, apply directly, and organize active applications.",
      items: [
        "3 PDF/DOCX ATS checks / mo",
        "12 core templates · 1 version",
        "1 Coach board (up to 10 cards)",
        "15 tracked apps · 2 tailors / mo",
      ],
      cta: activePlan === "free" ? "Current plan" : "Start free",
      primary: false,
      planId: "free",
    },
    {
      name: "7-Day Sprint",
      price: pricing.b2c.sprint7d,
      period: "one-time pass",
      desc: "No auto-renewal. Ideal for an intensive application week.",
      items: [
        "Unlimited ATS checks for 7 days",
        "All 56 templates + DOCX export",
        "Unlimited Coach boards & AI",
        "Unlimited tailor & interview prep",
      ],
      cta: activePlan === "sprint_7d" ? "Current plan" : "Get 7-Day Sprint",
      primary: false,
      planId: "sprint_7d",
    },
    {
      name: "90-Day Search Pass",
      price: pricing.b2c.pass90d,
      period: "one-time pass",
      desc: "Built for a realistic 1–3 month job search with zero churn guilt.",
      items: [
        "Unlimited tailored resume versions",
        "All 56 templates + DOCX & PDF",
        "Unlimited Coach, Tailor & Interview",
        "Unlimited tracker + CSV export",
      ],
      cta: activePlan === "pass_90d" ? "Current plan" : "Choose 90-Day Pass",
      primary: true,
      planId: "pass_90d",
    },
    {
      name: "Pro Monthly",
      price: pricing.b2c.proMonthly,
      period: "per month",
      desc: "Flexible monthly billing while actively interviewing.",
      items: [
        "Everything in 90-Day Pass",
        "Cancel in one click anytime",
        `Lifetime Studio pass: ${pricing.b2c.lifetime}`,
        `Add assisted teardown (${pricing.b2c.teardown})`,
      ],
      cta: activePlan === "pro_monthly" ? "Current plan" : "Start Pro Monthly",
      primary: false,
      planId: "pro_monthly",
    },
  ];

  const plans = audience === "b2b" ? b2bPlans : b2cPlans;

  return (
    <section id="pricing" className="mx-auto max-w-7xl px-5 py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e2e1dc] pb-6">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
            Regional pricing · {pricing.label} ({pricing.currency})
          </p>
          <h2 className="mt-2 font-serif text-4xl tracking-tight text-[#111110]">
            Transparent rates for every market.
          </h2>
          <p className="mt-1.5 text-xs text-[#5c5c57]">
            {audience === "b2c"
              ? "Priced ~10% below leading alternatives like Teal+, Rezi, Jobscan, and Resume Worded."
              : "Priced ~10% below Remotive, We Work Remotely, Breezy HR, and Workable."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setAudience("b2b")}
              className={`rounded-[4px] px-3 py-1.5 transition ${
                audience === "b2b" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
              }`}
            >
              Employers / HR
            </button>
            <button
              type="button"
              onClick={() => setAudience("b2c")}
              className={`rounded-[4px] px-3 py-1.5 transition ${
                audience === "b2c" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
              }`}
            >
              Job Seekers
            </button>
          </div>
          <RegionBadge />
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col rounded-[10px] border p-5 ${
              plan.primary
                ? "border-[#163a2e] bg-[#163a2e] text-white"
                : "border-[#e2e1dc] bg-white text-[#111110]"
            }`}
          >
            <h3 className="text-sm font-semibold">{plan.name}</h3>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
                {plan.price}
              </span>
              <span className={`text-[11px] ${plan.primary ? "text-white/75" : "text-[#5c5c57]"}`}>
                {plan.period}
              </span>
            </div>
            <p className={`mt-2.5 text-xs leading-relaxed ${plan.primary ? "text-white/80" : "text-[#5c5c57]"}`}>
              {plan.desc}
            </p>
            <ul className="mt-5 flex-1 space-y-2 border-t border-current/10 pt-4 text-xs">
              {plan.items.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${plan.primary ? "text-white" : "text-[#163a2e]"}`} />
                  <span className={plan.primary ? "text-white/90" : "text-[#111110]"}>{item}</span>
                </li>
              ))}
            </ul>

            {plan.href ? (
              <Link
                href={plan.href}
                className={`mt-6 rounded-md px-3.5 py-2 text-center text-xs font-medium transition ${
                  plan.primary
                    ? "bg-white text-[#163a2e] hover:bg-[#f2f2ee]"
                    : "border border-[#e2e1dc] bg-[#fafaf8] text-[#111110] hover:bg-[#f2f2ee]"
                }`}
              >
                {plan.cta}
              </Link>
            ) : plan.planId === "free" ? (
              <button
                type="button"
                onClick={() => openAuthModal("register", "Create a free account to save your usage and workspace.")}
                className="mt-6 rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3.5 py-2 text-center text-xs font-medium text-[#111110] transition hover:bg-[#f2f2ee]"
              >
                {plan.cta}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  plan.planId && plan.planId !== "free"
                    ? openUpgradeModal(`Unlock unlimited tools with ${plan.name}.`, plan.planId)
                    : undefined
                }
                className={`mt-6 rounded-md px-3.5 py-2 text-center text-xs font-medium transition ${
                  plan.primary
                    ? "bg-white text-[#163a2e] hover:bg-[#f2f2ee]"
                    : "border border-[#e2e1dc] bg-[#fafaf8] text-[#111110] hover:bg-[#f2f2ee]"
                }`}
              >
                {plan.cta}
              </button>
            )}
          </div>
        ))}
      </div>

      {audience === "b2c" && (
        <div className="mt-12 overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white">
          <div className="border-b border-[#e2e1dc] bg-[#fafaf8] px-5 py-3">
            <h3 className="text-sm font-semibold text-[#111110]">
              Free vs. Paid comparison (Job Seekers)
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#e2e1dc] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                  <th className="px-5 py-2.5">Feature</th>
                  <th className="px-5 py-2.5">Free</th>
                  <th className="px-5 py-2.5 text-[#163a2e]">Sprint / 90d / Pro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f2ee]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-5 py-2.5 font-medium text-[#111110]">{row.feature}</td>
                    <td className="px-5 py-2.5 text-[#5c5c57]">
                      {typeof row.free === "boolean" ? (
                        row.free ? (
                          <Check className="h-3.5 w-3.5 text-[#163a2e]" />
                        ) : (
                          <Minus className="h-3.5 w-3.5 text-[#cfcec6]" />
                        )
                      ) : (
                        row.free
                      )}
                    </td>
                    <td className="px-5 py-2.5 font-medium text-[#163a2e]">
                      {typeof row.paid === "boolean" ? (
                        <Check className="h-3.5 w-3.5 text-[#163a2e]" />
                      ) : (
                        row.paid
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
