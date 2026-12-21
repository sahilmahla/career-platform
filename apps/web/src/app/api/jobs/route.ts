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
import { loadJobsSnapshot, type HydratedSnapshotJob } from "@/modules/jobs/snapshot";
import { searchAdzunaLive } from "@/modules/jobs/sources/adzuna";
import { fetchFromEnabledSources } from "@/modules/jobs/sync";

declare global {
  var __cpLiveJobsCache:
    | {
        expiresAt: number;
        jobs: Awaited<ReturnType<typeof fetchFromEnabledSources>>["jobs"];
        enriched?: HydratedSnapshotJob[];
        sources?: Awaited<ReturnType<typeof fetchFromEnabledSources>>["sources"];
        countryCounts?: Record<string, number>;
        indiaCount?: number;
        directCount?: number;
        refreshing?: boolean;
      }
    | undefined;
}

export const maxDuration = 30;

const LIVE_CACHE_MS = 20 * 60 * 1000;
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

function enrichJob(j: Awaited<ReturnType<typeof fetchFromEnabledSources>>["jobs"][number]): HydratedSnapshotJob {
  const postedAt = j.postedAt ? j.postedAt.toISOString() : null;
  const isDirect = DIRECT_ATS_SOURCES.has(j.source);
  const q = computeJobQuality({
    applyMode: isDirect ? "direct" : "external",
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    descriptionText: j.descriptionText,
    postedAt,
  });
  const countryCodes = inferJobCountries(j.location, j.countryCode);
  const language = inferJobLanguage(j.title, j.descriptionText);
  const category = classifyJobCategory(j.title, j.descriptionText);
  return {
    id: j.dedupHash.slice(0, 16),
    applyMode: isDirect ? "direct" : "external",
    source: j.source,
    sourceUrl: j.sourceUrl,
    sourceAttribution: j.sourceAttribution,
    companyName: j.companyName,
    title: j.title,
    category,
    location: j.location,
    countryCodes,
    language,
    workMode: j.workMode,
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    salaryCurrency: j.salaryCurrency,
    extractedSkills: j.extractedSkills.slice(0, 10),
    descriptionSnippet: j.descriptionText.slice(0, 220),
    descriptionText: j.detailRef ? "" : j.descriptionText.slice(0, 1400),
    detailRef: j.detailRef ?? null,
    postedAt,
    qualityScore: q.qualityScore,
    freshnessBadge: q.freshnessBadge,
    _postedMs: j.postedAt ? j.postedAt.getTime() : 0,
    _searchBlob: `${j.title} ${j.companyName} ${j.location ?? ""} ${j.extractedSkills.join(" ")} ${j.source}`.toLowerCase(),
  };
}

function serializeListItem(j: HydratedSnapshotJob) {
  return {
    id: j.id,
    applyMode: j.applyMode,
    source: j.source,
    sourceUrl: j.sourceUrl,
    sourceAttribution: j.sourceAttribution,
    companyName: j.companyName,
    title: j.title,
    category: j.category,
    location: j.location,
    countryCodes: j.countryCodes,
    language: j.language,
    workMode: j.workMode,
    salaryMin: j.salaryMin,
    salaryMax: j.salaryMax,
    salaryCurrency: j.salaryCurrency,
    extractedSkills: j.extractedSkills,
    descriptionSnippet: j.descriptionSnippet,
    // Full description is loaded on-demand via /api/jobs/detail to keep list pages ~15 KB.
    descriptionText: "",
    detailRef: j.detailRef,
    postedAt: j.postedAt,
    qualityScore: j.qualityScore,
    freshnessBadge: j.freshnessBadge,
  };
}

