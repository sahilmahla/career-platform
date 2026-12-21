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
 * Terms compliance: attribution + direct link back to Remotive, no Google Jobs re-syndication.
 */
export class RemotiveSource implements JobSource {
  readonly name = "remotive" as const;

  async fetchJobs(limit = 100): Promise<NormalizedJob[]> {
    const url = `https://remotive.com/api/remote-jobs?limit=${Math.min(Math.max(limit, 1), 150)}`;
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

      const location = raw.candidate_required_location || "Worldwide";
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
          countryCode: location.toLowerCase().includes("usa") ? "US" : null,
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
 * Arbeitnow public API adapter (fetches pages 1–2 for broader EU/Global coverage).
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

  async fetchJobs(limit = 2_400): Promise<NormalizedJob[]> {
    const pages = limit > 500 ? [1, 2, 3, 4, 5, 6, 7, 8] : limit > 200 ? [1, 2, 3] : limit > 100 ? [1, 2] : [1];
    const settled = await Promise.allSettled(
      pages.map(async (p) => {
        const res = await fetch(`https://www.arbeitnow.com/api/job-board-api?page=${p}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(10_000),
          next: { revalidate: 3600 },
        });
        if (!res.ok) throw new Error(`Arbeitnow page ${p} HTTP ${res.status}`);
        const payload = (await res.json()) as { data?: ArbeitnowJob[] };
        return payload.data ?? [];
      }),
    );

    const rawJobs: ArbeitnowJob[] = [];
    for (const s of settled) {
      if (s.status === "fulfilled") rawJobs.push(...s.value);
    }
    if (rawJobs.length === 0) throw new Error("Arbeitnow returned zero jobs");

    return rawJobs.slice(0, limit).flatMap((raw): NormalizedJob[] => {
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
          countryCode: null,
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

/**
 * Jobicy public remote jobs API (free, zero-key).
 * Queries global + key market geos (india, usa, uk, europe, canada, australia)
 * in parallel for genuinely broad country coverage.
 */
interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  jobType?: string[];
  jobGeo?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  annualSalaryMin?: string | number;
  annualSalaryMax?: string | number;
  salaryCurrency?: string;
}

export class JobicySource implements JobSource {
  readonly name = "jobicy" as const;

  async fetchJobs(limit = 350): Promise<NormalizedJob[]> {
    const queries = [
      "https://jobicy.com/api/v2/remote-jobs?count=50",
      "https://jobicy.com/api/v2/remote-jobs?count=50&geo=india",
      "https://jobicy.com/api/v2/remote-jobs?count=50&geo=usa",
      "https://jobicy.com/api/v2/remote-jobs?count=50&geo=uk",
      "https://jobicy.com/api/v2/remote-jobs?count=50&geo=europe",
      "https://jobicy.com/api/v2/remote-jobs?count=50&geo=canada",
      "https://jobicy.com/api/v2/remote-jobs?count=50&geo=australia",
      "https://jobicy.com/api/v2/remote-jobs?count=50&geo=apac",
    ];
    const settled = await Promise.allSettled(
      queries.map(async (url) => {
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(10_000),
          next: { revalidate: 3600 },
        });
        if (!response.ok) throw new Error(`Jobicy HTTP ${response.status}`);
        const payload = (await response.json()) as { jobs?: JobicyJob[] };
        return payload.jobs ?? [];
      }),
    );

    const seenIds = new Set<number>();
    const combined: JobicyJob[] = [];
    for (const s of settled) {
      if (s.status !== "fulfilled") continue;
      for (const j of s.value) {
        if (seenIds.has(j.id)) continue;
        seenIds.add(j.id);
        combined.push(j);
      }
    }
    if (combined.length === 0) throw new Error("Jobicy returned zero jobs");

    return combined.slice(0, limit).flatMap((raw): NormalizedJob[] => {
      const safeUrl = sanitizeExternalUrl(raw.url);
      if (!safeUrl || !raw.jobTitle || !raw.companyName) return [];
      const min = Number(raw.annualSalaryMin);
      const max = Number(raw.annualSalaryMax);
      const postedAt = raw.pubDate ? new Date(raw.pubDate) : null;

      return [
        {
          source: "jobicy",
          sourceJobId: String(raw.id),
          sourceUrl: safeUrl,
          sourceAttribution: "Via Jobicy",
          allowPublicIndex: false,
          companyName: raw.companyName.trim(),
          title: stripHtml(raw.jobTitle).trim(),
          location: raw.jobGeo || "Anywhere",
          countryCode: null,
          workMode: "remote",
          employmentType: raw.jobType?.[0] ?? null,
          salaryMin: Number.isFinite(min) && min > 0 ? min : null,
          salaryMax: Number.isFinite(max) && max > 0 ? max : null,
          salaryCurrency: raw.salaryCurrency || null,
          descriptionText: stripHtml(raw.jobDescription || raw.jobExcerpt || ""),
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          expiresAt: null,
        },
      ];
    });
  }
}

/**
 * Himalayas public jobs API (free, zero-key, paginated 20 per offset).
 */
interface HimalayasJob {
  guid?: string;
  applicationLink?: string;
  title?: string;
  companyName?: string;
  locationRestrictions?: string[];
  employmentType?: string;
  minSalary?: number | null;
  maxSalary?: number | null;
  currency?: string | null;
  description?: string;
  excerpt?: string;
  pubDate?: number;
  expiryDate?: number;
}

export class HimalayasSource implements JobSource {
  readonly name = "himalayas" as const;

  async fetchJobs(limit = 160): Promise<NormalizedJob[]> {
    const offsets = [0, 20, 40, 60, 80, 100, 120, 140];
    const settled = await Promise.allSettled(
      offsets.map(async (offset) => {
        const res = await fetch(`https://himalayas.app/jobs/api?limit=20&offset=${offset}`, {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(10_000),
          next: { revalidate: 3600 },
        });
        if (!res.ok) throw new Error(`Himalayas offset ${offset} HTTP ${res.status}`);
        const payload = (await res.json()) as { jobs?: HimalayasJob[] };
        return payload.jobs ?? [];
      }),
    );

    const seen = new Set<string>();
    const rawJobs: HimalayasJob[] = [];
    for (const s of settled) {
      if (s.status !== "fulfilled") continue;
      for (const j of s.value) {
        const key = j.guid ?? j.applicationLink ?? "";
        if (!key || seen.has(key)) continue;
        seen.add(key);
        rawJobs.push(j);
      }
    }
    if (rawJobs.length === 0) throw new Error("Himalayas returned zero jobs");

    return rawJobs.slice(0, limit).flatMap((raw): NormalizedJob[] => {
      const safeUrl = sanitizeExternalUrl(raw.applicationLink ?? "");
      if (!safeUrl || !raw.title || !raw.companyName) return [];
      const locs =
        Array.isArray(raw.locationRestrictions) && raw.locationRestrictions.length > 0
          ? raw.locationRestrictions.join(", ")
          : "Worldwide";

      return [
        {
          source: "himalayas",
          sourceJobId: raw.guid ?? safeUrl,
          sourceUrl: safeUrl,
          sourceAttribution: "Via Himalayas",
          allowPublicIndex: false,
          companyName: raw.companyName.trim(),
          title: raw.title.trim(),
          location: locs,
          countryCode: null,
          workMode: "remote",
          employmentType: raw.employmentType ?? null,
          salaryMin: typeof raw.minSalary === "number" && raw.minSalary > 0 ? raw.minSalary : null,
          salaryMax: typeof raw.maxSalary === "number" && raw.maxSalary > 0 ? raw.maxSalary : null,
          salaryCurrency: raw.currency ?? null,
          descriptionText: stripHtml(raw.description || raw.excerpt || ""),
          postedAt: raw.pubDate ? new Date(raw.pubDate * 1000) : null,
          expiresAt: raw.expiryDate ? new Date(raw.expiryDate * 1000) : null,
        },
      ];
    });
  }
}

