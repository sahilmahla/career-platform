import { NextResponse } from "next/server";
import { isDatabaseConfigured, query } from "@/lib/db";
import { handleRouteError } from "@/lib/http";
import { classifyJobCategory, computeJobQuality } from "@/modules/jobs/quality";
import { fetchFromEnabledSources } from "@/modules/jobs/sync";

declare global {
  var __cpLiveJobsCache:
    | { expiresAt: number; jobs: Awaited<ReturnType<typeof fetchFromEnabledSources>>["jobs"] }
    | undefined;
}

const LIVE_CACHE_MS = 5 * 60 * 1000;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const workMode = searchParams.get("workMode")?.trim() ?? "";
  const source = searchParams.get("source")?.trim() ?? "";
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 60) || 60, 1), 100);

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
      if (source && ["remotive", "arbeitnow", "usajobs", "direct"].includes(source)) {
        params.push(source);
        conditions.push(`source = $${params.length}`);
      }

      params.push(limit);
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
        work_mode: string;
        salary_min: number | null;
        salary_max: number | null;
        salary_currency: string | null;
        extracted_skills: string[];
        description_text: string;
        posted_at: Date | null;
      }>(
        `select id, slug, apply_mode, source, source_url, source_attribution, company_name, title,
                location, work_mode, salary_min, salary_max, salary_currency,
                extracted_skills, description_text, posted_at
         from jobs
         where ${conditions.join(" and ")}
         order by (case when apply_mode = 'direct' then 0 else 1 end), posted_at desc nulls last, created_at desc
         limit $${params.length}`,
        params,
      );

      return NextResponse.json({
        mode: "postgres",
        jobs: result.rows.map((r) => {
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
        }),
      });
    }

    if (!globalThis.__cpLiveJobsCache || globalThis.__cpLiveJobsCache.expiresAt < Date.now()) {
      const { jobs } = await fetchFromEnabledSources(40);
      globalThis.__cpLiveJobsCache = {
        jobs,
        expiresAt: Date.now() + LIVE_CACHE_MS,
      };
    }

    const ql = q.toLowerCase();
    const filtered = globalThis.__cpLiveJobsCache.jobs
      .filter((job) => {
        if (workMode && ["remote", "hybrid", "onsite"].includes(workMode) && job.workMode !== workMode) {
          return false;
        }
        if (source && job.source !== source) return false;
        if (
          ql &&
          !`${job.title} ${job.companyName} ${job.location ?? ""} ${job.extractedSkills.join(" ")}`
            .toLowerCase()
            .includes(ql)
        ) {
          return false;
        }
        return true;
      })
      .slice(0, limit);

    return NextResponse.json({
      mode: "live",
      jobs: filtered.map((j) => {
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
          applyMode: "external",
          source: j.source,
          sourceUrl: j.sourceUrl,
          sourceAttribution: j.sourceAttribution,
          companyName: j.companyName,
          title: j.title,
          category: classifyJobCategory(j.title, j.descriptionText),
          location: j.location,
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
      }),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
