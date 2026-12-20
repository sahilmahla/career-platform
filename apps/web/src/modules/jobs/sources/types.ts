/**
 * Pluggable JobSource adapter contract (legal-first ingestion, ADR-0003).
 * Add commercial licensed feeds later without touching search, matching, or UI code.
 */
export type JobSourceName =
  | "usajobs"
  | "remotive"
  | "arbeitnow"
  | "jobicy"
  | "himalayas"
  | "remoteok"
  | "workingnomads"
  | "greenhouse"
  | "lever"
  | "ashby"
  | "smartrecruiters"
  | "adzuna"
  | "user_paste"
  | "direct";

export interface NormalizedJob {
  source: JobSourceName;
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
  /** Optional hint for lazy full-description hydration from allowlisted ATS APIs. */
  detailRef?: string;
}

export interface JobSource {
  readonly name: JobSourceName;
  fetchJobs(limit?: number): Promise<NormalizedJob[]>;
}
