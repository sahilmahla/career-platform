import { brand } from "@/config/brand";
import { AtsChecker } from "@/components/AtsChecker";

export default function HomePage() {
  const tiers = [
    { ...brand.pricing.free, note: "Browse jobs, tracker, 3 ATS scans/mo" },
    { ...brand.pricing.sprint7d, note: "One-time pass — zero auto-renew guilt" },
    { ...brand.pricing.proMonthly, note: "Unlimited scans, tailored PDFs & diffs" },
    { ...brand.pricing.pass90d, note: "Built for a full 1–3 month job search" },
  ];

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
      <header className="mb-10 flex items-center justify-between gap-4">
        <div className="font-semibold tracking-tight text-slate-900">{brand.name}</div>
        <a
          href="#checker"
          className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Try ATS checker
        </a>
      </header>

      <section className="mb-10 max-w-2xl">
        <p className="mb-3 inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
          Evidence-first · No invented metrics
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          {brand.tagline}
        </h1>
        <p className="mt-4 text-base text-slate-600 sm:text-lg">{brand.description}</p>
      </section>

      <AtsChecker />

      <section className="mt-14">
        <h2 className="text-xl font-semibold text-slate-900">Simple, job-search-friendly pricing</h2>
        <p className="mt-1 text-sm text-slate-600">
          Planned launch pricing — pay for the sprint you need instead of a $50/mo trap.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tiers.map((tier) => (
            <div key={tier.label} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-sm font-semibold text-slate-900">{tier.label}</div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{tier.priceUsd}</div>
              <div className="text-xs text-slate-500">India PPP: {tier.priceInr}</div>
              <p className="mt-3 text-xs text-slate-600">{tier.note}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-14 border-t border-slate-200 pt-6 text-xs text-slate-500">
        {brand.name} v{brand.version} · Portable architecture · Contact: {brand.supportEmail}
      </footer>
    </main>
  );
}
