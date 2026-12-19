"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RegionSwitcher, useRegion } from "@/components/RegionProvider";

export function PricingSection({ defaultAudience = "b2b" }: { defaultAudience?: "b2c" | "b2b" }) {
  const { pricing } = useRegion();
  const [audience, setAudience] = useState<"b2c" | "b2b">(defaultAudience);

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
    },
    {
      name: "Agency / Scale",
      price: pricing.b2b.agencyScaleMonthly,
      period: "per month",
      desc: "For recruitment agencies managing multiple client pipelines.",
      items: ["20 active jobs across clients", "2,500 CV screens / month", "10 team seats + audit trail", "Client-ready shortlist exports"],
      cta: "Contact sales",
      href: "/settings",
      primary: false,
    },
  ];

  const b2cPlans = [
    {
      name: "Free",
      price: `${pricing.symbol}0`,
      period: "forever",
      desc: "Check fit, apply directly, and organize active applications.",
      items: ["3 PDF/DOCX ATS checks / mo", "Unlimited direct job applications", "1 base resume (PDF export)", "15 tracked applications"],
      cta: "Check resume",
      href: "/#checker",
      primary: false,
    },
    {
      name: "7-Day Sprint",
      price: pricing.b2c.sprint7d,
      period: "one-time pass",
      desc: "No auto-renewal. Ideal for an intensive application week.",
      items: ["Unlimited ATS checks for 7 days", "All 3 templates + DOCX export", "Full evidence-locked diffs", "Interview Q&A practice"],
      cta: "View account",
      href: "/settings",
      primary: false,
    },
    {
      name: "90-Day Search Pass",
      price: pricing.b2c.pass90d,
      period: "one-time pass",
      desc: "Built for a realistic 1–3 month job search with zero churn guilt.",
      items: ["Unlimited tailored resume versions", "DOCX + selectable-text PDF", "Unlimited interview & roadmaps", "CSV tracker export"],
      cta: "Choose 90-Day Pass",
      href: "/settings",
      primary: true,
    },
    {
      name: "Pro Monthly",
      price: pricing.b2c.proMonthly,
      period: "per month",
      desc: "Flexible monthly billing while actively interviewing.",
      items: ["Everything in 90-Day Pass", "Cancel in one click anytime", `Add assisted teardown (${pricing.b2c.teardown})`],
      cta: "Start monthly",
      href: "/settings",
      primary: false,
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
          <RegionSwitcher />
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
          </div>
        ))}
      </div>
    </section>
  );
}