function filterAndPaginate(
  all: HydratedSnapshotJob[],
  opts: {
    q: string;
    workMode: string;
    source: string;
    country: string;
    scope: "country_global" | "country" | "global";
    language: string;
    categoryFilter: string;
    applyTab: string;
    postedDays: number;
    sortBy: string;
    page: number;
    limit: number;
  },
) {
  const ql = opts.q.toLowerCase();
  const maxAgeMs = opts.postedDays > 0 ? opts.postedDays * 24 * 60 * 60 * 1000 : 0;
  const nowMs = Date.now();

  const baseFiltered = all.filter((j) => {
    if (opts.workMode && ["remote", "hybrid", "onsite"].includes(opts.workMode) && j.workMode !== opts.workMode) {
      return false;
    }
    if (opts.source && j.source !== opts.source) return false;
    if (opts.country && !matchesCountryFilter(j.countryCodes, opts.country, opts.scope)) return false;
    if (opts.language !== "all" && j.language !== (opts.language as JobLanguage)) return false;
    if (opts.applyTab === "direct" && j.applyMode !== "direct") return false;
    if (opts.applyTab === "external" && j.applyMode === "direct") return false;
    if (maxAgeMs > 0 && j._postedMs > 0 && nowMs - j._postedMs > maxAgeMs) return false;
    if (ql && !j._searchBlob.includes(ql)) return false;
    return true;
  });

  const categoryCounts: Record<string, number> = {};
  for (const j of baseFiltered) {
    categoryCounts[j.category] = (categoryCounts[j.category] ?? 0) + 1;
  }

  const filtered =
    opts.categoryFilter !== "all"
      ? baseFiltered.filter((j) => j.category === opts.categoryFilter)
      : baseFiltered;

  if (opts.sortBy === "newest") {
    filtered.sort((a, b) => b._postedMs - a._postedMs);
  } else {
    filtered.sort((a, b) => {
      if (b.qualityScore !== a.qualityScore) return b.qualityScore - a.qualityScore;
      return b._postedMs - a._postedMs;
    });
  }

  const totalMatched = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalMatched / opts.limit));
  const safePage = Math.min(Math.max(1, opts.page), totalPages);
  const start = (safePage - 1) * opts.limit;

  return {
    totalMatched,
    totalPages,
    page: safePage,
    offset: start,
    hasMore: start + opts.limit < totalMatched,
    categoryCounts,
    jobs: filtered.slice(start, start + opts.limit).map(serializeListItem),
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
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 30) || 30, 1), 100);
  const offsetParam = searchParams.get("offset");
  const pageParam = searchParams.get("page");
  const page = pageParam
    ? Math.max(1, Number(pageParam) || 1)
    : offsetParam
      ? Math.floor(Math.max(0, Number(offsetParam) || 0) / limit) + 1
      : 1;

  try {
    // 1. PostgreSQL path (true 200k+ row scale with GIN full-text search & SQL pagination).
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
      if (applyTab === "direct") conditions.push(`apply_mode = 'direct'`);
      if (applyTab === "external") conditions.push(`apply_mode <> 'direct'`);
      if (postedDays > 0) {
        params.push(postedDays);
        conditions.push(`posted_at >= now() - make_interval(days => $${params.length})`);
      }

      const whereSql = conditions.join(" and ");
      const countRes = await query<{ total: string; direct_total: string }>(
        `select count(*)::text as total,
                count(*) filter (where apply_mode = 'direct')::text as direct_total
         from jobs where is_active = true and source <> 'user_paste'`,
      );
      const totalAvailable = Number(countRes.rows[0]?.total ?? 0);
      const directAvailable = Number(countRes.rows[0]?.direct_total ?? 0);

      params.push(2000);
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
         where ${whereSql}
         order by (case when apply_mode = 'direct' then 0 else 1 end), posted_at desc nulls last, created_at desc
         limit $${params.length}`,
        params,
      );

      const enriched: HydratedSnapshotJob[] = result.rows.map((r) => {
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
          applyMode: r.apply_mode === "direct" ? "direct" : "external",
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
          extractedSkills: r.extracted_skills.slice(0, 10),
          descriptionSnippet: r.description_text.slice(0, 220),
          descriptionText: r.description_text.slice(0, 1400),
          detailRef: null,
          postedAt,
          qualityScore: quality.qualityScore,
          freshnessBadge: quality.freshnessBadge,
          _postedMs: r.posted_at ? r.posted_at.getTime() : 0,
          _searchBlob: `${r.title} ${r.company_name} ${r.location ?? ""}`.toLowerCase(),
        };
      });

      const paged = filterAndPaginate(enriched, {
        q: "",
        workMode: "",
        source: "",
        country,
        scope,
        language,
        categoryFilter,
        applyTab: "all",
        postedDays: 0,
        sortBy,
        page,
        limit,
      });

      return NextResponse.json(
        {
          mode: "postgres",
          totalAvailable,
          directAvailable,
          indiaAvailable: enriched.filter((j) => j.countryCodes.includes("IN")).length,
          countryAvailable: country ? enriched.filter((j) => matchesCountryFilter(j.countryCodes, country, "country")).length : totalAvailable,
          ...paged,
          limit,
        },
        { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } },
      );
    }

    // 2. Fast build-time gzipped snapshot (zero cold-start lag on Vercel!).
    const snapshot = loadJobsSnapshot();
    if (snapshot && snapshot.jobs.length > 0) {
      const paged = filterAndPaginate(snapshot.jobs, {
        q,
        workMode,
        source,
        country,
        scope,
        language,
        categoryFilter,
        applyTab,
        postedDays,
        sortBy,
        page,
        limit,
      });

      let marketTotal: number | null = null;
      if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY && country && country !== "GLOBAL") {
        try {
          const adz = await searchAdzunaLive({ country, q, page: 1, resultsPerPage: 10 });
          if (adz) marketTotal = adz.marketTotal;
        } catch {
          // non-fatal
        }
      }

      const countryAvailable =
        country && country !== "GLOBAL" ? (snapshot.countryCounts[country] ?? 0) : snapshot.jobs.length;

      return NextResponse.json(
        {
          mode: "snapshot",
          generatedAt: snapshot.generatedAt,
          totalAvailable: snapshot.jobs.length,
          indiaAvailable: snapshot.indiaCount,
          countryAvailable,
          directAvailable: snapshot.directCount,
          marketTotal,
          adzunaConfigured: Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
          sources: snapshot.sources,
          ...paged,
          limit,
        },
        {
          headers: {
            "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
          },
        },
      );
    }

    // 3. Live fetch fallback with stale-while-revalidate cache (used if snapshot not yet built).
    const existing = globalThis.__cpLiveJobsCache;
    if (!existing || !existing.enriched) {
      const { jobs, sources } = await fetchFromEnabledSources(35_000);
      const enriched = jobs.map(enrichJob);
      const countryCounts: Record<string, number> = {};
      let directCount = 0;
      for (const j of enriched) {
        if (j.applyMode === "direct") directCount += 1;
        for (const c of j.countryCodes) countryCounts[c] = (countryCounts[c] ?? 0) + 1;
      }
      globalThis.__cpLiveJobsCache = {
        jobs,
        enriched,
        sources,
        countryCounts,
        indiaCount: countryCounts.IN ?? 0,
        directCount,
        expiresAt: Date.now() + LIVE_CACHE_MS,
      };
    } else if (existing.expiresAt < Date.now() && !existing.refreshing) {
      existing.refreshing = true;
      void fetchFromEnabledSources(35_000)
        .then(({ jobs, sources }) => {
          const enriched = jobs.map(enrichJob);
          const countryCounts: Record<string, number> = {};
          let directCount = 0;
          for (const j of enriched) {
            if (j.applyMode === "direct") directCount += 1;
            for (const c of j.countryCodes) countryCounts[c] = (countryCounts[c] ?? 0) + 1;
          }
          globalThis.__cpLiveJobsCache = {
            jobs,
            enriched,
            sources,
            countryCounts,
            indiaCount: countryCounts.IN ?? 0,
            directCount,
            expiresAt: Date.now() + LIVE_CACHE_MS,
          };
        })
        .catch(() => {
          if (globalThis.__cpLiveJobsCache) globalThis.__cpLiveJobsCache.refreshing = false;
        });
    }

    const cache = globalThis.__cpLiveJobsCache!;
    const all = cache.enriched!;
    const paged = filterAndPaginate(all, {
      q,
      workMode,
      source,
      country,
      scope,
      language,
      categoryFilter,
      applyTab,
      postedDays,
      sortBy,
      page,
      limit,
    });
    const countryAvailable =
      country && country !== "GLOBAL" ? (cache.countryCounts?.[country] ?? 0) : all.length;

    return NextResponse.json(
      {
        mode: "live",
        totalAvailable: all.length,
        indiaAvailable: cache.indiaCount ?? 0,
        countryAvailable,
        directAvailable: cache.directCount ?? 0,
        marketTotal: null,
        adzunaConfigured: Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY),
        sources: cache.sources ?? [],
        ...paged,
        limit,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=86400",
        },
      },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
