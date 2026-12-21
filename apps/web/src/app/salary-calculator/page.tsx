import type { Metadata } from "next";
import { SalaryCalculator } from "@/components/SalaryCalculator";

export const metadata: Metadata = {
  title: "India CTC to In-Hand & Global Take-Home Salary Calculator (2026)",
  description:
    "Compare India New vs Old Tax Regime (FY 2025-26) monthly in-hand salary from CTC including EPF, gratuity, and bonus — plus quick US, UK, EU, Canada, and Australia estimates.",
  alternates: { canonical: "/salary-calculator" },
};

export default function SalaryCalculatorPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Salary & Offer Take-Home Calculator",
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Free Offer Tool
        </p>
        <h1 className="mt-2 font-serif text-4xl text-slate-950 sm:text-5xl dark:text-white">
          CTC to in-hand salary calculator
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Compare India New vs. Old Tax Regime side by side — or estimate monthly take-home pay for
          US, UK, Canada, Australia, and Germany offers before negotiating.
        </p>
      </div>
      <SalaryCalculator />
    </main>
  );
}
