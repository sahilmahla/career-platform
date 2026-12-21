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
    lifetime: string;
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
    b2c: { sprint7d: "$11", proMonthly: "$26", pass90d: "$69", lifetime: "$99", teardown: "$69" },
    b2b: { directJobPost: "$269", featuredBoost: "$89", hrGrowthMonthly: "$169", agencyScaleMonthly: "$295" },
  },
  {
    code: "UK",
    label: "United Kingdom",
    currency: "GBP",
    symbol: "£",
    b2c: { sprint7d: "£9", proMonthly: "£21", pass90d: "£55", lifetime: "£79", teardown: "£55" },
    b2b: { directJobPost: "£215", featuredBoost: "£69", hrGrowthMonthly: "£135", agencyScaleMonthly: "£235" },
  },
  {
    code: "EU",
    label: "European Union",
    currency: "EUR",
    symbol: "€",
    b2c: { sprint7d: "€10", proMonthly: "€24", pass90d: "€63", lifetime: "€89", teardown: "€63" },
    b2b: { directJobPost: "€249", featuredBoost: "€79", hrGrowthMonthly: "€155", agencyScaleMonthly: "€269" },
  },
  {
    code: "CA",
    label: "Canada",
    currency: "CAD",
    symbol: "C$",
    b2c: { sprint7d: "C$15", proMonthly: "C$35", pass90d: "C$94", lifetime: "C$135", teardown: "C$94" },
    b2b: { directJobPost: "C$365", featuredBoost: "C$119", hrGrowthMonthly: "C$229", agencyScaleMonthly: "C$399" },
  },
  {
    code: "AU",
    label: "Australia",
    currency: "AUD",
    symbol: "A$",
    b2c: { sprint7d: "A$17", proMonthly: "A$39", pass90d: "A$105", lifetime: "A$149", teardown: "A$105" },
    b2b: { directJobPost: "A$409", featuredBoost: "A$135", hrGrowthMonthly: "A$259", agencyScaleMonthly: "A$449" },
  },
  {
    code: "IN",
    label: "India (PPP)",
    currency: "INR",
    symbol: "₹",
    b2c: { sprint7d: "₹299", proMonthly: "₹699", pass90d: "₹1,799", lifetime: "₹2,999", teardown: "₹1,999" },
    b2b: { directJobPost: "₹4,999", featuredBoost: "₹1,799", hrGrowthMonthly: "₹4,499", agencyScaleMonthly: "₹7,999" },
  },
  {
    code: "ROW",
    label: "Rest of World",
    currency: "USD",
    symbol: "$",
    b2c: { sprint7d: "$8", proMonthly: "$19", pass90d: "$49", lifetime: "$79", teardown: "$49" },
    b2b: { directJobPost: "$199", featuredBoost: "$65", hrGrowthMonthly: "$129", agencyScaleMonthly: "$219" },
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
