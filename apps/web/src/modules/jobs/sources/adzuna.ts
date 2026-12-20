import { inferWorkMode, sanitizeExternalUrl, stripHtml } from "../dedup";
import type { JobSource, NormalizedJob } from "./types";

interface AdzunaResponse {
  count?: number;
  results?: Array<{
    id?: string | number;
    title?: string;
    description?: string;
    redirect_url?: string;
    created?: string;
    salary_min?: number;
    salary_max?: number;
    company?: { display_name?: string };
    location?: { display_name?: string; area?: string[] };
    contract_time?: string;
  }>;
}

const ADZUNA_MARKETS: Array<{ code: string; adzuna: string; currency: string }> = [
  { code: "IN", adzuna: "in", currency: "INR" },
  { code: "US", adzuna: "us", currency: "USD" },
  { code: "UK", adzuna: "gb", currency: "GBP" },
  { code: "CA", adzuna: "ca", currency: "CAD" },
  { code: "AU", adzuna: "au", currency: "AUD" },
  { code: "DE", adzuna: "de", currency: "EUR" },
];

/**
 * Optional Adzuna licensed job aggregator adapter.
 * When ADZUNA_APP_ID and ADZUNA_APP_KEY are configured (free developer tier),
 * unlocks 50,000+ India and 100,000+ global listings via paginated search + market counts.
 * Returns cleanly when unconfigured so zero-key deployments keep working.
 */
export class AdzunaSource implements JobSource {
  readonly name = "adzuna" as const;

  isConfigured(): boolean {
    return Boolean(process.env.ADZUNA_APP_ID?.trim() && process.env.ADZUNA_APP_KEY?.trim());
  }

  async fetchJobs(limit = 300): Promise<NormalizedJob[]> {
    const appId = process.env.ADZUNA_APP_ID?.trim();
    const appKey = process.env.ADZUNA_APP_KEY?.trim();
    if (!appId || !appKey) return [];

    const perMarket = Math.min(50, Math.max(20, Math.floor(limit / ADZUNA_MARKETS.length)));
    const settled = await Promise.allSettled(
      ADZUNA_MARKETS.map(async (m) => {
        const url =
          `https://api.adzuna.com/v1/api/jobs/${m.adzuna}/search/1` +
          `?app_id=${encodeURIComponent(appId)}&app_key=${encodeURIComponent(appKey)}` +
          `&results_per_page=${perMarket}&content-type=application/json`;
        const res = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(9_000),
          next: { revalidate: 1800 },
        });
        if (!res.ok) throw new Error(`Adzuna ${m.adzuna} HTTP ${res.status}`);
        const payload = (await res.json()) as AdzunaResponse;
        const out: NormalizedJob[] = [];
        for (const r of payload.results ?? []) {
          const safeUrl = sanitizeExternalUrl(r.redirect_url ?? "");
          const title = (r.title ?? "").trim();
          const company = (r.company?.display_name ?? "").trim();
          if (!safeUrl || !title || !company) continue;
          const loc = r.location?.display_name ?? m.code;
          const postedAt = r.created ? new Date(r.created) : null;
          out.push({
            source: "adzuna",
            sourceJobId: `adz-${m.adzuna}-${r.id ?? safeUrl}`,
            sourceUrl: safeUrl,
            sourceAttribution: "Via Adzuna",
            allowPublicIndex: false,
            companyName: company,
            title: stripHtml(title),
            location: loc,
            countryCode: m.code,
            workMode: inferWorkMode(`${loc} ${r.description ?? ""}`),
            employmentType: r.contract_time ?? null,
            salaryMin: typeof r.salary_min === "number" && r.salary_min > 0 ? Math.round(r.salary_min) : null,
            salaryMax: typeof r.salary_max === "number" && r.salary_max > 0 ? Math.round(r.salary_max) : null,
            salaryCurrency: r.salary_min || r.salary_max ? m.currency : null,
            descriptionText: stripHtml(r.description ?? ""),
            postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
            expiresAt: null,
          });
        }
        return out;
      }),
    );

    const jobs: NormalizedJob[] = [];
    for (const s of settled) {
      if (s.status === "fulfilled") jobs.push(...s.value);
    }
    return jobs.slice(0, limit);
  }
}

/**
 * Queries Adzuna live for a specific country & keyword when keys are configured.
 * Reports exact total market volume (e.g. 50,000+ India roles).
 */
export async function searchAdzunaLive(params: {
  country: string;
  q?: string;
  page?: number;
  resultsPerPage?: number;
}): Promise<{ jobs: NormalizedJob[]; marketTotal: number } | null> {
  const appId = process.env.ADZUNA_APP_ID?.trim();
  const appKey = process.env.ADZUNA_APP_KEY?.trim();
  if (!appId || !appKey) return null;

  const market = ADZUNA_MARKETS.find((m) => m.code === params.country.toUpperCase());
  if (!market) return null;

  const page = Math.max(1, params.page ?? 1);
  const perPage = Math.min(50, Math.max(10, params.resultsPerPage ?? 50));
  const qs = new URLSearchParams({
    app_id: appId,
    app_key: appKey,
    results_per_page: String(perPage),
    "content-type": "application/json",
  });
  if (params.q?.trim()) qs.set("what", params.q.trim());

  const res = await fetch(
    `https://api.adzuna.com/v1/api/jobs/${market.adzuna}/search/${page}?${qs.toString()}`,
    { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(9_000) },
  );
  if (!res.ok) return null;
  const payload = (await res.json()) as AdzunaResponse;

  const jobs: NormalizedJob[] = [];
  for (const r of payload.results ?? []) {
    const safeUrl = sanitizeExternalUrl(r.redirect_url ?? "");
    const title = (r.title ?? "").trim();
    const company = (r.company?.display_name ?? "").trim();
    if (!safeUrl || !title || !company) continue;
    const loc = r.location?.display_name ?? market.code;
    const postedAt = r.created ? new Date(r.created) : null;
    jobs.push({
      source: "adzuna",
      sourceJobId: `adz-${market.adzuna}-${r.id ?? safeUrl}`,
      sourceUrl: safeUrl,
      sourceAttribution: "Via Adzuna",
      allowPublicIndex: false,
      companyName: company,
      title: stripHtml(title),
      location: loc,
      countryCode: market.code,
      workMode: inferWorkMode(`${loc} ${r.description ?? ""}`),
      employmentType: r.contract_time ?? null,
      salaryMin: typeof r.salary_min === "number" && r.salary_min > 0 ? Math.round(r.salary_min) : null,
      salaryMax: typeof r.salary_max === "number" && r.salary_max > 0 ? Math.round(r.salary_max) : null,
      salaryCurrency: r.salary_min || r.salary_max ? market.currency : null,
      descriptionText: stripHtml(r.description ?? ""),
      postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
      expiresAt: null,
    });
  }
  return { jobs, marketTotal: payload.count ?? jobs.length };
}
