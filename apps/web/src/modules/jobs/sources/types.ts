/**
 * Pluggable JobSource adapter contract (legal-first ingestion, ADR-0003).
 * Add commercial licensed feeds later without touching search, matching, or UI code.
 */
export interface NormalizedJob {
  source: "usajobs" | "remotive" | "arbeitnow" | "jobicy" | "himalayas" | "user_paste" | "direct";
  sourceJobId: string | null;
  sourceUrl: string;
  sourceAttribution: string | null;
  allowPublicIndex: boolean;
  companyName: string;
  title: string;
  location: string | null;
  countryCode: string | null;
  workMode: "remote" | "hybrid" | "onsite" | "unknown";
  employmentType: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  descriptionText: string;
  postedAt: Date | null;
  expiresAt: Date | null;
}

export interface JobSource {
  readonly name: NormalizedJob["source"];
  fetchJobs(limit?: number): Promise<NormalizedJob[]>;
}
