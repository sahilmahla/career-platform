import { inferWorkMode, sanitizeExternalUrl, stripHtml } from "../dedup";
import type { JobSource, NormalizedJob } from "./types";

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

/**
 * Remotive public API adapter.
 * Terms compliance:
 *  - Attribution + direct link back to Remotive required.
 *  - `allowPublicIndex: false` prevents syndicating Remotive jobs to Google Jobs / aggregators.
 */
export class RemotiveSource implements JobSource {
  readonly name = "remotive" as const;

  async fetchJobs(limit = 30): Promise<NormalizedJob[]> {
    const url = `https://remotive.com/api/remote-jobs?limit=${Math.min(Math.max(limit, 1), 100)}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      throw new Error(`Remotive fetch failed with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { jobs?: RemotiveJob[] };
    const jobs = payload.jobs ?? [];

    return jobs.flatMap((raw): NormalizedJob[] => {
      const safeUrl = sanitizeExternalUrl(raw.url);
      if (!safeUrl || !raw.title || !raw.company_name) return [];

      const location = raw.candidate_required_location || "Remote";
      const postedAt = raw.publication_date ? new Date(raw.publication_date) : null;

      return [
        {
          source: "remotive",
          sourceJobId: String(raw.id),
          sourceUrl: safeUrl,
          sourceAttribution: "Via Remotive",
          allowPublicIndex: false,
          companyName: raw.company_name.trim(),
          title: raw.title.trim(),
          location,
          countryCode: location.toLowerCase().includes("usa") ? "US" : "GLOBAL",
          workMode: "remote",
          employmentType: raw.job_type?.trim() || null,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionText: stripHtml(raw.description ?? ""),
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          expiresAt: null,
        },
      ];
    });
  }
}

/**
 * Arbeitnow public API adapter.
 * Terms compliance:
 *  - Attribution + direct link back to Arbeitnow included on every listing.
 */
interface ArbeitnowJob {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  job_types?: string[];
  location: string;
  created_at?: number;
}

export class ArbeitnowSource implements JobSource {
  readonly name = "arbeitnow" as const;

  async fetchJobs(limit = 30): Promise<NormalizedJob[]> {
    const response = await fetch("https://www.arbeitnow.com/api/job-board-api", {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      throw new Error(`Arbeitnow fetch failed with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as { data?: ArbeitnowJob[] };
    const jobs = (payload.data ?? []).slice(0, Math.min(Math.max(limit, 1), 100));

    return jobs.flatMap((raw): NormalizedJob[] => {
      const safeUrl = sanitizeExternalUrl(raw.url);
      if (!safeUrl || !raw.title || !raw.company_name) return [];

      return [
        {
          source: "arbeitnow",
          sourceJobId: raw.slug,
          sourceUrl: safeUrl,
          sourceAttribution: "Via Arbeitnow",
          allowPublicIndex: false,
          companyName: raw.company_name.trim(),
          title: raw.title.trim(),
          location: raw.location || null,
          countryCode: raw.remote ? "GLOBAL" : null,
          workMode: inferWorkMode(raw.location, raw.remote),
          employmentType: raw.job_types?.[0] ?? null,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionText: stripHtml(raw.description ?? ""),
          postedAt: raw.created_at ? new Date(raw.created_at * 1000) : null,
          expiresAt: null,
        },
      ];
    });
  }
}