/**
 * RemoteOK public JSON feed (zero-key, attribution required).
 */
interface RemoteOkRow {
  id?: string | number;
  position?: string;
  company?: string;
  location?: string;
  url?: string;
  description?: string;
  date?: string;
  salary_min?: number;
  salary_max?: number;
  tags?: string[];
}

export class RemoteOkSource implements JobSource {
  readonly name = "remoteok" as const;

  async fetchJobs(limit = 100): Promise<NormalizedJob[]> {
    const res = await fetch("https://remoteok.com/api", {
      headers: { Accept: "application/json", "User-Agent": "ProofFit-JobIndex/1.0" },
      signal: AbortSignal.timeout(9_000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`RemoteOK HTTP ${res.status}`);
    const payload = (await res.json()) as RemoteOkRow[];
    const rows = Array.isArray(payload) ? payload.filter((r) => Boolean(r.id && r.position)) : [];

    return rows.slice(0, limit).flatMap((raw): NormalizedJob[] => {
      const safeUrl = sanitizeExternalUrl(raw.url ?? "");
      if (!safeUrl || !raw.position || !raw.company) return [];
      const postedAt = raw.date ? new Date(raw.date) : null;
      const tagsHint = Array.isArray(raw.tags) && raw.tags.length > 0 ? ` Skills: ${raw.tags.join(", ")}.` : "";
      return [
        {
          source: "remoteok",
          sourceJobId: String(raw.id),
          sourceUrl: safeUrl,
          sourceAttribution: "Via RemoteOK",
          allowPublicIndex: false,
          companyName: raw.company.trim(),
          title: stripHtml(raw.position).trim(),
          location: raw.location?.trim() || "Worldwide",
          countryCode: null,
          workMode: "remote",
          employmentType: null,
          salaryMin: typeof raw.salary_min === "number" && raw.salary_min > 0 ? raw.salary_min : null,
          salaryMax: typeof raw.salary_max === "number" && raw.salary_max > 0 ? raw.salary_max : null,
          salaryCurrency: raw.salary_min || raw.salary_max ? "USD" : null,
          descriptionText: `${stripHtml(raw.description ?? "")}${tagsHint}`.trim(),
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          expiresAt: null,
        },
      ];
    });
  }
}

/**
 * Working Nomads exposed jobs JSON feed (zero-key, attribution required).
 */
interface WorkingNomadsRow {
  url?: string;
  title?: string;
  description?: string;
  company_name?: string;
  location?: string;
  pub_date?: string;
  tags?: string;
}

export class WorkingNomadsSource implements JobSource {
  readonly name = "workingnomads" as const;

  async fetchJobs(limit = 60): Promise<NormalizedJob[]> {
    const res = await fetch("https://www.workingnomads.com/api/exposed_jobs/", {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(9_000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`WorkingNomads HTTP ${res.status}`);
    const rows = (await res.json()) as WorkingNomadsRow[];
    if (!Array.isArray(rows)) return [];

    return rows.slice(0, limit).flatMap((raw): NormalizedJob[] => {
      const safeUrl = sanitizeExternalUrl(raw.url ?? "");
      if (!safeUrl || !raw.title || !raw.company_name) return [];
      const postedAt = raw.pub_date ? new Date(raw.pub_date) : null;
      const tagsHint = raw.tags ? ` Skills: ${raw.tags}.` : "";
      return [
        {
          source: "workingnomads",
          sourceJobId: safeUrl,
          sourceUrl: safeUrl,
          sourceAttribution: "Via Working Nomads",
          allowPublicIndex: false,
          companyName: raw.company_name.trim(),
          title: stripHtml(raw.title).trim(),
          location: raw.location?.trim() || "Worldwide",
          countryCode: null,
          workMode: "remote",
          employmentType: null,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionText: `${stripHtml(raw.description ?? "")}${tagsHint}`.trim(),
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          expiresAt: null,
        },
      ];
    });
  }
}
