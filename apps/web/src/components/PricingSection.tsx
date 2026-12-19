"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { brand } from "@/config/brand";

export function PricingSection() {
  const [region, setRegion] = useState<"global" | "in">("global");

  const plans = [
    {
      name: brand.pricing.free.label,
      price: region === "in" ? brand.pricing.free.priceInr : brand.pricing.free.priceUsd,
      cadence: "forever",
      highlight: false,
      description: "Everything you need to test fit and organize applications.",
      features: [
        "PDF, DOCX & TXT ATS match checks",
        "Verified job board & match ranking",
        "Resume Studio (3 ATS-safe templates)",
        "Application tracker & CSV export",
        "Interview Q&A & learning roadmaps",
      ],
      cta: "Start free",
      href: "/#checker",
    },
    {
      name: brand.pricing.pass90d.label,
      price: region === "in" ? brand.pricing.pass90d.priceInr : brand.pricing.pass90d.priceUsd,
      cadence: "one-time · 90 days",
      highlight: true,
      description: "Built for a real 1–3 month job search — no auto-renew traps.",
      features: [
        "Unlimited resume versions & tailored diffs",
        "DOCX + selectable-text PDF exports",
        "Priority role matching across sources",
        "Full interview prep answer workspace",
        "Zero recurring billing surprises",
      ],
      cta: "Get notified at checkout launch",
      href: "/settings",
    },
    {
      name: brand.pricing.sprint7d.label,
      price: region === "in" ? brand.pricing.sprint7d.priceInr : brand.pricing.sprint7d.priceUsd,
      cadence: "one-time · 7 days",
      highlight: false,
      description: "Applying intensely this week? Unlock everything for one sprint.",
      features: [
        "Full tailoring & export access for 7 days",
        "Side-by-side evidence diffs",
        "Cancel-free — expires automatically",
        "Export all your data anytime",
      ],
      cta: "View account",
      href: "/settings",
    },
  ];

  return (
    <section id="pricing" className="mx-auto max-w-7xl px-5 py-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Fair pricing</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Pay for a job search, not a $50/mo trap.
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            Core tools are free right now. When paid passes open, pricing reflects real 1–3 month
            job searches with transparent purchasing-power parity.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-xs">
          <button
            type="button"
            onClick={() => setRegion("global")}
            className={`rounded-lg px-3.5 py-2 transition ${
              region === "global" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            US / UK / CA / AU
          </button>
          <button
            type="button"
            onClick={() => setRegion("in")}
            className={`rounded-lg px-3.5 py-2 transition ${
              region === "in" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            India (PPP)
          </button>
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`flex flex-col rounded-3xl p-7 ${
              plan.highlight
                ? "border-2 border-teal-700 bg-slate-900 text-white shadow-xl"
                : "card-elevated text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{plan.name}</h3>
              {plan.highlight && (
                <span className="rounded-full bg-teal-500/20 px-2.5 py-0.5 text-xs font-semibold text-teal-300">
                  Best value
                </span>
              )}
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-bold tracking-tight">{plan.price}</span>
              <span className={`text-xs ${plan.highlight ? "text-slate-300" : "text-slate-500"}`}>
                {plan.cadence}
              </span>
            </div>
            <p className={`mt-3 text-sm ${plan.highlight ? "text-slate-300" : "text-slate-600"}`}>
              {plan.description}
            </p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <Check
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      plan.highlight ? "text-teal-400" : "text-teal-700"
                    }`}
                  />
                  <span className={plan.highlight ? "text-slate-200" : "text-slate-700"}>
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href={plan.href}
              className={`mt-8 rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition ${
                plan.highlight
                  ? "bg-teal-500 text-slate-950 hover:bg-teal-400"
                  : "bg-slate-900 text-white hover:bg-slate-800"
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
