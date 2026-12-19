"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface JobItem {
  id: string;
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

export function JobsBoard() {
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [mode, setMode] = useState<string>("");
  const [q, setQ] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [source, setSource] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    void loadJobs("", "", "");
  }, []);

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
      // ignore storage errors
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void loadJobs(q, workMode, source);
        }}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-12"
      >
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search title, skill, or company (e.g. Go, Python, React)"
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 sm:col-span-6"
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

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          {loading ? "Loading listings..." : `${jobs.length} active listings`}
          {mode === "live" && " · Live compliant feeds (configure DATABASE_URL for full FTS history)"}
        </span>
        <Link href="/tailor" className="font-medium text-teal-700 hover:underline">
          Have your own job link? Paste it in Tailor →
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4">
        {!loading && jobs.length === 0 && !error && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No matching listings found. Try broader keywords or paste a job description directly in{" "}
            <Link href="/tailor" className="font-medium text-teal-700 underline">
              Tailor
            </Link>
            .
          </div>
        )}

        {jobs.map((job) => (
          <article key={job.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{job.title}</h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  {job.companyName} · {job.location || "Location unspecified"} ·{" "}
                  <span className="capitalize">{job.workMode}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {job.sourceAttribution && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {job.sourceAttribution}
                  </span>
                )}
              </div>
            </div>

            {job.salaryMin || job.salaryMax ? (
              <p className="mt-2 text-xs font-medium text-teal-800">
                {job.salaryCurrency ?? "USD"} {job.salaryMin?.toLocaleString() ?? "?"} –{" "}
                {job.salaryMax?.toLocaleString() ?? "?"}
              </p>
            ) : null}

            <p className="mt-3 text-sm text-slate-700">{job.descriptionSnippet}…</p>

            {job.extractedSkills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {job.extractedSkills.slice(0, 8).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={job.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-slate-300 px-3.5 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Apply at source ↗
              </a>
              <Link
                href="/tailor"
                onClick={() => sendToTailor(job)}
                className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Tailor resume for this job
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
