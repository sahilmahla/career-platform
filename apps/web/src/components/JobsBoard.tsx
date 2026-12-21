"use client";

import {
  ArrowUpRight,
  Bell,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { JobAlertsManager } from "@/components/JobAlertsManager";
import { useRegion } from "@/components/RegionProvider";
import { JOB_LANGUAGE_LABELS, type JobLanguage } from "@/modules/jobs/geo";
import { JOB_CATEGORY_LABELS, type JobCategory } from "@/modules/jobs/quality";

interface JobItem {
  id: string;
  applyMode?: "direct" | "external";
  source: string;
  sourceUrl: string;
  sourceAttribution: string | null;
  companyName: string;
  title: string;
  category?: JobCategory;
  location: string | null;
  countryCodes?: string[];
  language?: JobLanguage;
  workMode: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  extractedSkills: string[];
  descriptionSnippet: string;
  descriptionText: string;
  detailRef?: string | null;
  postedAt: string | null;
  qualityScore?: number;
  freshnessBadge?: string;
}

interface JobsApiPayload {
  mode?: string;
  jobs: JobItem[];
  totalAvailable: number;
  totalMatched: number;
  indiaAvailable: number;
  countryAvailable: number;
  directAvailable: number;
  marketTotal: number | null;
  categoryCounts: Record<string, number>;
  page: number;
  limit: number;
  totalPages: number;
  hasMore: boolean;
}

const DIRECT_ATS = new Set(["direct", "greenhouse", "lever", "ashby", "smartrecruiters"]);

const COUNTRY_DISPLAY: Record<string, string> = {
  IN: "India",
  US: "United States",
  UK: "United Kingdom",
  EU: "Europe",
  CA: "Canada",
  AU: "Australia",
  DE: "Germany",
  FR: "France",
  NL: "Netherlands",
  ES: "Spain",
  SG: "Singapore",
  AE: "UAE",
  ROW: "Your region",
};

const AVATAR_GRADIENTS = [
  "from-emerald-500 to-teal-700",
  "from-sky-500 to-blue-700",
  "from-indigo-500 to-violet-700",
  "from-amber-500 to-orange-600",
  "from-rose-500 to-pink-700",
  "from-cyan-500 to-teal-700",
  "from-slate-600 to-slate-800",
];

function companyInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function avatarTone(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length]!;
}

function computeClientMatch(resumeText: string, job: JobItem) {
  const lower = resumeText.toLowerCase();
  const skills = job.extractedSkills;
  if (skills.length === 0) return null;
  const matched = skills.filter((s) => lower.includes(s.toLowerCase()));
  const missing = skills.filter((s) => !lower.includes(s.toLowerCase()));
  const pct = Math.round((matched.length / skills.length) * 100);
  return { pct, matched, missing };
}

function formatSalary(job: JobItem): string | null {
  if (!job.salaryMin && !job.salaryMax) return null;
  const cur = job.salaryCurrency ?? "USD";
  if (job.salaryMin && job.salaryMax && job.salaryMin !== job.salaryMax) {
    return `${cur} ${job.salaryMin.toLocaleString()} – ${job.salaryMax.toLocaleString()}`;
  }
  return `${cur} ${(job.salaryMax ?? job.salaryMin)!.toLocaleString()}`;
}

function pageNumbers(current: number, total: number): Array<number | "dots"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: Array<number | "dots"> = [1];
  if (current > 3) out.push("dots");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) out.push(p);
  if (current < total - 2) out.push("dots");
  out.push(total);
  return out;
}

const JOB_PREFS_KEY = "cp_job_prefs_v3";
const PAGE_SIZE = 30;

