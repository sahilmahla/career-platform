export type RegionCode = "US" | "UK" | "EU" | "CA" | "AU" | "IN" | "ROW";

export interface RegionPricing {
  code: RegionCode;
  label: string;
  currency: string;
  symbol: string;
  b2c: {
    sprint7d: string;
    proMonthly: string;
    pass90d: string;
    teardown: string;
  };
  b2b: {
    directJobPost: string;
    featuredBoost: string;
    hrGrowthMonthly: string;
    agencyScaleMonthly: string;
  };
}

export const REGIONS: RegionPricing[] = [
  {
    code: "US",
    label: "United States",
    currency: "USD",
    symbol: "$",
    b2c: { sprint7d: "$9", proMonthly: "$19", pass90d: "$39", teardown: "$59" },
    b2b: { directJobPost: "$99", featuredBoost: "$49", hrGrowthMonthly: "$249", agencyScaleMonthly: "$599" },
  },
  {
    code: "UK",
    label: "United Kingdom",
    currency: "GBP",
    symbol: "£",
    b2c: { sprint7d: "£7", proMonthly: "£15", pass90d: "£29", teardown: "£49" },
    b2b: { directJobPost: "£79", featuredBoost: "£39", hrGrowthMonthly: "£199", agencyScaleMonthly: "£479" },
  },
  {
    code: "EU",
    label: "European Union",
    currency: "EUR",
    symbol: "€",
    b2c: { sprint7d: "€8", proMonthly: "€17", pass90d: "€35", teardown: "€55" },
    b2b: { directJobPost: "€89", featuredBoost: "€45", hrGrowthMonthly: "€229", agencyScaleMonthly: "€549" },
  },
  {
    code: "CA",
    label: "Canada",
    currency: "CAD",
    symbol: "C$",
    b2c: { sprint7d: "C$12", proMonthly: "C$25", pass90d: "C$52", teardown: "C$79" },
    b2b: { directJobPost: "C$129", featuredBoost: "C$65", hrGrowthMonthly: "C$329", agencyScaleMonthly: "C$799" },
  },
  {
    code: "AU",
    label: "Australia",
    currency: "AUD",
    symbol: "A$",
    b2c: { sprint7d: "A$14", proMonthly: "A$29", pass90d: "A$59", teardown: "A$89" },
    b2b: { directJobPost: "A$149", featuredBoost: "A$75", hrGrowthMonthly: "A$369", agencyScaleMonthly: "A$899" },
  },
  {
    code: "IN",
    label: "India (PPP)",
    currency: "INR",
    symbol: "₹",
    b2c: { sprint7d: "₹199", proMonthly: "₹499", pass90d: "₹999", teardown: "₹1,499" },
    b2b: { directJobPost: "₹2,499", featuredBoost: "₹999", hrGrowthMonthly: "₹6,999", agencyScaleMonthly: "₹17,999" },
  },
  {
    code: "ROW",
    label: "Rest of World",
    currency: "USD",
    symbol: "$",
    b2c: { sprint7d: "$7", proMonthly: "$14", pass90d: "$29", teardown: "$49" },
    b2b: { directJobPost: "$69", featuredBoost: "$35", hrGrowthMonthly: "$179", agencyScaleMonthly: "$449" },
  },
];

const EU_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU",
  "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
]);

export function getRegionPricing(code: RegionCode): RegionPricing {
  return REGIONS.find((r) => r.code === code) ?? REGIONS[0]!;
}

/**
 * Maps an ISO-3166 alpha-2 country code (e.g. CF-IPCountry) to a pricing region.
 * Mirrors services/api/internal/billing/billing.go.
 */
export function regionFromCountryCode(countryCode: string | null | undefined): RegionCode | null {
  const cc = (countryCode ?? "").trim().toUpperCase();
  if (!cc || cc === "XX" || cc === "T1") return null;
  if (cc === "US") return "US";
  if (cc === "GB" || cc === "UK") return "UK";
  if (cc === "CA") return "CA";
  if (cc === "AU" || cc === "NZ") return "AU";
  if (cc === "IN") return "IN";
  if (EU_COUNTRIES.has(cc)) return "EU";
  return "ROW";
}

export function regionFromLocale(locale: string | null | undefined): RegionCode | null {
  if (!locale) return null;
  const parts = locale.trim().split(/[-_]/);
  if (parts.length >= 2) {
    const mapped = regionFromCountryCode(parts[1]);
    if (mapped) return mapped;
  }
  return null;
}

export function regionFromTimeZone(tz: string | null | undefined): RegionCode | null {
  const zone = (tz ?? "").trim();
  if (!zone) return null;
  if (zone === "Asia/Kolkata" || zone === "Asia/Calcutta") return "IN";
  if (zone === "Europe/London" || zone === "Europe/Belfast") return "UK";
  if (zone.startsWith("Australia/") || zone === "Pacific/Auckland") return "AU";
  if (
    /^America\/(Toronto|Montreal|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Whitehorse|Yellowknife|Iqaluit)$/.test(
      zone,
    )
  ) {
    return "CA";
  }
  if (
    /^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Indianapolis|Boise|Juneau)|Pacific\/Honolulu/.test(
      zone,
    )
  ) {
    return "US";
  }
  if (zone.startsWith("Europe/")) {
    // Non-EU major zones fall through to ROW; EU capitals stay EU.
    if (/^Europe\/(Moscow|Istanbul|Kiev|Kyiv|Minsk|Belgrade|Zurich|Oslo)/.test(zone)) {
      return "ROW";
    }
    return "EU";
  }
  return "ROW";
}
