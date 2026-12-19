"use client";

import { useEffect, useState } from "react";
import type { TailorResult } from "@/modules/resumes/diff";

export function TailorWorkspace() {
  const [resumeText, setResumeText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailorResult | null>(null);

  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem("cp_resume_draft");
      if (savedDraft) setResumeText(savedDraft);

      const savedJob = sessionStorage.getItem("cp_selected_job");
      if (savedJob) {
        const parsed = JSON.parse(savedJob) as {
          title?: string;
          companyName?: string;
          descriptionText?: string;
        };
        if (parsed.title) {
          setJobTitle(`${parsed.title}${parsed.companyName ? ` @ ${parsed.companyName}` : ""}`);
        }
        if (parsed.descriptionText) setJobDescription(parsed.descriptionText);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  async function handleTailor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobDescription }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not generate tailoring diff.");
        setResult(null);
        return;
      }
      setResult(data as TailorResult);
    } catch {
      setError("Network error while tailoring resume.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleTailor}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-700">
            Target role (optional label)
          </span>
          <input
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Senior Backend Engineer @ Acme"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-800">
              Your resume (with bullets starting with -)
            </span>
            <textarea
              required
              minLength={30}
              rows={10}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder={"Experience\n- Worked on Go REST APIs with PostgreSQL..."}
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-800">Job description</span>
            <textarea
              required
              minLength={30}
              rows={10}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job description..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {loading ? "Building honest diff..." : "Generate evidence-locked diff"}
        </button>
      </form>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-teal-200 bg-teal-50 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-teal-900">
                Current Match Score: {result.analysis.overallScore}/100 ({result.engineVersion})
              </p>
              <span className="text-xs text-teal-800">
                {result.diffs.length} evidence-linked bullets analyzed
              </span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-teal-900">
              {result.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>

          {result.honestGaps.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <h2 className="text-sm font-semibold text-amber-950">
                Honest Gap Checklist (only add skills you truly have)
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.honestGaps.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-amber-900 ring-1 ring-amber-200"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Bullet-by-bullet diff</h2>
            {result.diffs.map((item) => (
              <div
                key={item.sourceFactId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-slate-700">
                    {item.sourceFactId} · {item.section}
                  </span>
                  {item.needsMetric && (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                      Needs real metric
                    </span>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    <div className="mb-1 text-xs font-semibold uppercase text-slate-500">
                      Original
                    </div>
                    {item.original}
                  </div>
                  <div className="rounded-xl bg-teal-50/70 p-3 text-sm text-slate-900">
                    <div className="mb-1 text-xs font-semibold uppercase text-teal-800">
                      Proposed
                    </div>
                    {item.proposed}
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-600">{item.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
