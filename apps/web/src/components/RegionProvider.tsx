"use client";

import { Globe } from "lucide-react";
import { createContext, useContext, useEffect, useState } from "react";
import {
  getRegionPricing,
  REGIONS,
  regionFromLocale,
  regionFromTimeZone,
  type RegionCode,
  type RegionPricing,
} from "@/lib/regions";

interface RegionContextValue {
  region: RegionCode;
  pricing: RegionPricing;
  detectedSource: "geo-header" | "browser" | "default";
}

const RegionContext = createContext<RegionContextValue>({
  region: "US",
  pricing: REGIONS[0]!,
  detectedSource: "default",
});

function detectBrowserRegion(): RegionCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    const fromTz = regionFromTimeZone(tz);
    if (fromTz && fromTz !== "ROW") return fromTz;

    const langs =
      typeof navigator !== "undefined"
        ? [...(navigator.languages ?? []), navigator.language].filter(Boolean)
        : [];
    for (const lang of langs) {
      const fromLang = regionFromLocale(lang);
      if (fromLang) return fromLang;
    }
    return fromTz ?? "US";
  } catch {
    return "US";
  }
}

export function RegionProvider({ children }: { children: React.ReactNode }) {
  const [region, setRegion] = useState<RegionCode>("US");
  const [detectedSource, setDetectedSource] = useState<"geo-header" | "browser" | "default">(
    "default",
  );

  useEffect(() => {
    const localGuess = detectBrowserRegion();
    setRegion(localGuess);
    setDetectedSource("browser");

    let cancelled = false;
    fetch("/api/region", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { region?: RegionCode; source?: string } | null) => {
        if (cancelled || !data?.region) return;
        // Prefer authoritative CDN/proxy geo headers over client heuristics.
        if (data.source === "geo-header" && REGIONS.some((x) => x.code === data.region)) {
          setRegion(data.region);
          setDetectedSource("geo-header");
        }
      })
      .catch(() => {
        // Keep browser-detected region.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <RegionContext.Provider value={{ region, pricing: getRegionPricing(region), detectedSource }}>
      {children}
    </RegionContext.Provider>
  );
}

export function useRegion() {
  return useContext(RegionContext);
}

/**
 * Read-only badge showing the automatically detected market and currency.
 */
export function RegionBadge() {
  const { pricing } = useRegion();
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 font-mono text-[11px] text-[#5c5c57]">
      <Globe className="h-3 w-3 text-[#163a2e]" />
      {pricing.label} · {pricing.currency}
    </span>
  );
}
