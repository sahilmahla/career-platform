import { NextResponse } from "next/server";
import { isDatabaseConfigured, query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";
import {
  inferJobCountries,
  inferJobLanguage,
  matchesCountryFilter,
  type JobLanguage,
} from "@/modules/jobs/geo";
import { classifyJobCategory, computeJobQuality } from "@/modules/jobs/quality";
import { searchAdzunaLive } from "@/modules/jobs/sources/adzuna";
import { fetchFromEnabledSources } from "@/modules/jobs/sync";

type CachedJob = Awaited<ReturnType<typeof fetchFromEnabledSources>>["jobs"][number] & {
  _countries: string[];
  _language: JobLanguage;
  _category: ReturnType<typeof classifyJobCategory>;
  _qualityScore: number;
  _freshnessBadge: string;
  _postedAtIso: string | null;
  _postedMs: number;
  _searchBlob: string;
  _isDirectEmployer: boolean;
};

declare global {
  var __cpLiveJobsCache:
    | {
        expiresAt: number;
        jobs: Awaited<ReturnType<typeof fetchFromEnabledSources>>["jobs"];
        enriched?: CachedJob[];
        sources?: Awaited<ReturnType<typeof fetchFromEnabledSources>>["sources"];
        indiaCount?: number;
        directCount?: number;
      }
    | undefined;
}

export const maxDuration = 30;

const LIVE_CACHE_MS = 15 * 60 * 1000;
const DIRECT_ATS_SOURCES = new Set(["direct", "greenhouse", "lever", "ashby", "smartrecruiters"]);
const ALLOWED_SOURCES = [
  "remotive",
  "arbeitnow",
  "jobicy",
  "himalayas",
  "remoteok",
  "workingnomads",
  "greenhouse",
  "lever",
  "ashby",
  "smartrecruiters",
  "adzuna",
  "usajobs",
  "direct",
];

function enrichJob(j: Awaited<ReturnType<typeof fetchFromEnabledSources>>["jobs"][number]): CachedJob {
  const _postedAtIso = j.postedAt ? j.postedAt.toISOString() : null;
  const _postedMs = j.postedAt ? j.postedAt.getTime() : 0;
  const isDirect = DIRECT_ATS_SOURCES.has(j.source);
  const q = computeJobQuality({
    applyMode: isDirect ? "direct" : "external",
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    descriptionText: j.descriptionText,
    postedAt: _postedAtIso,
  });
  const _countries = inferJobCountries(j.location, j.countryCode);
  const _language = inferJobLanguage(j.title, j.descriptionText);
  const _category = classifyJobCategory(j.title, j.descriptionText);
  return {
    ...j,
    _countries,
    _language,
    _category,
    _qualityScore: q.qualityScore,
    _freshnessBadge: q.freshnessBadge,
    _postedAtIso,
    _postedMs,
    _isDirectEmployer: isDirect,
    _searchBlob: `${j.title} ${j.companyName} ${j.location ?? ""} ${j.extractedSkills.join(" ")} ${j.source}`.toLowerCase(),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const workMode = searchParams.get("workMode")?.trim() ?? "";
  const source = searchParams.get("source")?.trim() ?? "";
  const categoryFilter = searchParams.get("category")?.trim() ?? "all";
  const applyTab = searchParams.get("applyTab")?.trim() ?? "all";
  const postedDays = Number(searchParams.get("postedDays") ?? 0) || 0;
  const sortBy = searchParams.get("sort")?.trim() ?? "quality";
  const country = (searchParams.get("country")?.trim() ?? "").toUpperCase();
  const scopeRaw = searchParams.get("scope")?.trim() ?? "global";
  const scope: "country_global" | "country" | "global" =
    scopeRaw === "country" || scopeRaw === "country_global" ? scopeRaw : "global";
  const language = (searchParams.get("language")?.trim() ?? "all").toLowerCase();
  const offset = Math.max(0, Number(searchParams.get("offset") ?? 0) || 0);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 60) || 60, 1), 200);

  try {
    if (isDatabaseConfigured()) {
      const conditions = [`is_active = true`, `source <> 'user_paste'`];
      const params: unknown[] = [];

      if (q) {
        params.push(q);
        conditions.push(`search_tsv @@ plainto_tsquery('english', $${params.length})`);
      }
      if (workMode && ["remote", "hybrid", "onsite"].includes(workMode)) {
        params.push(workMode);
        conditions.push(`work_mode = $${params.length}`);
      }
      if (source && ALLOWED_SOURCES.includes(source)) {
        params.push(source);
        conditions.push(`source = $${params.length}`);
      }

      const dbLimit = 1000;
      params.push(dbLimit);
      const result = await query<{
        id: string;
        slug: string | null;
        apply_mode: string;
        source: string;
        source_url: string;
        source_attribution: string | null;
        company_name: string;
        title: string;
        location: string | null;
        country_code: string | null;
        work_mode: string;
        salary_min: number | null;
        salary_max: number | null;
        salary_currency: string | null;
        extracted_skills: string[];
        description_text: string;
        posted_at: Date | null;
      }>(
        `select id, slug, apply_mode, source, source_url, source_attribution, company_name, title,
                location, country_code, work_mode, salary_min, salary_max, salary_currency,
                extracted_skills, description_text, posted_at
         from jobs
         where ${conditions.join(" and ")}
         order by (case when apply_mode = 'direct' then 0 else 1 end), posted_at desc nulls last, created_at desc
         limit $${params.length}`,
        params,
      );

      const enriched = result.rows.map((r) => {
        const postedAt = r.posted_at ? r.posted_at.toISOString() : null;
        const quality = computeJobQuality({
          applyMode: r.apply_mode,
          salaryMin: r.salary_min,
          salaryMax: r.salary_max,
          descriptionText: r.description_text,
          postedAt,
        });
        return {
          id: r.slug || r.id,
          applyMode: r.apply_mode as "direct" | "external",
          source: r.source,
          sourceUrl: r.source_url,
          sourceAttribution: r.source_attribution,
          companyName: r.company_name,
          title: r.title,
          category: classifyJobCategory(r.title, r.description_text),
          location: r.location,
          countryCodes: inferJobCountries(r.location, r.country_code),
          language: inferJobLanguage(r.title, r.description_text),
          workMode: r.work_mode,
          salaryMin: r.salary_min,
          salaryMax: r.salary_max,
          salaryCurrency: r.salary_currency,
          extractedSkills: r.extracted_skills,
          descriptionSnippet: r.description_text.slice(0, 260),
          descriptionText: r.description_text.slice(0, 2200),
          detailRef: null as string | null,
          postedAt,
          qualityScore: quality.qualityScore,
          freshnessBadge: quality.freshnessBadge,
        };
      });

      const filtered = enriched.filter((j) => {
        if (country && !matchesCountryFilter(j.countryCodes, country, scope)) return false;
        if (language !== "all" && j.language !== (language as JobLanguage)) return false;
        if (categoryFilter !== "all" && j.category !== categoryFilter) return false;
        if (applyTab === "direct" && j.applyMode !== "direct") return false;
        if (applyTab === "external" && j.applyMode === "direct") return false;
        return true;
      });

      const categoryCounts: Record<string, number> = {};
      for (const j of filtered) {
        categoryCounts[j.category] = (categoryCounts[j.category] ?? 0) + 1;
      }

      return NextResponse.json({
        mode: "postgres",
        totalAvailable: enriched.length,
        totalMatched: filtered.length,
        indiaAvailable: enriched.filter((j) => j.countryCodes.includes("IN")).length,
        directAvailable: enriched.filter((j) => j.applyMode === "direct").length,
        categoryCounts,
        offset,
        limit,
        hasMore: offset + limit < filtered.length,
        jobs: filtered.slice(offset, offset + limit),
      });
    }

    if (
      !globalThis.__cpLiveJobsCache ||
      globalThis.__cpLiveJobsCache.expiresAt < Date.now() ||
      !globalThis.__cpLiveJobsCache.enriched
    ) {
      const { jobs, sources } = await fetchFromEnabledSources(10_000);
      const enriched = jobs.map(enrichJob);
      const indiaCount = enriched.filter((j) => j._countries.includes("IN")).length;
      const directCount = enriched.filter((j) => j._isDirectEmployer).length;
      globalThis.__cpLiveJobsCache = {
        jobs,
        enriched,
        sources,
        indiaCount,
        directCount,
        expiresAt: Date.now() + LIVE_CACHE_MS,
      };
    }

    const cache = globalThis.__cpLiveJobsCache;
    const all = cache.enriched!;
    const ql = q.toLowerCase();
    const maxAgeMs = postedDays > 0 ? postedDays * 24 * 60 * 60 * 1000 : 0;
    const nowMs = Date.now();

    // Base filter (before category pill) so category counts reflect current geo/search/mode.
    const baseFiltered = all.filter((j) => {
      if (workMode && ["remote", "hybrid", "onsite"].includes(workMode) && j.workMode !== workMode) {
        return false;
      }
      if (source && j.source !== source) return false;
      if (country && !matchesCountryFilter(j._countries, country, scope)) return false;
      if (language !== "all" && j._language !== (language as JobLanguage)) return false;
      if (applyTab === "direct" && !j._isDirectEmployer) return false;
      if (applyTab === "external" && j._isDirectEmployer) return false;
      if (maxAgeMs > 0 && j._postedMs > 0 && nowMs - j._postedMs > maxAgeMs) return false;
      if (ql && !j._searchBlob.includes(ql)) return false;
      return true;
    });

    const categoryCounts: Record<string, number> = {};
    for (const j of baseFiltered) {
      categoryCounts[j._category] = (categoryCounts[j._category] ?? 0) + 1;
    }

    const filtered =
      categoryFilter !== "all"
        ? baseFiltered.filter((j) => j._category === categoryFilter)
        : baseFiltered;

    if (sortBy === "newest") {
      filtered.sort((a, b) => b._postedMs - a._postedMs);
    } else {
      filtered.sort((a, b) => {
        if (b._qualityScore !== a._qualityScore) return b._qualityScore - a._qualityScore;
        return b._postedMs - a._postedMs;
      });
    }

    // Optional live Adzuna market count when developer keys are configured.
    let marketTotal: number | null = null;
    if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY && country && country !== "GLOBAL") {
      try {
        const adz = await searchAdzunaLive({ country, q, page: 1, resultsPerPage: 10 });
        if (adz) marketTotal = adz.marketTotal;
      } catch {
        // non-fatal
      }
    }

    const slice = filtered.slice(offset, offset + limit).map((j) => ({
      id: j.dedupHash.slice(0, 16),
      applyMode: (j._isDirectEmployer ? "direct" : "external") as "direct" | "external",
      source: j.source,
      sourceUrl: j.sourceUrl,
      sourceAttribution: j.sourceAttribution,
      companyName: j.companyName,
      title: j.title,
      category: j._category,
      location: j.location,
      countryCodes: j._countries,
      language: j._language,
      workMode: j.workMode,
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      salaryCurrency: j.salaryCurrency,
      extractedSkills: j.extractedSkills,
      descriptionSnippet: j.descriptionText.slice(0, 260),
      descriptionText: j.detailRef ? "" : j.descriptionText.slice(0, 2400),
      detailRef: j.detailRef ?? null,
      postedAt: j._postedAtIso,
      qualityScore: j._qualityScore,
      freshnessBadge: j._freshnessBadge,
    }));

    return NextResponse.json(
      {
        mode: "live",
        totalAvailable: all.length,
        totalMatched: filtered.length,
        indiaAvailable: cache.indiaCount ?? 0,
        directAvailable: cache.directCount ?? 0,
        marketTotal,
        adzunaConfigured: Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
        categoryCounts,
        sources: cache.sources ?? [],
        offset,
        limit,
        hasMore: offset + limit < filtered.length,
        jobs: slice,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900",
        },
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
