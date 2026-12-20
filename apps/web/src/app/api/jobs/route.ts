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
import { fetchFromEnabledSources } from "@/modules/jobs/sync";

declare global {
  var __cpLiveJobsCache:
    | {
        expiresAt: number;
        jobs: Awaited<ReturnType<typeof fetchFromEnabledSources>>["jobs"];
        sources?: Awaited<ReturnType<typeof fetchFromEnabledSources>>["sources"];
      }
    | undefined;
}

const LIVE_CACHE_MS = 10 * 60 * 1000;
const ALLOWED_SOURCES = ["remotive", "arbeitnow", "jobicy", "himalayas", "usajobs", "direct"];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const workMode = searchParams.get("workMode")?.trim() ?? "";
  const source = searchParams.get("source")?.trim() ?? "";
  const country = (searchParams.get("country")?.trim() ?? "").toUpperCase();
  const scopeRaw = searchParams.get("scope")?.trim() ?? "global";
  const scope: "country_global" | "country" | "global" =
    scopeRaw === "country" || scopeRaw === "country_global" ? scopeRaw : "global";
  const language = (searchParams.get("language")?.trim() ?? "all").toLowerCase();
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 250) || 250, 1), 500);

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

      params.push(500);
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
          applyMode: r.apply_mode,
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
          descriptionText: r.description_text,
          postedAt,
          qualityScore: quality.qualityScore,
          freshnessBadge: quality.freshnessBadge,
        };
      });

      const filtered = enriched.filter((j) => {
        if (country && !matchesCountryFilter(j.countryCodes, country, scope)) return false;
        if (language !== "all" && j.language !== (language as JobLanguage)) return false;
        return true;
      });

      return NextResponse.json({
        mode: "postgres",
        totalAvailable: enriched.length,
        totalMatched: filtered.length,
        jobs: filtered.slice(0, limit),
      });
    }

    if (!globalThis.__cpLiveJobsCache || globalThis.__cpLiveJobsCache.expiresAt < Date.now()) {
      const { jobs, sources } = await fetchFromEnabledSources(200);
      globalThis.__cpLiveJobsCache = {
        jobs,
        sources,
        expiresAt: Date.now() + LIVE_CACHE_MS,
      };
    }

    const ql = q.toLowerCase();
    const enrichedAll = globalThis.__cpLiveJobsCache.jobs.map((j) => {
      const postedAt = j.postedAt ? j.postedAt.toISOString() : null;
      const quality = computeJobQuality({
        applyMode: "external",
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        descriptionText: j.descriptionText,
        postedAt,
      });
      return {
        id: j.dedupHash.slice(0, 16),
        applyMode: "external" as const,
        source: j.source,
        sourceUrl: j.sourceUrl,
        sourceAttribution: j.sourceAttribution,
        companyName: j.companyName,
        title: j.title,
        category: classifyJobCategory(j.title, j.descriptionText),
        location: j.location,
        countryCodes: inferJobCountries(j.location, j.countryCode),
        language: inferJobLanguage(j.title, j.descriptionText),
        workMode: j.workMode,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        salaryCurrency: j.salaryCurrency,
        extractedSkills: j.extractedSkills,
        descriptionSnippet: j.descriptionText.slice(0, 260),
        descriptionText: j.descriptionText,
        postedAt,
        qualityScore: quality.qualityScore,
        freshnessBadge: quality.freshnessBadge,
      };
    });

    const filtered = enrichedAll.filter((job) => {
      if (workMode && ["remote", "hybrid", "onsite"].includes(workMode) && job.workMode !== workMode) {
        return false;
      }
      if (source && job.source !== source) return false;
      if (country && !matchesCountryFilter(job.countryCodes, country, scope)) return false;
      if (language !== "all" && job.language !== (language as JobLanguage)) return false;
      if (
        ql &&
        !`${job.title} ${job.companyName} ${job.location ?? ""} ${job.extractedSkills.join(" ")}`
          .toLowerCase()
          .includes(ql)
      ) {
        return false;
      }
      return true;
    });

    return NextResponse.json({
      mode: "live",
      totalAvailable: enrichedAll.length,
      totalMatched: filtered.length,
      sources: globalThis.__cpLiveJobsCache.sources,
      jobs: filtered.slice(0, limit),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
