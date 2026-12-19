"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getRegionPricing, REGIONS, type RegionCode, type RegionPricing } from "@/lib/regions";

interface RegionContextValue {
  region: RegionCode;
  pricing: RegionPricing;
  setRegion: (code: RegionCode) => void;
}

const RegionContext = createContext<RegionContextValue>({
  region: "US",
  pricing: REGIONS[0]!,
  setRegion: () => undefined,
});

const STORAGE_KEY = "cp_region";

export function RegionProvider({ children }: { children: React.ReactNode }) {
  const [region, setRegionState] = useState<RegionCode>("US");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as RegionCode | null;
      if (saved && REGIONS.some((r) => r.code === saved)) {
        setRegionState(saved);
        return;
      }
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
      if (tz.startsWith("Asia/Kolkata") || tz.startsWith("Asia/Calcutta")) setRegionState("IN");
      else if (tz === "Europe/London") setRegionState("UK");
      else if (tz.startsWith("Europe/")) setRegionState("EU");
      else if (tz.startsWith("Australia/")) setRegionState("AU");
      else if (tz.startsWith("America/Toronto") || tz.startsWith("America/Vancouver")) setRegionState("CA");
    } catch {
      // default US
    }
  }, []);

  function setRegion(code: RegionCode) {
    setRegionState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      // ignore
    }
  }

  return (
    <RegionContext.Provider value={{ region, pricing: getRegionPricing(region), setRegion }}>
      {children}
    </RegionContext.Provider>
  );
}

export function useRegion() {
  return useContext(RegionContext);
}

export function RegionSwitcher({ compact = false }: { compact?: boolean }) {
  const { region, setRegion } = useRegion();
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="sr-only">Select region and currency</span>
      <select
        value={region}
        onChange={(e) => setRegion(e.target.value as RegionCode)}
        className={`rounded-md border border-[#e2e1dc] bg-white font-mono text-xs text-[#111110] outline-none transition hover:border-[#cfcec6] focus:border-[#163a2e] ${
          compact ? "px-2 py-1" : "px-2.5 py-1.5"
        }`}
      >
        {REGIONS.map((r) => (
          <option key={r.code} value={r.code}>
            {compact ? `${r.code} · ${r.currency}` : `${r.label} (${r.currency})`}
          </option>
        ))}
      </select>
    </label>
  );
}
