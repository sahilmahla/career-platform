"use client";

import { Calculator, Globe, IndianRupee } from "lucide-react";
import { useMemo, useState } from "react";
import { GrowthSlot } from "@/components/GrowthSlot";

function computeIndiaNewRegimeTax(taxable: number): number {
  if (taxable <= 0) return 0;
  // Section 87A rebate (FY 2025-26 New Regime): zero tax up to ₹12,00,000 taxable income.
  if (taxable <= 1_200_000) return 0;
  const slabs: Array<[number, number]> = [
    [400_000, 0],
    [800_000, 0.05],
    [1_200_000, 0.1],
    [1_600_000, 0.15],
    [2_000_000, 0.2],
    [2_400_000, 0.25],
    [Infinity, 0.3],
  ];
  let tax = 0;
  let prev = 0;
  for (const [cap, rate] of slabs) {
    if (taxable <= prev) break;
    tax += (Math.min(taxable, cap) - prev) * rate;
    prev = cap;
  }
  // Marginal relief just above ₹12L
  const excessOver12L = taxable - 1_200_000;
  tax = Math.min(tax, excessOver12L);
  return Math.round(tax * 1.04); // 4% health & education cess
}

function computeIndiaOldRegimeTax(taxable: number): number {
  if (taxable <= 0) return 0;
  if (taxable <= 500_000) return 0;
  const slabs: Array<[number, number]> = [
    [250_000, 0],
    [500_000, 0.05],
    [1_000_000, 0.2],
    [Infinity, 0.3],
  ];
  let tax = 0;
  let prev = 0;
  for (const [cap, rate] of slabs) {
    if (taxable <= prev) break;
    tax += (Math.min(taxable, cap) - prev) * rate;
    prev = cap;
  }
  return Math.round(tax * 1.04);
}

const GLOBAL_ESTIMATES: Record<string, { label: string; symbol: string; effectiveRate: number; socialRate: number }> = {
  US: { label: "United States", symbol: "$", effectiveRate: 0.22, socialRate: 0.0765 },
  UK: { label: "United Kingdom", symbol: "£", effectiveRate: 0.21, socialRate: 0.08 },
  CA: { label: "Canada", symbol: "C$", effectiveRate: 0.24, socialRate: 0.065 },
  AU: { label: "Australia", symbol: "A$", effectiveRate: 0.23, socialRate: 0.02 },
  DE: { label: "Germany", symbol: "€", effectiveRate: 0.25, socialRate: 0.2 },
};