export function JobsBoard() {
  const { region, detectedSource } = useRegion();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [totalAvailable, setTotalAvailable] = useState<number>(0);
  const [totalMatched, setTotalMatched] = useState<number>(0);
  const [countryAvailable, setCountryAvailable] = useState<number>(0);
  const [directAvailable, setDirectAvailable] = useState<number>(0);
  const [marketTotal, setMarketTotal] = useState<number | null>(null);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [cacheMode, setCacheMode] = useState<string>("");

  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [source, setSource] = useState("");
  // Clean 2-mode switcher: user's detected country vs Global.
  const [viewScope, setViewScope] = useState<"local" | "global">("local");
  const [includeRemoteGlobal, setIncludeRemoteGlobal] = useState<boolean>(true);
  const [language, setLanguage] = useState<string>("en");
  const [postedDays, setPostedDays] = useState<string>("");
  const [category, setCategory] = useState<string>("all");
  const [applyTab, setApplyTab] = useState<"all" | "direct" | "external">("all");
  const [sortBy, setSortBy] = useState<"quality" | "match" | "newest">("quality");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailCache, setDetailCache] = useState<Record<string, { text: string; skills: string[] }>>({});
  const [detailLoading, setDetailLoading] = useState(false);

  const [showFilters, setShowFilters] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [showResumeBar, setShowResumeBar] = useState(false);

  const [resumeText, setResumeText] = useState("");
  const [resumeLabel, setResumeLabel] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefsReady, setPrefsReady] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const responseCache = useRef<Map<string, JobsApiPayload>>(new Map());
  const listTopRef = useRef<HTMLDivElement>(null);

  const userCountryCode = region && region !== "ROW" ? region : "GLOBAL";
  const userCountryName = COUNTRY_DISPLAY[userCountryCode] ?? "Global";

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cp_resume_draft");
      if (saved && saved.trim().length >= 30) {
        setResumeText(saved);
        setResumeLabel("Saved resume");
      }
      const rawPrefs = localStorage.getItem(JOB_PREFS_KEY);
      if (rawPrefs) {
        const p = JSON.parse(rawPrefs) as {
          viewScope?: "local" | "global";
          includeRemoteGlobal?: boolean;
          language?: string;
        };
        if (p.viewScope === "local" || p.viewScope === "global") setViewScope(p.viewScope);
        if (typeof p.includeRemoteGlobal === "boolean") setIncludeRemoteGlobal(p.includeRemoteGlobal);
        if (p.language) setLanguage(p.language);
      }
    } catch {
      // ignore
    }
    setPrefsReady(true);
  }, []);

  function savePrefs(next: { viewScope: "local" | "global"; includeRemoteGlobal: boolean; language: string }) {
    try {
      localStorage.setItem(JOB_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function applyPayload(data: JobsApiPayload, scrollTop: boolean) {
    setJobs(data.jobs ?? []);
    setTotalAvailable(Number(data.totalAvailable ?? 0));
    setTotalMatched(Number(data.totalMatched ?? 0));
    setCountryAvailable(Number(data.countryAvailable ?? 0));
    setDirectAvailable(Number(data.directAvailable ?? 0));
    setMarketTotal(typeof data.marketTotal === "number" ? data.marketTotal : null);
    setCategoryCounts(data.categoryCounts ?? {});
    setPage(Number(data.page ?? 1));
    setTotalPages(Number(data.totalPages ?? 1));
    setCacheMode(data.mode ?? "");
    setSelectedId((data.jobs ?? [])[0]?.id ?? null);
    if (scrollTop) {
      listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  async function fetchJobs(targetPage: number, opts?: { q?: string; scrollTop?: boolean }) {
    const effectiveScope: "country_global" | "country" | "global" =
      viewScope === "global" || userCountryCode === "GLOBAL"
        ? "global"
        : includeRemoteGlobal
          ? "country_global"
          : "country";

    const qVal = (opts?.q ?? appliedQ).trim();
    const params = new URLSearchParams();
    if (qVal) params.set("q", qVal);
    if (workMode) params.set("workMode", workMode);
    if (source) params.set("source", source);
    if (effectiveScope !== "global") params.set("country", userCountryCode);
    params.set("scope", effectiveScope);
    if (language && language !== "all") params.set("language", language);
    if (category && category !== "all") params.set("category", category);
    if (applyTab && applyTab !== "all") params.set("applyTab", applyTab);
    if (postedDays) params.set("postedDays", postedDays);
    params.set("sort", sortBy === "newest" ? "newest" : "quality");
    params.set("page", String(targetPage));
    params.set("limit", String(PAGE_SIZE));

    const cacheKey = params.toString();
    const cached = responseCache.current.get(cacheKey);
    if (cached) {
      setError(null);
      setLoading(false);
      applyPayload(cached, Boolean(opts?.scrollTop));
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/jobs?${cacheKey}`);
      const data = (await res.json()) as JobsApiPayload & { error?: { message?: string } };
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not load jobs right now.");
        setJobs([]);
        return;
      }
      // Keep browser query cache bounded (last 40 queries).
      if (responseCache.current.size >= 40) {
        const firstKey = responseCache.current.keys().next().value;
        if (firstKey) responseCache.current.delete(firstKey);
      }
      responseCache.current.set(cacheKey, data);
      applyPayload(data, Boolean(opts?.scrollTop));
    } catch {
      setError("Network error while fetching jobs.");
    } finally {
      setLoading(false);
    }
  }

  // Wait until RegionProvider detects the visitor's real country so we don't flash US first.
  useEffect(() => {
    if (!prefsReady || detectedSource === "default") return;
    void fetchJobs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    prefsReady,
    detectedSource,
    userCountryCode,
    viewScope,
    includeRemoteGlobal,
    language,
    category,
    applyTab,
    postedDays,
    workMode,
    source,
    sortBy,
    appliedQ,
  ]);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedId) ?? jobs[0] ?? null,
    [jobs, selectedId],
  );

  // Lazy-hydrate full description only for the currently inspected role.
  useEffect(() => {
    if (!selectedJob) return;
    const key = selectedJob.id;
    if (detailCache[key]) return;
    if (!selectedJob.detailRef && selectedJob.descriptionText.length > 200) return;

    let cancelled = false;
    setDetailLoading(true);
    const qs = new URLSearchParams();
    if (selectedJob.detailRef) qs.set("ref", selectedJob.detailRef);
    qs.set("id", selectedJob.id);

    fetch(`/api/jobs/detail?${qs.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.descriptionText) return;
        setDetailCache((prev) => ({
          ...prev,
          [key]: {
            text: String(data.descriptionText),
            skills: Array.isArray(data.extractedSkills) ? data.extractedSkills : [],
          },
        }));
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedJob, detailCache]);

  async function handleResumeUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resumes/parse", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not parse resume.");
        return;
      }
      const raw = data?.structured?.rawText ?? "";
      setResumeText(raw);
      setResumeLabel(file.name);
      setSortBy("match");
      setShowResumeBar(false);
      try {
        localStorage.setItem("cp_resume_draft", raw);
      } catch {
        // ignore
      }
    } catch {
      setError("Network error while uploading resume.");
    } finally {
      setUploading(false);
    }
  }

  const rankedJobs = useMemo(() => {
    const withMatch = jobs.map((job) => {
      const hydrated = detailCache[job.id];
      const effectiveSkills = hydrated?.skills.length ? hydrated.skills : job.extractedSkills;
      const effectiveJob = hydrated ? { ...job, extractedSkills: effectiveSkills, descriptionText: hydrated.text } : job;
      const match = resumeText.trim().length >= 30 ? computeClientMatch(resumeText, effectiveJob) : null;
      return { job: effectiveJob, match };
    });
    if (sortBy === "match" && resumeText.trim().length >= 30) {
      withMatch.sort((a, b) => (b.match?.pct ?? -1) - (a.match?.pct ?? -1));
    }
    return withMatch;
  }, [jobs, detailCache, resumeText, sortBy]);

  const activeEntry = useMemo(() => {
    if (!selectedJob) return null;
    return rankedJobs.find((x) => x.job.id === selectedJob.id) ?? rankedJobs[0] ?? null;
  }, [rankedJobs, selectedJob]);

  const sortedCategories = useMemo(
    () =>
      Object.entries(categoryCounts)
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1]),
    [categoryCounts],
  );

  function saveToTracker(job: JobItem) {
    setSavedIds((prev) => (prev.includes(job.id) ? prev : [...prev, job.id]));
    try {
      const raw = localStorage.getItem("cp_local_applications");
      const list = raw ? (JSON.parse(raw) as Array<Record<string, unknown>>) : [];
      if (!list.some((it) => it.jobUrl === job.sourceUrl && it.roleTitle === job.title)) {
        list.unshift({
          id: crypto.randomUUID(),
          companyName: job.companyName,
          roleTitle: job.title,
          jobUrl: job.sourceUrl,
          status: "saved",
          notes: `Saved from Job Board (${job.workMode})`,
          updatedAt: new Date().toISOString(),
        });
        localStorage.setItem("cp_local_applications", JSON.stringify(list));
      }
    } catch {
      // ignore
    }
  }

  function toggleCompare(jobId: string) {
    setCompareIds((prev) => {
      if (prev.includes(jobId)) return prev.filter((id) => id !== jobId);
      if (prev.length >= 2) return [prev[1]!, jobId];
      return [...prev, jobId];
    });
  }

  function sendToTailor(job: JobItem) {
    const desc = detailCache[job.id]?.text || job.descriptionText || job.descriptionSnippet;
    try {
      sessionStorage.setItem(
        "cp_selected_job",
        JSON.stringify({
          title: job.title,
          companyName: job.companyName,
          url: job.sourceUrl,
          descriptionText: desc,
        }),
      );
    } catch {
      // ignore
    }
  }

  const activeFilterCount = [source, postedDays, applyTab !== "all" ? "1" : ""].filter(Boolean).length;

  return (
    <div>
      {/* Compact Glowing Command Hero */}
      <section className="jobs-hero border-b border-slate-200/80 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-5 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-2xl tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                Jobs in {viewScope === "global" || userCountryCode === "GLOBAL" ? "Worldwide" : userCountryName}
              </h1>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                {loading && totalAvailable === 0
                  ? "Loading live index…"
                  : marketTotal
                    ? `${marketTotal.toLocaleString()} market roles · ${totalAvailable.toLocaleString()} indexed`
                    : `${totalAvailable.toLocaleString()} live · ${directAvailable.toLocaleString()} direct`}
                {cacheMode === "snapshot" && (
                  <span className="text-[10px] font-normal opacity-75">· cached</span>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResumeBar((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  resumeLabel || showResumeBar
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-200"
                }`}
              >
                {resumeLabel ? <FileText className="h-3.5 w-3.5" /> : <UploadCloud className="h-3.5 w-3.5" />}
                {resumeLabel ? "Resume linked" : "Rank with resume"}
              </button>
              <button
                type="button"
                onClick={() => setShowAlerts((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  showAlerts
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-200"
                }`}
              >
                <Bell className="h-3.5 w-3.5" />
                Alerts
              </button>
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  showFilters || activeFilterCount > 0
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-200"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
              </button>
            </div>
          </div>

          {/* Single Unified Search Command Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setAppliedQ(q);
            }}
            className="mt-4 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center dark:border-white/12 dark:bg-[#0e131b]"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, company, or skill (e.g. Go, Product, Stripe, Data)"
                className="w-full rounded-xl bg-transparent py-2.5 pl-9 pr-3 text-[13px] text-slate-950 outline-none placeholder:text-slate-400 dark:text-white"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0 dark:border-white/10">
              <select
                aria-label="Work mode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 outline-none dark:border-white/10 dark:bg-[#151c27] dark:text-slate-200"
              >
                <option value="">Any mode</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
                <option value="onsite">On-site</option>
              </select>
              <select
                aria-label="Language"
                value={language}
                onChange={(e) => {
                  const nextLang = e.target.value;
                  setLanguage(nextLang);
                  savePrefs({ viewScope, includeRemoteGlobal, language: nextLang });
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 outline-none dark:border-white/10 dark:bg-[#151c27] dark:text-slate-200"
              >
                {(Object.keys(JOB_LANGUAGE_LABELS) as Array<keyof typeof JOB_LANGUAGE_LABELS>).map((lang) => (
                  <option key={lang} value={lang}>
                    {JOB_LANGUAGE_LABELS[lang]}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="btn-brand rounded-xl px-5 py-2 text-xs font-semibold"
              >
                Search
              </button>
            </div>
          </form>

          {/* Clean 2-Option Market Switcher: Detected Country vs Global ONLY */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {userCountryCode !== "GLOBAL" && (
                <div
                  role="group"
                  aria-label="Location scope"
                  className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold dark:border-white/10 dark:bg-[#151c27]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setViewScope("local");
                      savePrefs({ viewScope: "local", includeRemoteGlobal, language });
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                      viewScope === "local"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    {userCountryName}
                    {countryAvailable > 0 && (
                      <span className={`font-mono text-[10px] tabular-nums ${viewScope === "local" ? "text-white/85" : "text-slate-400"}`}>
                        {countryAvailable.toLocaleString()}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewScope("global");
                      savePrefs({ viewScope: "global", includeRemoteGlobal, language });
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                      viewScope === "global"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    <Globe className="h-3 w-3" />
                    Global
                    {totalAvailable > 0 && (
                      <span className={`font-mono text-[10px] tabular-nums ${viewScope === "global" ? "text-white/85" : "text-slate-400"}`}>
                        {totalAvailable.toLocaleString()}
                      </span>
                    )}
                  </button>
                </div>
              )}

              {viewScope === "local" && userCountryCode !== "GLOBAL" && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={includeRemoteGlobal}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setIncludeRemoteGlobal(next);
                      savePrefs({ viewScope, includeRemoteGlobal: next, language });
                    }}
                    className="h-3.5 w-3.5 rounded accent-emerald-600"
                  />
                  Include worldwide remote
                </label>
              )}
            </div>

            <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {loading
                  ? "Loading…"
                  : `${totalMatched.toLocaleString()} matching · Page ${page}/${totalPages}`}
              </span>
              <select
                aria-label="Sort results"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 dark:border-white/10 dark:bg-[#151c27] dark:text-slate-200"
              >
                <option value="quality">Best quality</option>
                <option value="newest">Newest first</option>
                {resumeLabel && <option value="match">Resume match %</option>}
              </select>
            </div>
          </div>

          {/* Expandable Resume Upload Strip */}
          {showResumeBar && (
            <div className="panel mt-3 flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-950 dark:text-white">
                    {resumeLabel ? `Ranking against: ${resumeLabel}` : "Attach your PDF or DOCX resume"}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Scores visible roles locally on skill overlap — zero cost, instant feedback.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={(e) => void handleResumeUpload(e.target.files?.[0])}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="btn-brand inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  {uploading ? "Parsing…" : resumeLabel ? "Swap resume" : "Upload file"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowResumeBar(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  aria-label="Close resume bar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Expandable Alerts */}
          {showAlerts && (
            <div className="mt-3">
              <JobAlertsManager initialQuery={appliedQ} />
            </div>
          )}

          {/* Expandable Extra Filters */}
          {showFilters && (
            <div className="panel mt-3 flex flex-wrap items-center gap-3 p-3.5 text-xs">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-white/10 dark:bg-[#151c27]">
                {(["all", "direct", "external"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setApplyTab(tab)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      applyTab === tab
                        ? "bg-white text-slate-950 shadow-xs dark:bg-[#222d3f] dark:text-white"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {tab === "all" ? "All sources" : tab === "direct" ? "Direct employer ATS" : "Partner boards"}
                  </button>
                ))}
              </div>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-white/10 dark:bg-[#151c27] dark:text-slate-200"
              >
                <option value="">Every feed</option>
                <option value="greenhouse">Greenhouse (Direct)</option>
                <option value="smartrecruiters">SmartRecruiters (Direct)</option>
                <option value="lever">Lever (Direct)</option>
                <option value="ashby">Ashby (Direct)</option>
                <option value="arbeitnow">Arbeitnow</option>
                <option value="jobicy">Jobicy</option>
                <option value="himalayas">Himalayas</option>
                <option value="remoteok">RemoteOK</option>
                <option value="workingnomads">Working Nomads</option>
                <option value="remotive">Remotive</option>
                <option value="adzuna">Adzuna</option>
              </select>
              <select
                value={postedDays}
                onChange={(e) => setPostedDays(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 dark:border-white/10 dark:bg-[#151c27] dark:text-slate-200"
              >
                <option value="">Posted anytime</option>
                <option value="1">Last 24 hours</option>
                <option value="7">Last 7 days</option>
                <option value="14">Last 14 days</option>
                <option value="30">Last 30 days</option>
              </select>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSource("");
                    setPostedDays("");
                    setApplyTab("all");
                  }}
                  className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  Reset filters
                </button>
              )}
            </div>
          )}

          {/* Auto-hiding Category Strip */}
          {sortedCategories.length > 1 && (
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                  category === "all"
                    ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                    : "border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300"
                }`}
              >
                All ({Object.values(categoryCounts).reduce((a, b) => a + b, 0).toLocaleString()})
              </button>
              {sortedCategories.map(([cat, count]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                    category === cat
                      ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950"
                      : "border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300"
                  }`}
                >
                  {JOB_CATEGORY_LABELS[cat as JobCategory] ?? cat} ({count.toLocaleString()})
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Main Master-Detail Workspace */}
      <div ref={listTopRef} className="mx-auto max-w-7xl scroll-mt-16 px-5 py-6">
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
            {error}
          </div>
        )}

        {/* Compare Drawer */}
        {compareIds.length === 2 && (() => {
          const pair = compareIds
            .map((id) => rankedJobs.find((x) => x.job.id === id)?.job)
            .filter((j): j is JobItem => Boolean(j));
          if (pair.length < 2) return null;
          return (
            <div className="panel mb-5 border-emerald-500/35 bg-emerald-500/[0.05] p-4">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Side-by-side comparison
                </p>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Clear
                </button>
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {pair.map((j) => (
                  <div key={j.id} className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-white/10 dark:bg-[#0e131b]">
                    <p className="font-semibold text-slate-950 dark:text-white">{j.title}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {j.companyName} · {j.location || "Unspecified"} · {j.workMode}
                    </p>
                    <p className="mt-1.5 font-mono text-emerald-600 dark:text-emerald-400">
                      {formatSalary(j) ?? "Salary undisclosed"}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      Skills: {j.extractedSkills.slice(0, 8).join(", ") || "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        <div className="grid gap-5 pb-20 lg:grid-cols-12 lg:pb-0">
          {/* LEFT: Fast Scannable Job List */}
          <div className="space-y-2.5 lg:col-span-5">
            {loading &&
              Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="panel animate-pulse p-4">
                  <div className="flex gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-white/10" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
                      <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-white/10" />
                    </div>
                  </div>
                </div>
              ))}

            {!loading && rankedJobs.length === 0 && !error && (
              <div className="panel p-10 text-center text-[13px] text-slate-500 dark:text-slate-400">
                No listings matched those filters. Try switching to{" "}
                <button
                  type="button"
                  onClick={() => {
                    setViewScope("global");
                    setLanguage("all");
                    setCategory("all");
                    setQ("");
                    setAppliedQ("");
                  }}
                  className="font-semibold text-emerald-600 underline underline-offset-2 dark:text-emerald-400"
                >
                  Global · All languages
                </button>
                .
              </div>
            )}

            {!loading &&
              rankedJobs.map(({ job, match }) => {
                const isSelected = activeEntry?.job.id === job.id;
                const isDirect = DIRECT_ATS.has(job.source);
                const sal = formatSalary(job);

                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setSelectedId(job.id)}
                    className={`group flex w-full gap-3.5 rounded-2xl border p-4 text-left transition-all duration-150 ${
                      isSelected
                        ? "border-emerald-500/60 bg-white shadow-md shadow-emerald-500/8 ring-1 ring-emerald-500/20 dark:border-emerald-400/50 dark:bg-[#111926]"
                        : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm dark:border-white/10 dark:bg-[#0e131b] dark:hover:border-white/20"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white shadow-xs ${avatarTone(job.companyName)}`}
                      aria-hidden="true"
                    >
                      {companyInitials(job.companyName)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="line-clamp-1 text-[14px] font-semibold text-slate-950 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400">
                          {job.title}
                        </h2>
                        {match && (
                          <span className="shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                            {match.pct}%
                          </span>
                        )}
                      </div>

                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{job.companyName}</span>
                        {" · "}
                        {job.location || "Worldwide"}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {isDirect && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            Direct
                          </span>
                        )}
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium capitalize text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                          {job.workMode}
                        </span>
                        {sal && (
                          <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-700 tabular-nums dark:text-sky-300">
                            {sal}
                          </span>
                        )}
                        {job.freshnessBadge && job.freshnessBadge !== "Older" && (
                          <span className="text-[10px] text-slate-400">{job.freshnessBadge}</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}

            {/* True Server-Backed Page-Number Pagination (scales cleanly to 200k+ roles) */}
            {!loading && totalPages > 1 && (
              <nav
                aria-label="Job results pagination"
                className="flex flex-wrap items-center justify-between gap-2 pt-3"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => void fetchJobs(page - 1, { scrollTop: true })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-[#0e131b] dark:text-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>

                <div className="flex items-center gap-1">
                  {pageNumbers(page, totalPages).map((item, idx) =>
                    item === "dots" ? (
                      <span key={`d-${idx}`} className="px-1.5 font-mono text-xs text-slate-400">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => void fetchJobs(item, { scrollTop: true })}
                        aria-current={item === page ? "page" : undefined}
                        className={`min-w-8 rounded-lg border px-2 py-1.5 font-mono text-xs font-semibold tabular-nums transition ${
                          item === page
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-500 dark:border-white/10 dark:bg-[#0e131b] dark:text-slate-300"
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}
                </div>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => void fetchJobs(page + 1, { scrollTop: true })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-[#0e131b] dark:text-slate-200"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </nav>
            )}
          </div>

          {/* RIGHT: Sticky Instant Detail Preview Pane */}
          <aside className="hidden lg:col-span-7 lg:block">
            {activeEntry ? (
              (() => {
                const { job, match } = activeEntry;
                const isDirect = DIRECT_ATS.has(job.source);
                const fullText = detailCache[job.id]?.text || job.descriptionText || job.descriptionSnippet;
                const sal = formatSalary(job);
                const isSaved = savedIds.includes(job.id);
                const isComparing = compareIds.includes(job.id);

                return (
                  <div className="panel sticky top-20 flex max-h-[calc(100vh-6.5rem)] flex-col overflow-hidden">
                    <div className="border-b border-slate-200 p-6 dark:border-white/10">
                      <div className="flex items-start gap-4">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-bold text-white shadow-sm ${avatarTone(job.companyName)}`}
                          aria-hidden="true"
                        >
                          {companyInitials(job.companyName)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                                isDirect
                                  ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                  : "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300"
                              }`}
                            >
                              {isDirect ? <CheckCircle2 className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
                              {job.sourceAttribution ?? job.source}
                            </span>
                            {job.language && job.language !== "en" && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-600 dark:bg-white/[0.07] dark:text-slate-300">
                                {job.language}
                              </span>
                            )}
                            {match && (
                              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                {match.pct}% resume match
                              </span>
                            )}
                          </div>
                          <h2 className="mt-2 font-serif text-2xl leading-snug text-slate-950 dark:text-white">
                            {job.title}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{job.companyName}</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {job.location || "Worldwide"} · <span className="capitalize">{job.workMode}</span>
                            </span>
                            {sal && (
                              <span className="font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                                {sal}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <a
                          href={job.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
                        >
                          {isDirect ? `Apply on ${job.companyName}` : "Open source posting"}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <Link
                          href="/tailor"
                          onClick={() => sendToTailor(job)}
                          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-white/12 dark:bg-[#151c27] dark:text-white dark:hover:border-emerald-400"
                        >
                          Tailor resume
                        </Link>
                        <Link
                          href="/interview"
                          onClick={() => sendToTailor(job)}
                          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-200"
                        >
                          Prep
                        </Link>
                        <button
                          type="button"
                          onClick={() => saveToTracker(job)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                            isSaved
                              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-300"
                          }`}
                        >
                          {isSaved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                          {isSaved ? "Saved" : "Save"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompare(job.id)}
                          className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                            isComparing
                              ? "border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                              : "border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-300"
                          }`}
                        >
                          {isComparing ? "Comparing" : "Compare"}
                        </button>
                        <Link
                          href={`/jobs/${job.id}`}
                          onClick={() => sendToTailor(job)}
                          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400"
                        >
                          Permalink <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="flex-1 space-y-5 overflow-y-auto p-6">
                      {match ? (
                        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                          {match.matched.map((s) => (
                            <span
                              key={`m-${s}`}
                              className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300"
                            >
                              ✓ {s}
                            </span>
                          ))}
                          {match.missing.map((s) => (
                            <span
                              key={`x-${s}`}
                              className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-700 dark:text-amber-300"
                            >
                              + {s}
                            </span>
                          ))}
                        </div>
                      ) : (
                        job.extractedSkills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                            {job.extractedSkills.slice(0, 12).map((s) => (
                              <span
                                key={s}
                                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )
                      )}

                      <div>
                        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Role description
                        </h3>
                        {detailLoading && !detailCache[job.id] ? (
                          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                            Loading full description directly from {job.companyName}…
                          </div>
                        ) : (
                          <div className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                            {fullText}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="panel flex h-80 items-center justify-center p-10 text-sm text-slate-400">
                Select any role on the left to inspect its full details and direct apply link.
              </div>
            )}
          </aside>
        </div>

        {/* Mobile quick link to full detail for selected job */}
        {activeEntry && (
          <div className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-lg lg:hidden dark:border-white/15 dark:bg-[#0e131b]/95">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-950 dark:text-white">
                {activeEntry.job.title}
              </p>
              <p className="truncate text-[11px] text-slate-500">{activeEntry.job.companyName}</p>
            </div>
            <Link
              href={`/jobs/${activeEntry.job.id}`}
              onClick={() => sendToTailor(activeEntry.job)}
              className="btn-brand shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              Open role
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
