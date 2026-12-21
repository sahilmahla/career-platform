"use client";

import { useAuth } from "@/components/AuthProvider";

/**
 * Config-gated ethical partner / affiliate slot (CA-11).
 * Rules:
 *  - Off by default unless NEXT_PUBLIC_ENABLE_FREE_SLOTS === "true".
 *  - Never shown to paid users.
 *  - Only placed on original free tool/guide pages (never on /employer/* or duplicate job feeds).
 */
export function GrowthSlot({ placement }: { placement: string }) {
  const { entitlements } = useAuth();
  if (process.env.NEXT_PUBLIC_ENABLE_FREE_SLOTS !== "true") return null;
  if (entitlements.isPaid) return null;

  return (
    <aside
      data-growth-slot={placement}
      aria-label="Partner recommendation"
      className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center text-[11px] text-slate-500 dark:border-white/15 dark:bg-white/[0.02] dark:text-slate-400"
    >
      <span className="font-mono text-[10px] uppercase tracking-wider">Sponsored · Partner Slot</span>
      <p className="mt-1">
        Reserved for curated career affiliates or AdSense once original guide traffic passes 50k monthly visits.
      </p>
    </aside>
  );
}
