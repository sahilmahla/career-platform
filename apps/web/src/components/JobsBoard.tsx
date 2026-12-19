"use client";

import { ArrowUpRight, FileText, Sparkles, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

interface JobItem {
  id: string;
  applyMode?: "direct" | "external";
  source: string;
  sourceUrl: string;
  sourceAttribution: string | null;
  companyName: string;
  title: string;
  location: string | null;
  workMode: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  extractedSkills: string[];
  descriptionSnippet: string;
  descriptionText: string;
  postedAt: string | null;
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

export function JobsBoard() {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [mode, setMode] = useState<string>("");
  const [q, setQ] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [source, setSource] = useState("");
  const [applyTab, setApplyTab] = useState<"all" | "direct" | "external">("all");
  const [resumeText, setResumeText] = useState("");
  const [resumeLabel, setResumeLabel] = useState<string | null>(null);
  const [sortByMatch, setSortByMatch] = useState(true);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cp_resume_draft");
      if (saved && saved.trim().length >= 30) {
        setResumeText(saved);
        setResumeLabel("Loaded from your saved resume");
      }
    } catch {
      // ignore
    }
    void loadJobs("", "", "");
  }, []);

  async function loadJobs(queryText: string, wm: string, src: string) {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (queryText.trim()) params.set("q", queryText.trim());
    if (wm) params.set("workMode", wm);
    if (src) params.set("source", src);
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

  const enriched = useMemo(() => {
    const withScores = jobs
      .filter((job) => (applyTab === "all" ? true : (job.applyMode ?? "external") === applyTab))
      .map((job) => ({
        job,
        match: resumeText.trim().length >= 30 ? computeClientMatch(resumeText, job) : null,
      }));
    if (sortByMatch && resumeText.trim().length >= 30) {
      withScores.sort((a, b) => (b.match?.pct ?? -1) - (a.match?.pct ?? -1));
    }
    return withScores;
  }, [jobs, resumeText, sortByMatch, applyTab]);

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
    <div className="space-y-6">
      {/* Resume Match Banner */}
      <div className="card-elevated flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            {resumeLabel ? <FileText className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {resumeLabel
                ? `Matching jobs against: ${resumeLabel}`
                : "Rank every job by your real resume match"}
            </p>
            <p className="text-xs text-slate-600">
              Upload your PDF or DOCX once to see % compatibility, matched skills, and missing
              keywords on every listing.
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
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            {uploading ? "Parsing..." : resumeLabel ? "Swap PDF / DOCX" : "Upload PDF / DOCX"}
          </button>
          {resumeLabel && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={sortByMatch}
                onChange={(e) => setSortByMatch(e.target.checked)}
                className="accent-teal-700"
              />
              Best match first
            </label>
          )}
        </div>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadJobs(q, workMode, source);
        }}
        className="card-elevated grid gap-3 rounded-2xl p-4 sm:grid-cols-12"
      >
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, skill, or company (e.g. Go, Python, React)"
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 sm:col-span-6"
        />
        <select
          value={workMode}
          onChange={(e) => setWorkMode(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 sm:col-span-2"
        >
          <option value="">All modes</option>
          <option value="remote">Remote</option>
          <option value="hybrid">Hybrid</option>
          <option value="onsite">On-site</option>
        </select>
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 sm:col-span-2"
        >
          <option value="">All sources</option>
          <option value="remotive">Remotive</option>
          <option value="arbeitnow">Arbeitnow</option>
          <option value="usajobs">USAJOBS</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 sm:col-span-2"
        >
          Search
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c5c57]">
        <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
          {(["all", "direct", "external"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setApplyTab(tab)}
              className={`rounded-[4px] px-2.5 py-1 transition ${
                applyTab === tab ? "bg-white text-[#111110]" : "text-[#5c5c57]"
              }`}
            >
              {tab === "all" ? "All jobs" : tab === "direct" ? "Direct Apply Only" : "Partner Feeds"}
            </button>
          ))}
        </div>
        <span>
          {loading ? "Loading..." : `${enriched.length} listings`}
          {mode === "live" && " · Partner feeds"}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      <div className="grid gap-4">
        {loading &&
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="card-elevated animate-pulse rounded-3xl p-6">
              <div className="flex justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-5 w-64 rounded bg-slate-200" />
                  <div className="h-3.5 w-44 rounded bg-slate-100" />
                </div>
                <div className="h-6 w-24 rounded-full bg-slate-100" />
              </div>
              <div className="mt-4 h-3.5 w-full rounded bg-slate-100" />
              <div className="mt-2 h-3.5 w-3/4 rounded bg-slate-100" />
              <div className="mt-4 flex gap-2">
                <div className="h-6 w-16 rounded-md bg-slate-100" />
                <div className="h-6 w-20 rounded-md bg-slate-100" />
                <div className="h-6 w-16 rounded-md bg-slate-100" />
              </div>
            </div>
          ))}

        {!loading && enriched.length === 0 && !error && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600">
            No matching listings found. Try broader keywords or paste a job description directly in{" "}
            <Link href="/tailor" className="font-semibold text-teal-700 underline">
              Tailor
            </Link>
            .
          </div>
        )}

        {enriched.map(({ job, match }) => {
          const badgeTone =
            match && match.pct >= 70
              ? "bg-teal-50 text-teal-800 ring-teal-200"
              : match && match.pct >= 40
                ? "bg-amber-50 text-amber-800 ring-amber-200"
                : "bg-slate-100 text-slate-700 ring-slate-200";
          return (
            <article key={job.id} className="card-elevated rounded-3xl p-6 transition hover:border-teal-300">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{job.title}</h2>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {job.companyName} · {job.location || "Location unspecified"} ·{" "}
                    <span className="capitalize">{job.workMode}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {match && (
                    <span className={`rounded-full px-3 py-1 font-mono text-xs font-bold ring-1 ${badgeTone}`}>
                      {match.pct}% match
                    </span>
                  )}
                  {job.sourceAttribution && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {job.sourceAttribution}
                    </span>
                  )}
                </div>
              </div>

              {job.salaryMin || job.salaryMax ? (
                <p className="mt-2 font-mono text-xs font-semibold text-teal-800">
                  {job.salaryCurrency ?? "USD"} {job.salaryMin?.toLocaleString() ?? "?"} –{" "}
                  {job.salaryMax?.toLocaleString() ?? "?"}
                </p>
              ) : null}

              <p className="mt-3 text-sm leading-relaxed text-slate-700">{job.descriptionSnippet}…</p>

              {match ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {match.matched.slice(0, 6).map((s) => (
                    <span key={`m-${s}`} className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-teal-200/70">
                      ✓ {s}
                    </span>
                  ))}
                  {match.missing.slice(0, 5).map((s) => (
                    <span key={`x-${s}`} className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 ring-1 ring-amber-200/70">
                      + {s}
                    </span>
                  ))}
                </div>
              ) : (
                job.extractedSkills.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {job.extractedSkills.slice(0, 8).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <Link
                  href={`/jobs/${job.id}`}
                  onClick={() => sendToTailor(job)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  {job.applyMode === "direct" ? "View & Apply Directly" : "View Full Details"}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/tailor"
                  onClick={() => sendToTailor(job)}
                  className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Tailor resume
                </Link>
                <Link
                  href="/interview"
                  onClick={() => sendToTailor(job)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Prep interview
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
