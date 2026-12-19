"use client";

import { useState } from "react";
import type { AtsAnalysisResult } from "@/modules/ats/analyzer";

const SAMPLE_RESUME = `Summary
Software Engineer with experience building backend APIs and web applications.

Experience
- Built REST API endpoints in Go and PostgreSQL, reducing median query time by 35% for 8000 users.
- Set up automated CI pipelines using GitHub Actions and Docker.

Skills
Go, PostgreSQL, REST API, Docker, GitHub Actions, TypeScript, SQL

Education
B.Tech in Computer Science

Contact: candidate@example.com`;

const SAMPLE_JD = `Senior Backend Engineer (Remote)
Requirements:
- Strong experience with Go, PostgreSQL, and REST API design
- Experience with Docker, CI/CD, GitHub Actions, and automated unit testing
- Familiarity with Redis caching, observability, and cloud security best practices
- Clear communication and ownership of PostgreSQL database migrations`;

export function AtsChecker() {
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AtsAnalysisResult | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/ats/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobDescription }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not analyze resume right now.");
        setResult(null);
        return;
      }
      setResult(data as AtsAnalysisResult);
    } catch {
      setError("Network error while running analysis. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function loadSample() {
    setResumeText(SAMPLE_RESUME);
    setJobDescription(SAMPLE_JD);
    setError(null);
  }

  return (
    <section id="checker" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Free ATS Match Check (No Signup)</h2>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic scoring runs on our server with zero LLM calls and stores nothing.
          </p>
        </div>
        <button
          type="button"
          onClick={loadSample}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Load sample
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-800">Your resume text</span>
            <textarea
              required
              minLength={30}
              rows={9}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste the plain text of your resume..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-800">Job description</span>
            <textarea
              required
              minLength={30}
              rows={9}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste any job posting text..."
              className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            {loading ? "Analyzing..." : "Check match score"}
          </button>
          <span className="text-xs text-slate-500">
            Zero hallucinated claims. Every point is explained.
          </span>
        </div>
      </form>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-8 space-y-6 border-t border-slate-200 pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Overall Match ({result.engineVersion})
              </p>
              <p className="mt-1 text-4xl font-bold text-slate-900">
                {result.overallScore}
                <span className="text-lg font-normal text-slate-500"> / 100</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-teal-50 px-3 py-1 font-medium text-teal-800">
                {result.matchedKeywords.length} matched
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-800">
                {result.missingKeywords.length} missing
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {result.buckets.map((bucket) => {
              const pct = Math.round((bucket.score / bucket.maxScore) * 100);
              return (
                <div key={bucket.key} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between text-sm font-medium text-slate-900">
                    <span>{bucket.label}</span>
                    <span>
                      {bucket.score}/{bucket.maxScore}
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-teal-600" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{bucket.explanation}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Matched keywords</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.matchedKeywords.length > 0 ? (
                  result.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800"
                    >
                      {kw}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">None yet.</span>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Missing keywords</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {result.missingKeywords.length > 0 ? (
                  result.missingKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800"
                    >
                      {kw}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">All detected terms matched!</span>
                )}
              </div>
            </div>
          </div>

          {result.suggestions.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Actionable suggestions</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                {result.suggestions.map((suggestion) => (
                  <li key={suggestion}>{suggestion}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
