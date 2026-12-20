"use client";

import {
  ArrowUpRight,
  Bell,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckCircle2,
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
import {
  JOB_COUNTRY_OPTIONS,
  JOB_LANGUAGE_LABELS,
  type JobLanguage,
} from "@/modules/jobs/geo";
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

const DIRECT_ATS = new Set(["direct", "greenhouse", "lever", "ashby", "smartrecruiters"]);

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

const JOB_PREFS_KEY = "cp_job_prefs_v2";
const PAGE_SIZE = 60;

export function JobsBoard() {
  const { region } = useRegion();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [totalAvailable, setTotalAvailable] = useState<number>(0);
  const [totalMatched, setTotalMatched] = useState<number>(0);
  const [indiaAvailable, setIndiaAvailable] = useState<number>(0);
  const [directAvailable, setDirectAvailable] = useState<number>(0);
  const [marketTotal, setMarketTotal] = useState<number | null>(null);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [hasMore, setHasMore] = useState<boolean>(false);

  const [q, setQ] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [source, setSource] = useState("");
  const [scope, setScope] = useState<"country_global" | "country" | "global">("country_global");
  const [country, setCountry] = useState<string>("");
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
  const [loadingMore, setLoadingMore] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefsReady, setPrefsReady] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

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
          scope?: "country_global" | "country" | "global";
          country?: string;
          language?: string;
        };
        if (p.scope) setScope(p.scope);
        if (p.country) setCountry(p.country);
        if (p.language) setLanguage(p.language);
      }
    } catch {
      // ignore
    }
    setPrefsReady(true);
  }, []);

  const effectiveCountry = country || (region === "ROW" ? "GLOBAL" : region);

  function savePrefs(next: {
    scope: "country_global" | "country" | "global";
    country: string;
    language: string;
  }) {
    try {
      localStorage.setItem(JOB_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  async function fetchJobs(opts?: {
    append?: boolean;
    offset?: number;
    q?: string;
    workMode?: string;
    source?: string;
    country?: string;
    scope?: "country_global" | "country" | "global";
    language?: string;
    category?: string;
    applyTab?: "all" | "direct" | "external";
    postedDays?: string;
    sortBy?: "quality" | "match" | "newest";
  }) {
    const append = opts?.append ?? false;
    const offset = opts?.offset ?? 0;
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    const qVal = (opts?.q ?? q).trim();
    const wmVal = opts?.workMode ?? workMode;
    const srcVal = opts?.source ?? source;
    const cVal = opts?.country ?? effectiveCountry;
    const scVal = opts?.scope ?? scope;
    const langVal = opts?.language ?? language;
    const catVal = opts?.category ?? category;
    const appVal = opts?.applyTab ?? applyTab;
    const pdVal = opts?.postedDays ?? postedDays;
    const sVal = opts?.sortBy ?? sortBy;

    if (qVal) params.set("q", qVal);
    if (wmVal) params.set("workMode", wmVal);
    if (srcVal) params.set("source", srcVal);
    if (scVal !== "global" && cVal) params.set("country", cVal);
    params.set("scope", scVal);
    if (langVal && langVal !== "all") params.set("language", langVal);
    if (catVal && catVal !== "all") params.set("category", catVal);
    if (appVal && appVal !== "all") params.set("applyTab", appVal);
    if (pdVal) params.set("postedDays", pdVal);
    params.set("sort", sVal === "newest" ? "newest" : "quality");
    params.set("offset", String(offset));
    params.set("limit", String(PAGE_SIZE));

    try {
      const res = await fetch(`/api/jobs?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not load jobs right now.");
        if (!append) setJobs([]);
        return;
      }
      const nextJobs: JobItem[] = data.jobs ?? [];
      setJobs((prev) => {
        if (!append) return nextJobs;
        const existing = new Set(prev.map((p) => p.id));
        return [...prev, ...nextJobs.filter((j) => !existing.has(j.id))];
      });
      setTotalAvailable(Number(data.totalAvailable ?? nextJobs.length));
      setTotalMatched(Number(data.totalMatched ?? nextJobs.length));
      setIndiaAvailable(Number(data.indiaAvailable ?? 0));
      setDirectAvailable(Number(data.directAvailable ?? 0));
      setMarketTotal(typeof data.marketTotal === "number" ? data.marketTotal : null);
      if (data.categoryCounts && typeof data.categoryCounts === "object") {
        setCategoryCounts(data.categoryCounts as Record<string, number>);
      }
      setHasMore(Boolean(data.hasMore));
      if (!append) {
        setSelectedId(nextJobs[0]?.id ?? null);
      }
    } catch {
      setError("Network error while fetching jobs.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!prefsReady) return;
    void fetchJobs({ offset: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefsReady, effectiveCountry, scope, language, category, applyTab, postedDays, workMode, source, sortBy]);

  // Lazy-hydrate full job description for Greenhouse / SmartRecruiters roles on selection.
  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedId) ?? jobs[0] ?? null,
    [jobs, selectedId],
  );

  useEffect(() => {
    if (!selectedJob?.detailRef) return;
    const ref = selectedJob.detailRef;
    if (detailCache[ref]) return;
    let cancelled = false;
    setDetailLoading(true);
    fetch(`/api/jobs/detail?ref=${encodeURIComponent(ref)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.descriptionText) return;
        setDetailCache((prev) => ({
          ...prev,
          [ref]: {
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
      const hydrated = job.detailRef ? detailCache[job.detailRef] : undefined;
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
    const desc =
      (job.detailRef ? detailCache[job.detailRef]?.text : undefined) ||
      job.descriptionText ||
      job.descriptionSnippet;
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

  const quickMarkets = [
    { label: "India + Global", c: "IN", s: "country_global" as const },
    { label: "India only", c: "IN", s: "country" as const },
    { label: "US", c: "US", s: "country" as const },
    { label: "UK", c: "UK", s: "country" as const },
    { label: "Europe", c: "EU", s: "country" as const },
    { label: "Global (all)", c: "GLOBAL", s: "global" as const },
  ];

  const activeFilterCount = [source, postedDays, applyTab !== "all" ? "1" : ""].filter(Boolean).length;

  return (
    <div>
      {/* Compact Glowing Command Hero */}
      <section className="jobs-hero border-b border-slate-200/80 dark:border-white/10">
        <div className="mx-auto max-w-7xl px-5 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-2xl tracking-tight text-slate-950 sm:text-3xl dark:text-white">
                Live Job Index
              </h1>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                {loading && totalAvailable === 0
                  ? "Indexing live employer boards…"
                  : marketTotal
                    ? `${marketTotal.toLocaleString()} market roles · ${totalAvailable.toLocaleString()} indexed`
                    : `${totalAvailable.toLocaleString()} live · ${indiaAvailable.toLocaleString()} India · ${directAvailable.toLocaleString()} direct`}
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
              void fetchJobs({ offset: 0, q });
            }}
            className="mt-4 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row sm:items-center dark:border-white/12 dark:bg-[#0e131b]"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search title, company, or skill (e.g. Stripe, Go, Data Engineer, Product)"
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
                aria-label="Target country"
                value={scope === "global" ? "GLOBAL" : effectiveCountry}
                onChange={(e) => {
                  const val = e.target.value;
                  const nextScope = val === "GLOBAL" ? "global" : scope === "global" ? "country_global" : scope;
                  setCountry(val);
                  setScope(nextScope);
                  savePrefs({ scope: nextScope, country: val, language });
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 outline-none dark:border-white/10 dark:bg-[#151c27] dark:text-slate-200"
              >
                {JOB_COUNTRY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Preferred job language"
                value={language}
                onChange={(e) => {
                  const nextLang = e.target.value;
                  setLanguage(nextLang);
                  savePrefs({ scope, country, language: nextLang });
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

          {/* Quick Market Pills + Collapsible Drawers */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {quickMarkets.map((m) => {
                const active =
                  (m.s === "global" && scope === "global") ||
                  (m.s !== "global" && scope === m.s && effectiveCountry === m.c);
                return (
                  <button
                    key={m.label}
                    type="button"
                    onClick={() => {
                      setCountry(m.c);
                      setScope(m.s);
                      savePrefs({ scope: m.s, country: m.c, language });
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                        : "border-slate-200 bg-white/80 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-white/20"
                    }`}
                  >
                    {m.s === "global" && <Globe className="h-3 w-3" />}
                    {m.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                {loading
                  ? "Loading…"
                  : scope !== "global" && totalAvailable > totalMatched
                    ? `${totalMatched.toLocaleString()} in view of ${totalAvailable.toLocaleString()} total`
                    : `${totalMatched.toLocaleString()} matching`}
              </span>
              {!loading && scope !== "global" && totalAvailable > totalMatched && (
                <button
                  type="button"
                  onClick={() => {
                    setCountry("GLOBAL");
                    setScope("global");
                    setLanguage("all");
                    savePrefs({ scope: "global", country: "GLOBAL", language: "all" });
                  }}
                  className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                >
                  View all {totalAvailable.toLocaleString()}
                </button>
              )}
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
                    Scores every role locally on skill overlap — zero cost, instant feedback.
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
              <JobAlertsManager initialQuery={q} />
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
      <div className="mx-auto max-w-7xl px-5 py-6">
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
          {/* LEFT: Compact Scannable Job List */}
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
                    setScope("global");
                    setLanguage("all");
                    setCategory("all");
                    setQ("");
                  }}
                  className="font-semibold text-emerald-600 underline underline-offset-2 dark:text-emerald-400"
                >
                  Global · All languages
                </button>
                .
              </div>
            )}

            {rankedJobs.map(({ job, match }) => {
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

            {!loading && hasMore && (
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void fetchJobs({ append: true, offset: jobs.length })}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 text-xs font-semibold text-slate-900 transition hover:border-emerald-500 hover:text-emerald-700 disabled:opacity-60 dark:border-white/10 dark:bg-[#0e131b] dark:text-white dark:hover:border-emerald-400"
              >
                {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {loadingMore
                  ? "Loading more…"
                  : `Load ${Math.min(PAGE_SIZE, totalMatched - jobs.length)} more (${(totalMatched - jobs.length).toLocaleString()} remaining)`}
              </button>
            )}
          </div>

          {/* RIGHT: Sticky Instant Detail Preview Pane */}
          <aside className="hidden lg:col-span-7 lg:block">
            {activeEntry ? (
              (() => {
                const { job, match } = activeEntry;
                const isDirect = DIRECT_ATS.has(job.source);
                const fullText =
                  (job.detailRef ? detailCache[job.detailRef]?.text : undefined) ||
                  job.descriptionText ||
                  job.descriptionSnippet;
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
                        {detailLoading && job.detailRef && !detailCache[job.detailRef] ? (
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
