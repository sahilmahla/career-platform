"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { computeOfferTotals, type OfferInput } from "@/modules/tracker/offer-math";

const STORAGE_KEY = "cp_offer_compare";

const DEFAULT_OFFERS: OfferInput[] = [
  {
    id: "offer-a",
    company: "Offer A (Remote)",
    role: "Senior Engineer",
    currency: "USD",
    base: 135000,
    bonusPct: 10,
    annualEquity: 15000,
    signOn: 10000,
    commuteCostYear: 0,
    ptoDays: 20,
    weeklyHours: 40,
  },
  {
    id: "offer-b",
    company: "Offer B (Hybrid)",
    role: "Staff Engineer",
    currency: "USD",
    base: 148000,
    bonusPct: 12,
    annualEquity: 10000,
    signOn: 5000,
    commuteCostYear: 4800,
    ptoDays: 15,
    weeklyHours: 45,
  },
];

const NUM_INPUT =
  "w-full rounded border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 font-mono text-xs text-[#111110] tabular-nums outline-none focus:border-[#163a2e]";

export function OfferComparePanel() {
  const [offers, setOffers] = useState<OfferInput[]>(DEFAULT_OFFERS);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as OfferInput[];
        if (Array.isArray(parsed) && parsed.length > 0) setOffers(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  function persist(next: OfferInput[]) {
    setOffers(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function update(id: string, patch: Partial<OfferInput>) {
    persist(offers.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }

  function addOffer() {
    if (offers.length >= 4) return;
    persist([
      ...offers,
      {
        id: `offer-${Date.now()}`,
        company: `Offer ${String.fromCharCode(65 + offers.length)}`,
        role: "Engineer",
        currency: offers[0]?.currency ?? "USD",
        base: 120000,
        bonusPct: 10,
        annualEquity: 0,
        signOn: 0,
        commuteCostYear: 0,
        ptoDays: 20,
        weeklyHours: 40,
      },
    ]);
  }

  const computed = offers.map((o) => ({ offer: o, stats: computeOfferTotals(o) }));
  const bestNet = Math.max(...computed.map((x) => x.stats.netAfterCommute));
  const bestHourly = Math.max(...computed.map((x) => x.stats.effectiveHourly));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl text-[#111110]">Offer Comparison Calculator</h2>
          <p className="text-xs text-[#5c5c57]">
            Compare total comp after commute cost, PTO, and expected weekly hours — saved locally in your browser.
          </p>
        </div>
        {offers.length < 4 && (
          <button
            type="button"
            onClick={addOffer}
            className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#163a2e]"
          >
            <Plus className="h-3.5 w-3.5" /> Add offer
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {computed.map(({ offer, stats }) => {
          const isBestNet = offers.length > 1 && stats.netAfterCommute === bestNet;
          const isBestHourly = offers.length > 1 && stats.effectiveHourly === bestHourly;
          return (
            <div
              key={offer.id}
              className={`flex flex-col gap-3 rounded-[10px] border p-5 ${
                isBestNet ? "border-[#163a2e] bg-[#eef3f0]/40" : "border-[#e2e1dc] bg-white"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
                  <input
                    value={offer.company}
                    onChange={(e) => update(offer.id, { company: e.target.value })}
                    className="w-full bg-transparent font-serif text-xl text-[#111110] outline-none"
                  />
                  <input
                    value={offer.role}
                    onChange={(e) => update(offer.id, { role: e.target.value })}
                    className="w-full bg-transparent text-xs text-[#5c5c57] outline-none"
                  />
                </div>
                {offers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => persist(offers.filter((o) => o.id !== offer.id))}
                    className="rounded p-1 text-[#8c8c85] hover:text-rose-700"
                    aria-label="Remove offer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">Currency</span>
                  <select
                    value={offer.currency}
                    onChange={(e) => update(offer.id, { currency: e.target.value })}
                    className={NUM_INPUT}
                  >
                    <option value="USD">USD</option>
                    <option value="GBP">GBP</option>
                    <option value="EUR">EUR</option>
                    <option value="CAD">CAD</option>
                    <option value="AUD">AUD</option>
                    <option value="INR">INR</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">Base / yr</span>
                  <input type="number" value={offer.base} onChange={(e) => update(offer.id, { base: Number(e.target.value) })} className={NUM_INPUT} />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">Target bonus %</span>
                  <input type="number" value={offer.bonusPct} onChange={(e) => update(offer.id, { bonusPct: Number(e.target.value) })} className={NUM_INPUT} />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">Equity / yr</span>
                  <input type="number" value={offer.annualEquity} onChange={(e) => update(offer.id, { annualEquity: Number(e.target.value) })} className={NUM_INPUT} />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">Sign-on (Y1)</span>
                  <input type="number" value={offer.signOn} onChange={(e) => update(offer.id, { signOn: Number(e.target.value) })} className={NUM_INPUT} />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">Commute cost / yr</span>
                  <input type="number" value={offer.commuteCostYear} onChange={(e) => update(offer.id, { commuteCostYear: Number(e.target.value) })} className={NUM_INPUT} />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">PTO days</span>
                  <input type="number" value={offer.ptoDays} onChange={(e) => update(offer.id, { ptoDays: Number(e.target.value) })} className={NUM_INPUT} />
                </label>
                <label className="block">
                  <span className="mb-0.5 block font-mono text-[9px] uppercase text-[#5c5c57]">Hours / week</span>
                  <input type="number" value={offer.weeklyHours} onChange={(e) => update(offer.id, { weeklyHours: Number(e.target.value) })} className={NUM_INPUT} />
                </label>
              </div>

              <div className="space-y-1.5 border-t border-[#e2e1dc] pt-3 font-mono text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#5c5c57]">Year-1 Total</span>
                  <span className="font-semibold text-[#111110]">{offer.currency} {stats.yearOneTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5c5c57]">Ongoing Annual</span>
                  <span className="text-[#111110]">{offer.currency} {stats.ongoingAnnual.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5c5c57]">Net After Commute</span>
                  <span className={`font-semibold ${isBestNet ? "text-[#163a2e]" : "text-[#111110]"}`}>
                    {offer.currency} {stats.netAfterCommute.toLocaleString()} {isBestNet ? "★" : ""}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5c5c57]">Effective Hourly</span>
                  <span className={`font-semibold ${isBestHourly ? "text-[#163a2e]" : "text-[#111110]"}`}>
                    {offer.currency} {stats.effectiveHourly}/hr {isBestHourly ? "★" : ""}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