function fmtInr(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function SalaryCalculator() {
  const [mode, setMode] = useState<"IN" | "GLOBAL">("IN");
  const [ctc, setCtc] = useState<number>(1_800_000);
  const [bonusPct, setBonusPct] = useState<number>(10);
  const [capPf, setCapPf] = useState<boolean>(true);
  const [oldDeductions, setOldDeductions] = useState<number>(300_000);
  const [globalMarket, setGlobalMarket] = useState<string>("US");
  const [grossGlobal, setGrossGlobal] = useState<number>(110_000);

  const india = useMemo(() => {
    const annualBonus = Math.round((ctc * bonusPct) / 100);
    const fixedCtc = Math.max(0, ctc - annualBonus);
    const basic = Math.round(fixedCtc * 0.45);
    const pfBase = capPf ? Math.min(basic, 180_000) : basic;
    const empPf = Math.round(pfBase * 0.12);
    const erPf = Math.round(pfBase * 0.12);
    const gratuity = Math.round(basic * 0.0481);
    const grossSalary = Math.max(0, fixedCtc - erPf - gratuity) + annualBonus;
    const profTax = 2_400;

    const newTaxable = Math.max(0, grossSalary - 75_000);
    const newTax = computeIndiaNewRegimeTax(newTaxable);
    const newNetAnnual = grossSalary - newTax - empPf - profTax;

    const oldTaxable = Math.max(0, grossSalary - 50_000 - oldDeductions);
    const oldTax = computeIndiaOldRegimeTax(oldTaxable);
    const oldNetAnnual = grossSalary - oldTax - empPf - profTax;

    return {
      grossSalary,
      annualBonus,
      empPf,
      erPf,
      gratuity,
      profTax,
      newTax,
      newNetAnnual,
      newMonthly: newNetAnnual / 12,
      oldTax,
      oldNetAnnual,
      oldMonthly: oldNetAnnual / 12,
      recommended: newNetAnnual >= oldNetAnnual ? "New Regime" : "Old Regime",
      savings: Math.abs(newNetAnnual - oldNetAnnual),
    };
  }, [ctc, bonusPct, capPf, oldDeductions]);

  const globalCalc = useMemo(() => {
    const cfg = GLOBAL_ESTIMATES[globalMarket] ?? GLOBAL_ESTIMATES.US!;
    const incomeTax = grossGlobal * cfg.effectiveRate;
    const payroll = grossGlobal * cfg.socialRate;
    const net = Math.max(0, grossGlobal - incomeTax - payroll);
    return { ...cfg, incomeTax, payroll, net, monthly: net / 12 };
  }, [globalMarket, grossGlobal]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setMode("IN")}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
            mode === "IN"
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-slate-200 bg-white text-slate-600 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-300"
          }`}
        >
          <IndianRupee className="h-3.5 w-3.5" />
          India CTC → In-Hand
        </button>
        <button
          type="button"
          onClick={() => setMode("GLOBAL")}
          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition ${
            mode === "GLOBAL"
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-slate-200 bg-white text-slate-600 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-300"
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          US / UK / EU / CA / AU
        </button>
      </div>

      {mode === "IN" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="panel space-y-5 p-6 lg:col-span-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950 dark:text-white">
              <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Your Offer Details
            </h2>

            <label className="block">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                <span>Annual CTC</span>
                <span className="font-mono font-semibold text-slate-950 tabular-nums dark:text-white">
                  {fmtInr(ctc)}
                </span>
              </div>
              <input
                type="number"
                min={100_000}
                max={50_000_000}
                step={50_000}
                value={ctc}
                onChange={(e) => setCtc(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm dark:border-white/12 dark:bg-[#151c27]"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[600_000, 1_200_000, 1_800_000, 2_500_000, 4_000_000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCtc(v)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 hover:border-emerald-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
                  >
                    ₹{v / 100_000}L
                  </button>
                ))}
              </div>
            </label>

            <label className="block">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                <span>Variable bonus / performance pay</span>
                <span className="font-mono font-semibold tabular-nums">{bonusPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                value={bonusPct}
                onChange={(e) => setBonusPct(Number(e.target.value))}
                className="mt-2 w-full accent-emerald-600"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                <span>Old Regime deductions (80C + HRA + 80D)</span>
                <span className="font-mono font-semibold tabular-nums">{fmtInr(oldDeductions)}</span>
              </div>
              <input
                type="number"
                min={0}
                max={2_000_000}
                step={25_000}
                value={oldDeductions}
                onChange={(e) => setOldDeductions(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm dark:border-white/12 dark:bg-[#151c27]"
              />
            </label>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={capPf}
                onChange={(e) => setCapPf(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              Cap EPF at statutory ₹1,800/mo (uncheck for 12% of Basic)
            </label>
          </div>

          <div className="space-y-4 lg:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className={`panel p-6 ${india.recommended === "New Regime" ? "ring-2 ring-emerald-500/50" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    New Regime (FY 25–26)
                  </span>
                  {india.recommended === "New Regime" && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Better choice
                    </span>
                  )}
                </div>
                <p className="mt-3 font-mono text-3xl font-bold text-slate-950 tabular-nums dark:text-white">
                  {fmtInr(india.newMonthly)}
                  <span className="ml-1 text-xs font-normal text-slate-500">/ mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Annual in-hand: <strong className="text-slate-800 dark:text-slate-200">{fmtInr(india.newNetAnnual)}</strong>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Est. income tax + cess: {fmtInr(india.newTax)}
                </p>
              </div>

              <div className={`panel p-6 ${india.recommended === "Old Regime" ? "ring-2 ring-emerald-500/50" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Old Regime
                  </span>
                  {india.recommended === "Old Regime" && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Better choice
                    </span>
                  )}
                </div>
                <p className="mt-3 font-mono text-3xl font-bold text-slate-950 tabular-nums dark:text-white">
                  {fmtInr(india.oldMonthly)}
                  <span className="ml-1 text-xs font-normal text-slate-500">/ mo</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Annual in-hand: <strong className="text-slate-800 dark:text-slate-200">{fmtInr(india.oldNetAnnual)}</strong>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Est. income tax + cess: {fmtInr(india.oldTax)}
                </p>
              </div>
            </div>

            <div className="panel p-5 text-xs">
              <p className="font-semibold text-slate-950 dark:text-white">
                {india.recommended} saves you{" "}
                <span className="font-mono text-emerald-600 dark:text-emerald-400">{fmtInr(india.savings)} / year</span>
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 font-mono text-[11px] sm:grid-cols-4 dark:border-white/10">
                <div><span className="text-slate-500">Employee PF</span><p className="font-semibold">{fmtInr(india.empPf)}</p></div>
                <div><span className="text-slate-500">Employer PF</span><p className="font-semibold">{fmtInr(india.erPf)}</p></div>
                <div><span className="text-slate-500">Gratuity</span><p className="font-semibold">{fmtInr(india.gratuity)}</p></div>
                <div><span className="text-slate-500">Bonus (annual)</span><p className="font-semibold">{fmtInr(india.annualBonus)}</p></div>
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Planning estimate only (assumes standard 45% Basic &amp; ₹2,400 professional tax; excludes surcharge above ₹50L &amp; ESOP vesting).
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="panel space-y-4 p-6 lg:col-span-5">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Market</span>
              <select
                value={globalMarket}
                onChange={(e) => setGlobalMarket(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-white/12 dark:bg-[#151c27]"
              >
                {Object.entries(GLOBAL_ESTIMATES).map(([code, cfg]) => (
                  <option key={code} value={code}>{cfg.label}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Annual Gross Salary</span>
              <input
                type="number"
                min={10_000}
                step={5_000}
                value={grossGlobal}
                onChange={(e) => setGrossGlobal(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm dark:border-white/12 dark:bg-[#151c27]"
              />
            </label>
          </div>
          <div className="panel p-6 lg:col-span-7">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {globalCalc.label} Estimated Take-Home
            </span>
            <p className="mt-3 font-mono text-4xl font-bold text-slate-950 tabular-nums dark:text-white">
              {globalCalc.symbol}{Math.round(globalCalc.monthly).toLocaleString()}
              <span className="ml-1.5 text-sm font-normal text-slate-500">/ month</span>
            </p>
            <div className="mt-4 grid grid-cols-3 gap-4 border-t border-slate-200 pt-4 font-mono text-xs dark:border-white/10">
              <div><span className="text-slate-500">Annual Net</span><p className="mt-1 font-semibold">{globalCalc.symbol}{Math.round(globalCalc.net).toLocaleString()}</p></div>
              <div><span className="text-slate-500">Est. Income Tax</span><p className="mt-1 font-semibold">{globalCalc.symbol}{Math.round(globalCalc.incomeTax).toLocaleString()}</p></div>
              <div><span className="text-slate-500">Social / Payroll</span><p className="mt-1 font-semibold">{globalCalc.symbol}{Math.round(globalCalc.payroll).toLocaleString()}</p></div>
            </div>
            <p className="mt-4 text-[11px] text-slate-500">
              Blended national planning estimate (varies by state/province, filing status, and deductions).
            </p>
          </div>
        </div>
      )}

      <GrowthSlot placement="salary-calculator" />
    </div>
  );
}
