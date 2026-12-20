import { query } from "@/lib/db";
import { deduplicateJobs } from "./dedup";
import { AdzunaSource } from "./sources/adzuna";
import {
  AshbySource,
  GreenhouseSource,
  LeverSource,
  SmartRecruitersSource,
} from "./sources/ats-boards";
import {
  ArbeitnowSource,
  HimalayasSource,
  JobicySource,
  RemoteOkSource,
  RemotiveSource,
  WorkingNomadsSource,
} from "./sources/public-feeds";
import { UsaJobsSource } from "./sources/usajobs";
import type { JobSource, NormalizedJob } from "./sources/types";

export interface SyncSummary {
  fetched: number;
  deduplicated: number;
  upserted: number;
  deactivated: number;
  sources: Array<{ source: string; count: number; error?: string }>;
}

export function getEnabledSources(): JobSource[] {
  const sources: JobSource[] = [
    new GreenhouseSource(),
    new SmartRecruitersSource(),
    new LeverSource(),
    new AshbySource(),
    new ArbeitnowSource(),
    new JobicySource(),
    new HimalayasSource(),
    new RemoteOkSource(),
    new WorkingNomadsSource(),
    new RemotiveSource(),
  ];
  const adzuna = new AdzunaSource();
  if (adzuna.isConfigured()) sources.push(adzuna);
  const usaJobs = new UsaJobsSource();
  if (usaJobs.isConfigured()) sources.push(usaJobs);
  return sources;
}

export async function fetchFromEnabledSources(limitPerSource = 10_000): Promise<{
  jobs: ReturnType<typeof deduplicateJobs>;
  sources: Array<{ source: string; count: number; error?: string }>;
}> {
  const sources = getEnabledSources();
  const collected: NormalizedJob[] = [];
  const report: Array<{ source: string; count: number; error?: string }> = [];

  const settled = await Promise.allSettled(
    sources.map(async (source) => {
      const items = await source.fetchJobs(limitPerSource);
      return { name: source.name, items };
    }),
  );

  for (let i = 0; i < settled.length; i++) {
    const s = settled[i]!;
    const sourceName = sources[i]!.name;
    if (s.status === "fulfilled") {
      collected.push(...s.value.items);
      report.push({ source: s.value.name, count: s.value.items.length });
    } else {
      report.push({
        source: sourceName,
        count: 0,
        error: s.reason instanceof Error ? s.reason.message : "unknown fetch error",
      });
    }
  }

  return { jobs: deduplicateJobs(collected), sources: report };
}

export async function syncJobsToDatabase(limitPerSource = 100): Promise<SyncSummary> {
  const { jobs, sources } = await fetchFromEnabledSources(limitPerSource);
  let upserted = 0;

  for (const job of jobs) {
    await query(
      `insert into jobs (
         source, source_job_id, source_url, source_attribution, allow_public_index,
         dedup_hash, company_name, title, location, country_code, work_mode,
         employment_type, salary_min, salary_max, salary_currency,
         description_text, description_hash, extracted_skills, posted_at, expires_at,
         last_seen_at, is_active, updated_at
       ) values (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,now(),true,now()
       )
       on conflict (dedup_hash) do update set
         source_url = excluded.source_url,
         description_text = excluded.description_text,
         description_hash = excluded.description_hash,
         extracted_skills = excluded.extracted_skills,
         expires_at = excluded.expires_at,
         last_seen_at = now(),
         is_active = true,
         updated_at = now()`,
      [
        job.source,
        job.sourceJobId,
        job.sourceUrl,
        job.sourceAttribution,
        job.allowPublicIndex,
        job.dedupHash,
        job.companyName,
        job.title,
        job.location,
        job.countryCode,
        job.workMode,
        job.employmentType,
        job.salaryMin,
        job.salaryMax,
        job.salaryCurrency,
        job.descriptionText,
        job.descriptionHash,
        job.extractedSkills,
        job.postedAt ? job.postedAt.toISOString() : null,
        job.expiresAt ? job.expiresAt.toISOString() : null,
      ],
    );
    upserted += 1;
  }

  // Mark external feed jobs unseen for >7 days (or past expires_at) as inactive.
  const stale = await query(
    `update jobs
     set is_active = false, updated_at = now()
     where source in ('remotive', 'arbeitnow', 'jobicy', 'himalayas', 'remoteok', 'workingnomads', 'greenhouse', 'lever', 'ashby', 'smartrecruiters', 'adzuna', 'usajobs')
       and is_active = true
       and (
         last_seen_at < now() - interval '7 days'
         or (expires_at is not null and expires_at < now())
       )`,
  );

  return {
    fetched: sources.reduce((sum, s) => sum + s.count, 0),
    deduplicated: jobs.length,
    upserted,
    deactivated: stale.rowCount ?? 0,
    sources,
  };
}
