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

export function getRegionPricing(code: RegionCode): RegionPricing {
  return REGIONS.find((r) => r.code === code) ?? REGIONS[0]!;
}
