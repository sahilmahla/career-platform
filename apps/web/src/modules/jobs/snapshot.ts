import fs from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import type { JobLanguage } from "./geo";
import type { JobCategory } from "./quality";

export interface SnapshotJobRow {
  i: string;
  d: 0 | 1;
  s: string;
  u: string;
  a: string | null;
  c: string;
  t: string;
  cat: JobCategory;
  l: string | null;
  cc: string[];
  lg: JobLanguage;
  w: string;
  smin: number | null;
  smax: number | null;
  scur: string | null;
  sk: string[];
  sn: string;
  dt: string;
  dr: string | null;
  p: string | null;
  qs: number;
  fb: string;
}

export interface HydratedSnapshotJob {
  id: string;
  applyMode: "direct" | "external";
  source: string;
  sourceUrl: string;
  sourceAttribution: string | null;
  companyName: string;
  title: string;
  category: JobCategory;
  location: string | null;
  countryCodes: string[];
  language: JobLanguage;
  workMode: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  extractedSkills: string[];
  descriptionSnippet: string;
  descriptionText: string;
  detailRef: string | null;
  postedAt: string | null;
  qualityScore: number;
  freshnessBadge: string;
  _postedMs: number;
  _searchBlob: string;
}

export interface LoadedJobsSnapshot {
  generatedAt: string;
  sources: Array<{ source: string; count: number; error?: string }>;
  jobs: HydratedSnapshotJob[];
  byId: Map<string, HydratedSnapshotJob>;
  countryCounts: Record<string, number>;
  indiaCount: number;
  directCount: number;
}

declare global {
  var __cpJobsSnapshot: LoadedJobsSnapshot | null | undefined;
}

export function loadJobsSnapshot(): LoadedJobsSnapshot | null {
  if (globalThis.__cpJobsSnapshot !== undefined) {
    return globalThis.__cpJobsSnapshot;
  }

  const candidates = [
    path.join(process.cwd(), ".cache", "jobs-snapshot.json.gz"),
    path.join(process.cwd(), "apps", "web", ".cache", "jobs-snapshot.json.gz"),
  ];

  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) {
    globalThis.__cpJobsSnapshot = null;
    return null;
  }

  try {
    const raw = gunzipSync(fs.readFileSync(file)).toString("utf8");
    const parsed = JSON.parse(raw) as {
      v: number;
      generatedAt: string;
      sources: Array<{ source: string; count: number; error?: string }>;
      rows: SnapshotJobRow[];
    };

    const byId = new Map<string, HydratedSnapshotJob>();
    const countryCounts: Record<string, number> = {};
    let directCount = 0;

    const jobs: HydratedSnapshotJob[] = parsed.rows.map((r) => {
      if (r.d === 1) directCount += 1;
      for (const code of r.cc) {
        countryCounts[code] = (countryCounts[code] ?? 0) + 1;
      }
      const item: HydratedSnapshotJob = {
        id: r.i,
        applyMode: r.d === 1 ? "direct" : "external",
        source: r.s,
        sourceUrl: r.u,
        sourceAttribution: r.a,
        companyName: r.c,
        title: r.t,
        category: r.cat,
        location: r.l,
        countryCodes: r.cc,
        language: r.lg,
        workMode: r.w,
        salaryMin: r.smin,
        salaryMax: r.smax,
        salaryCurrency: r.scur,
        extractedSkills: r.sk,
        descriptionSnippet: r.sn,
        descriptionText: r.dt,
        detailRef: r.dr,
        postedAt: r.p,
        qualityScore: r.qs,
        freshnessBadge: r.fb,
        _postedMs: r.p ? Date.parse(r.p) || 0 : 0,
        _searchBlob: `${r.t} ${r.c} ${r.l ?? ""} ${r.sk.join(" ")} ${r.s}`.toLowerCase(),
      };
      byId.set(item.id, item);
      return item;
    });

    const loaded: LoadedJobsSnapshot = {
      generatedAt: parsed.generatedAt,
      sources: parsed.sources ?? [],
      jobs,
      byId,
      countryCounts,
      indiaCount: countryCounts.IN ?? 0,
      directCount,
    };
    globalThis.__cpJobsSnapshot = loaded;
    return loaded;
  } catch {
    globalThis.__cpJobsSnapshot = null;
    return null;
  }
}
