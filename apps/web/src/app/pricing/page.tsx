import type { Metadata } from "next";
import { PricingSection } from "@/components/PricingSection";
import { REGIONS } from "@/lib/regions";

export const metadata: Metadata = {
  title: "Regional Pricing — US, UK, EU, Canada, Australia & India",
  description:
    "Fair purchasing-power pricing for both job seekers and HR recruiting teams across US (USD), UK (GBP), EU (EUR), Canada (CAD), Australia (AUD), and India (INR).",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-12">
      <div className="max-w-2xl">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
          Pricing &amp; Markets
        </p>
        <h1 className="mt-2 font-serif text-5xl tracking-tight text-[#111110]">
          One platform, priced fairly by region.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5c5c57]">
          Checkout, VAT/GST, and invoicing are designed for Merchant-of-Record compliance (Paddle)
          across US, UK, EU, Canada, Australia, and India PPP.
        </p>
      </div>

      <PricingSection defaultAudience="b2b" />

      <section className="mt-10 px-5">
        <h2 className="font-serif text-3xl text-[#111110]">All regions at a glance</h2>
        <div className="mt-5 overflow-x-auto rounded-[10px] border border-[#e2e1dc] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              <tr>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Currency</th>
                <th className="px-4 py-3">7-Day Sprint</th>
                <th className="px-4 py-3">90-Day Pass</th>
                <th className="px-4 py-3">Job Post</th>
                <th className="px-4 py-3">HR Growth / mo</th>
                <th className="px-4 py-3">Agency / mo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e1dc] tabular-nums">
              {REGIONS.map((r) => (
                <tr key={r.code} className="hover:bg-[#fafaf8]">
                  <td className="px-4 py-3 font-medium text-[#111110]">{r.label}</td>
                  <td className="px-4 py-3 font-mono text-[#5c5c57]">{r.currency}</td>
                  <td className="px-4 py-3 font-mono">{r.b2c.sprint7d}</td>
                  <td className="px-4 py-3 font-mono">{r.b2c.pass90d}</td>
                  <td className="px-4 py-3 font-mono font-medium">{r.b2b.directJobPost}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#163a2e]">
                    {r.b2b.hrGrowthMonthly}
                  </td>
                  <td className="px-4 py-3 font-mono">{r.b2b.agencyScaleMonthly}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
