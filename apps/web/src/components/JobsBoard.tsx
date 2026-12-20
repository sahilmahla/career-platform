"use client";

import { ArrowUpRight, FileText, Globe, UploadCloud } from "lucide-react";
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
  postedAt: string | null;
  qualityScore?: number;
  freshnessBadge?: string;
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

const JOB_PREFS_KEY = "cp_job_prefs_v1";

export function JobsBoard() {
  const { region } = useRegion();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [mode, setMode] = useState<string>("");
  const [totalAvailable, setTotalAvailable] = useState<number>(0);
  const [sourcesInfo, setSourcesInfo] = useState<Array<{ source: string; count: number; error?: string }>>([]);
  const [q, setQ] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [source, setSource] = useState("");
  const [scope, setScope] = useState<"country_global" | "country" | "global">("country_global");
  const [country, setCountry] = useState<string>("");
  const [language, setLanguage] = useState<string>("en");
  const [visibleCount, setVisibleCount] = useState<number>(30);
  const [postedDays, setPostedDays] = useState<string>("");
  const [category, setCategory] = useState<string>("all");
  const [applyTab, setApplyTab] = useState<"all" | "direct" | "external">("all");
  const [sortBy, setSortBy] = useState<"quality" | "match" | "newest">("quality");
  const [resumeText, setResumeText] = useState("");
  const [resumeLabel, setResumeLabel] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefsReady, setPrefsReady] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cp_resume_draft");
      if (saved && saved.trim().length >= 30) {
        setResumeText(saved);
        setResumeLabel("Loaded from your saved resume");
        setSortBy("match");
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

  // Auto-default country to the detected visitor region when no manual override exists.
  const effectiveCountry = country || (region === "ROW" ? "GLOBAL" : region);

  useEffect(() => {
    if (!prefsReady) return;
    void loadJobs(q, workMode, source, effectiveCountry, scope, language);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefsReady, effectiveCountry, scope, language]);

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

  async function loadJobs(
    queryText: string,
    wm: string,
    src: string,
    targetCountry = effectiveCountry,
    targetScope = scope,
    targetLang = language,
  ) {
    setLoading(true);
    setError(null);
    setVisibleCount(30);
    const params = new URLSearchParams();
    if (queryText.trim()) params.set("q", queryText.trim());
    if (wm) params.set("workMode", wm);
    if (src) params.set("source", src);
    if (targetScope !== "global" && targetCountry) params.set("country", targetCountry);
    params.set("scope", targetScope);
    if (targetLang && targetLang !== "all") params.set("language", targetLang);
    params.set("limit", "400");
    try {
      const res = await fetch(`/api/jobs?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not load jobs right now.");
        setJobs([]);
        return;
      }
      setJobs(data.jobs ?? []);
      setMode(data.mode ?? "");
      setTotalAvailable(Number(data.totalAvailable ?? (data.jobs?.length ?? 0)));
      if (Array.isArray(data.sources)) setSourcesInfo(data.sources);
    } catch {
      setError("Network error while fetching jobs.");
    } finally {
      setLoading(false);
    }
  }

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

  // Only show categories that actually contain listings (zero empty tabs).
  const availableCategories = useMemo(() => {
    const counts = new Map<JobCategory, number>();
    for (const j of jobs) {
      const c = j.category ?? "other";
      counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [jobs]);

  const enriched = useMemo(() => {
    const nowMs = Date.now();
    const maxAgeMs = postedDays ? Number(postedDays) * 24 * 60 * 60 * 1000 : null;

    const withScores = jobs
      .filter((job) => (applyTab === "all" ? true : (job.applyMode ?? "external") === applyTab))
      .filter((job) => (category === "all" ? true : (job.category ?? "other") === category))
      .filter((job) => {
        if (!maxAgeMs || !job.postedAt) return true;
        return nowMs - new Date(job.postedAt).getTime() <= maxAgeMs;
      })
      .map((job) => ({
        job,
        match: resumeText.trim().length >= 30 ? computeClientMatch(resumeText, job) : null,
      }));

    withScores.sort((a, b) => {
      if (sortBy === "match" && resumeText.trim().length >= 30) {
        return (b.match?.pct ?? -1) - (a.match?.pct ?? -1);
      }
      if (sortBy === "newest") {
        const ta = a.job.postedAt ? new Date(a.job.postedAt).getTime() : 0;
        const tb = b.job.postedAt ? new Date(b.job.postedAt).getTime() : 0;
        return tb - ta;
      }
      return (b.job.qualityScore ?? 0) - (a.job.qualityScore ?? 0);
    });
    return withScores;
  }, [jobs, resumeText, sortBy, applyTab, category, postedDays]);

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
    try {
      sessionStorage.setItem(
        "cp_selected_job",
        JSON.stringify({
          title: job.title,
          companyName: job.companyName,
          url: job.sourceUrl,
          descriptionText: job.descriptionText,
        }),
      );
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-5">
      {/* Resume match strip */}
      <div className="panel flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e2e1dc] bg-[#f2f2ee] text-[#163a2e]">
            {resumeLabel ? <FileText className="h-4 w-4" /> : <UploadCloud className="h-4 w-4" />}
          </div>
          <div>
            <p className="text-[13px] font-semibold text-[#111110]">
              {resumeLabel
                ? `Matching against: ${resumeLabel}`
                : "Rank every role against your real resume"}
            </p>
            <p className="text-xs text-[#5c5c57]">
              Attach a PDF or DOCX once to see match %, matched skills, and missing requirements on each row.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
            className="inline-flex items-center gap-1.5 rounded-md bg-[#111110] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28] disabled:opacity-60"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            {uploading ? "Parsing..." : resumeLabel ? "Swap PDF / DOCX" : "Upload PDF / DOCX"}
          </button>
        </div>
      </div>

      <JobAlertsManager initialQuery={q} />

      {/* Country, Global & Language Scope Strip */}
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 font-medium">
            {([
              ["country_global", "Country + Global"],
              ["country", "Country only"],
              ["global", "Global (all)"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setScope(id);
                  savePrefs({ scope: id, country, language });
                }}
                className={`inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 transition ${
                  scope === id ? "bg-white text-[#111110] shadow-xs" : "text-[#5c5c57] hover:text-[#111110]"
                }`}
              >
                {id === "global" && <Globe className="h-3 w-3 text-[#163a2e]" />}
                {label}
              </button>
            ))}
          </div>

          {scope !== "global" && (
            <select
              aria-label="Target country"
              value={effectiveCountry}
              onChange={(e) => {
                const nextCountry = e.target.value;
                setCountry(nextCountry);
                savePrefs({ scope, country: nextCountry, language });
              }}
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs text-[#111110] outline-none focus:border-[#163a2e]"
            >
              {JOB_COUNTRY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Preferred job language"
            value={language}
            onChange={(e) => {
              const nextLang = e.target.value;
              setLanguage(nextLang);
              savePrefs({ scope, country, language: nextLang });
            }}
            className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs text-[#111110] outline-none focus:border-[#163a2e]"
          >
            {(Object.keys(JOB_LANGUAGE_LABELS) as Array<keyof typeof JOB_LANGUAGE_LABELS>).map((lang) => (
              <option key={lang} value={lang}>
                {JOB_LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#5c5c57]">
          {sourcesInfo.length > 0 &&
            sourcesInfo
              .filter((s) => s.count > 0)
              .map((s) => (
                <span key={s.source} className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-1.5 py-0.5 capitalize">
                  {s.source}: {s.count}
                </span>
              ))}
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadJobs(q, workMode, source);
        }}
        className="panel grid gap-2.5 p-3 sm:grid-cols-12"
      >
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, skill, or company (e.g. Go, Product, Finance)"
          className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e] sm:col-span-4"
        />
        <select
          value={workMode}
          onChange={(e) => setWorkMode(e.target.value)}
          className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-2 text-[13px] text-[#111110] outline-none focus:border-[#163a2e] sm:col-span-2"
        >
          <option value="">All modes</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">On-site</option>
        </select>
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-2 text-[13px] text-[#111110] outline-none focus:border-[#163a2e] sm:col-span-2"
        >
          <option value="">All sources</option>
          <option value="direct">Direct employers</option>
          <option value="remotive">Remotive</option>
          <option value="jobicy">Jobicy</option>
          <option value="himalayas">Himalayas</option>
          <option value="arbeitnow">Arbeitnow</option>
          <option value="usajobs">USAJOBS</option>
        </select>
        <select
          value={postedDays}
          onChange={(e) => setPostedDays(e.target.value)}
          className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-2 text-[13px] text-[#111110] outline-none focus:border-[#163a2e] sm:col-span-2"
        >
          <option value="">Any date</option>
          <option value="1">Last 24 hours</option>
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
          <option value="30">Last 30 days</option>
        </select>
        <button
          type="submit"
          className="rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e] sm:col-span-2"
        >
          Search
        </button>
      </form>

      {/* Auto-hiding Category Pills */}
      {availableCategories.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
              category === "all"
                ? "border-[#163a2e] bg-[#163a2e] text-white"
                : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
            }`}
          >
            All ({jobs.length})
          </button>
          {availableCategories.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                category === cat
                  ? "border-[#163a2e] bg-[#163a2e] text-white"
                  : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
              }`}
            >
              {JOB_CATEGORY_LABELS[cat]} ({count})
            </button>
          ))}
        </div>
      )}

      {/* Tabs + sort + meta */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c5c57]">
        <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
          {(["all", "direct", "external"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setApplyTab(tab)}
              className={`rounded-[4px] px-2.5 py-1 transition ${
                applyTab === tab ? "bg-white text-[#111110]" : "text-[#5c5c57] hover:text-[#111110]"
              }`}
            >
              {tab === "all" ? "All jobs" : tab === "direct" ? "Direct Apply Only" : "Partner Feeds"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded border border-[#e2e1dc] bg-white px-2 py-1 text-xs text-[#111110]"
          >
            <option value="quality">Sort: Highest quality</option>
            <option value="newest">Sort: Newest first</option>
            {resumeLabel && <option value="match">Sort: Best resume match</option>}
          </select>
          <span className="font-mono text-[11px] tabular-nums">
            {loading
              ? "Loading..."
              : totalAvailable > enriched.length
                ? `${enriched.length} matching of ${totalAvailable} loaded`
                : `${enriched.length} listings`}
            {mode === "live" && " · 4 public feeds"}
          </span>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          {error}
        </div>
      )}

      {/* Side-by-side compare panel */}
      {compareIds.length === 2 && (() => {
        const pair = compareIds.map((id) => jobs.find((j) => j.id === id)).filter((j): j is JobItem => Boolean(j));
        if (pair.length < 2) return null;
        return (
          <div className="panel space-y-3 border-[#163a2e]/40 bg-[#eef3f0]/40 p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#163a2e]">
                Side-by-side role comparison
              </p>
              <button type="button" onClick={() => setCompareIds([])} className="text-xs text-[#5c5c57] hover:text-[#111110]">
                Clear
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {pair.map((j) => (
                <div key={j.id} className="rounded-md border border-[#e2e1dc] bg-white p-3.5 text-xs">
                  <p className="font-semibold text-[#111110]">{j.title}</p>
                  <p className="text-[#5c5c57]">{j.companyName} · {j.location || "Unspecified"} · {j.workMode}</p>
                  <p className="mt-1.5 font-mono text-[#163a2e]">
                    {j.salaryMin || j.salaryMax ? `${j.salaryCurrency ?? "USD"} ${j.salaryMin?.toLocaleString() ?? "?"} – ${j.salaryMax?.toLocaleString() ?? "?"}` : "Salary undisclosed"}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[#5c5c57]">
                    Skills: {j.extractedSkills.slice(0, 8).join(", ") || "—"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Results list */}
      <div className="panel divide-y divide-[#e2e1dc] overflow-hidden">
        {loading &&
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="animate-pulse p-5">
              <div className="flex justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-4 w-64 rounded bg-[#f2f2ee]" />
                  <div className="h-3 w-44 rounded bg-[#f2f2ee]" />
                </div>
                <div className="h-5 w-20 rounded bg-[#f2f2ee]" />
              </div>
              <div className="mt-3 h-3 w-full rounded bg-[#f2f2ee]" />
              <div className="mt-2 h-3 w-3/4 rounded bg-[#f2f2ee]" />
            </div>
          ))}

        {!loading && enriched.length === 0 && !error && (
          <div className="p-10 text-center text-[13px] text-[#5c5c57]">
            No matching listings found. Try broader filters or paste a job description directly in{" "}
            <Link href="/tailor" className="font-medium text-[#163a2e] underline underline-offset-2">
              Tailor
            </Link>
            .
          </div>
        )}

        {enriched.slice(0, visibleCount).map(({ job, match }) => {
          const badgeTone =
            match && match.pct >= 70
              ? "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]"
              : match && match.pct >= 40
                ? "border-amber-300 bg-amber-50 text-amber-900"
                : "border-[#e2e1dc] bg-[#f2f2ee] text-[#5c5c57]";
          return (
            <article key={job.id} className="p-5 transition hover:bg-[#fafaf8]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/jobs/${job.id}`}
                    onClick={() => sendToTailor(job)}
                    className="text-[16px] font-semibold text-[#111110] hover:text-[#163a2e]"
                  >
                    {job.title}
                  </Link>
                  <p className="mt-0.5 text-[13px] text-[#5c5c57]">
                    {job.companyName} · {job.location || "Location unspecified"} ·{" "}
                    <span className="capitalize">{job.workMode}</span>
                    {job.category && ` · ${JOB_CATEGORY_LABELS[job.category]}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {job.freshnessBadge && job.freshnessBadge !== "Older" && (
                    <span className="rounded border border-[#e2e1dc] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5c5c57]">
                      {job.freshnessBadge}
                    </span>
                  )}
                  {job.language && job.language !== "en" && (
                    <span className="rounded border border-[#e2e1dc] bg-[#f2f2ee] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#5c5c57]">
                      {job.language}
                    </span>
                  )}
                  {match && (
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${badgeTone}`}
                    >
                      {match.pct}% match
                    </span>
                  )}
                  {job.applyMode === "direct" ? (
                    <span className="rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2 py-0.5 font-mono text-[11px] font-medium text-[#163a2e]">
                      Direct apply
                    </span>
                  ) : job.sourceAttribution ? (
                    <span className="rounded border border-[#e2e1dc] bg-[#f2f2ee] px-2 py-0.5 font-mono text-[11px] text-[#5c5c57]">
                      {job.sourceAttribution}
                    </span>
                  ) : null}
                </div>
              </div>

              {(job.salaryMin || job.salaryMax) && (
                <p className="mt-2 font-mono text-xs font-medium text-[#163a2e] tabular-nums">
                  {job.salaryCurrency ?? "USD"} {job.salaryMin?.toLocaleString() ?? "?"} –{" "}
                  {job.salaryMax?.toLocaleString() ?? "?"}
                </p>
              )}

              <p className="mt-2.5 text-[13px] leading-relaxed text-[#3a3a36]">
                {job.descriptionSnippet}…
              </p>

              {match ? (
                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {match.matched.slice(0, 6).map((s) => (
                    <span
                      key={`m-${s}`}
                      className="rounded border border-[#163a2e]/20 bg-[#eef3f0] px-2 py-0.5 text-[#163a2e]"
                    >
                      ✓ {s}
                    </span>
                  ))}
                  {match.missing.slice(0, 5).map((s) => (
                    <span
                      key={`x-${s}`}
                      className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900"
                    >
                      + {s}
                    </span>
                  ))}
                </div>
              ) : (
                job.extractedSkills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[11px]">
                    {job.extractedSkills.slice(0, 8).map((skill) => (
                      <span
                        key={skill}
                        className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-0.5 text-[#5c5c57]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link
                  href={`/jobs/${job.id}`}
                  onClick={() => sendToTailor(job)}
                  className="inline-flex items-center gap-1 rounded-md bg-[#111110] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28]"
                >
                  {job.applyMode === "direct" ? "View & apply directly" : "View full details"}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/tailor"
                  onClick={() => sendToTailor(job)}
                  className="rounded-md bg-[#163a2e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
                >
                  Tailor resume
                </Link>
                <Link
                  href="/interview"
                  onClick={() => sendToTailor(job)}
                  className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
                >
                  Prep interview
                </Link>
                <button
                  type="button"
                  onClick={() => saveToTracker(job)}
                  className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-1.5 text-xs font-medium text-[#5c5c57] hover:text-[#163a2e]"
                >
                  {savedIds.includes(job.id) ? "✓ Saved to Tracker" : "Save to Tracker"}
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(job.id)}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                    compareIds.includes(job.id)
                      ? "border-[#163a2e] bg-[#eef3f0] text-[#163a2e]"
                      : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
                  }`}
                >
                  {compareIds.includes(job.id) ? "Comparing" : "Compare"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {!loading && enriched.length > visibleCount && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + 40)}
            className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
          >
            Load 40 more ({enriched.length - visibleCount} remaining)
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(enriched.length)}
            className="rounded-md px-3 py-2 text-xs font-medium text-[#5c5c57] hover:text-[#111110]"
          >
            Show all {enriched.length}
          </button>
        </div>
      )}
    </div>
  );
}
