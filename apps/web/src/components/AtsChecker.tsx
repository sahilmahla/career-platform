"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  GraduationCap,
  MessageSquare,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import type { AtsAnalysisResult } from "@/modules/ats/analyzer";

interface ExtendedAnalysis extends AtsAnalysisResult {
  sourceFilename?: string | null;
  sourceKind?: string;
  extractedTextPreview?: string;
  extractedText?: string;
}

const DEFAULT_SAMPLE_RESUME = `Alex Rivera | alex.rivera@example.com | Remote
Summary
Full-Stack Software Engineer specializing in Go, TypeScript, and PostgreSQL production systems.

Experience
- Built REST API services in Go and PostgreSQL, lowering p95 latency by 38% across 12,000 daily users.
- Automated Docker deployments and CI/CD pipelines with GitHub Actions, eliminating manual release steps.
- Developed accessible React and Next.js interfaces with automated unit testing and Playwright smoke checks.

Skills
Go, TypeScript, React, Next.js, PostgreSQL, SQL, Docker, CI/CD, GitHub Actions, REST API, Unit Testing

Education
B.S. in Computer Science`;

const DEFAULT_SAMPLE_JD = `Senior Full-Stack Engineer (Remote)
Requirements:
- Strong experience in Go or Node.js, TypeScript, React, and Next.js
- Production PostgreSQL / SQL schema design and REST API engineering
- Experience with Docker, CI/CD, GitHub Actions, and automated unit testing
- Familiarity with Redis caching, observability, cloud security, and system design`;

interface AtsCheckerProps {
  initialJobDescription?: string;
  heading?: string;
  subheading?: string;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(Math.max(score, 0), 100) / 100) * circumference;
  const tone =
    score >= 75
      ? { stroke: "#0d9488", text: "text-teal-700", label: "Strong fit" }
      : score >= 50
        ? { stroke: "#d97706", text: "text-amber-700", label: "Needs tailoring" }
        : { stroke: "#e11d48", text: "text-rose-700", label: "Major gaps" };

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-32 w-32 shrink-0">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={tone.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-bold tracking-tight text-slate-900">
            {score}
          </span>
          <span className="text-[11px] font-medium text-slate-500">out of 100</span>
        </div>
      </div>
      <div>
        <span className={`text-sm font-semibold ${tone.text}`}>{tone.label}</span>
        <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-600">
          Rule-based score calculated transparently from keyword alignment, standard headings,
          evidence, and formatting safety.
        </p>
      </div>
    </div>
  );
}

export function AtsChecker({
  initialJobDescription = "",
  heading = "Upload your resume & check fit in seconds",
  subheading = "Drop a PDF, DOCX, or TXT file — or paste text. No signup required and nothing is stored.",
}: AtsCheckerProps) {
  const [inputMode, setInputMode] = useState<"upload" | "paste">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState(initialJobDescription);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtendedAnalysis | null>(null);
  const [showExtracted, setShowExtracted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function pickFile(candidate: File | null | undefined) {
    if (!candidate) return;
    const lower = candidate.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".docx") && !lower.endsWith(".txt") && !lower.endsWith(".md")) {
      setError("Please choose a .pdf, .docx, or .txt resume file.");
      return;
    }
    if (candidate.size > 5 * 1024 * 1024) {
      setError("File must be 5 MB or smaller.");
      return;
    }
    setError(null);
    setFile(candidate);
  }

  function loadSample() {
    setInputMode("paste");
    setFile(null);
    setResumeText(DEFAULT_SAMPLE_RESUME);
    if (!jobDescription.trim()) setJobDescription(DEFAULT_SAMPLE_JD);
    setError(null);
  }

  function persistForWorkflow(res: ExtendedAnalysis) {
    try {
      if (res.extractedText) {
        localStorage.setItem("cp_resume_draft", res.extractedText);
      }
      sessionStorage.setItem(
        "cp_selected_job",
        JSON.stringify({
          title: "Target Role",
          companyName: "",
          descriptionText: jobDescription,
        }),
      );
      if (res.missingKeywords.length > 0) {
        sessionStorage.setItem("cp_gap_skills", JSON.stringify(res.missingKeywords.slice(0, 10)));
      }
    } catch {
      // ignore storage quota errors
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (inputMode === "upload" && !file) {
      setError("Drop or browse for a PDF, DOCX, or TXT resume file — or switch to Paste text.");
      return;
    }
    if (inputMode === "paste" && resumeText.trim().length < 30) {
      setError("Paste at least 30 characters of your resume text.");
      return;
    }
    if (jobDescription.trim().length < 30) {
      setError("Paste at least 30 characters of the job description.");
      return;
    }

    setLoading(true);
    try {
      let response: Response;
      if (inputMode === "upload" && file) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("jobDescription", jobDescription);
        response = await fetch("/api/ats/analyze", { method: "POST", body: formData });
      } else {
        response = await fetch("/api/ats/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeText, jobDescription }),
        });
      }

      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not analyze resume right now.");
        setResult(null);
        return;
      }

      const typed = data as ExtendedAnalysis;
      setResult(typed);
      persistForWorkflow(typed);
    } catch {
      setError("Network error while running analysis. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div id="checker" className="card-elevated scroll-mt-24 rounded-3xl p-6 sm:p-8 lg:p-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Instant PDF &amp; DOCX ATS Analyzer
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {heading}
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{subheading}</p>
        </div>
        <button
          type="button"
          onClick={loadSample}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Try with sample data
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Resume input column */}
          <div className="flex flex-col">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">1. Your Resume</span>
              <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setInputMode("upload")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    inputMode === "upload" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                  }`}
                >
                  Upload PDF / DOCX
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("paste")}
                  className={`rounded-md px-2.5 py-1 transition ${
                    inputMode === "paste" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                  }`}
                >
                  Paste text
                </button>
              </div>
            </div>

            {inputMode === "upload" ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  pickFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex min-h-[238px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
                  dragActive
                    ? "border-teal-600 bg-teal-50/70"
                    : file
                      ? "border-teal-500/70 bg-teal-50/30"
                      : "border-slate-300 bg-slate-50/60 hover:border-teal-500 hover:bg-teal-50/20"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  onChange={(e) => pickFile(e.target.files?.[0])}
                  className="sr-only"
                />

                {file ? (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-800">
                      <FileText className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-900">{file.name}</p>
                    <p className="mt-1 font-mono text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB · Ready to parse
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove file
                    </button>
                  </>
                ) : (
                  <>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-teal-700 shadow-xs ring-1 ring-slate-200">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-slate-900">
                      Drag &amp; drop your resume here, or click to browse
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Supports <strong>.PDF</strong>, <strong>.DOCX</strong>, and{" "}
                      <strong>.TXT</strong> up to 5 MB
                    </p>
                    <span className="mt-4 inline-flex items-center rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">
                      Select resume file
                    </span>
                  </>
                )}
              </div>
            ) : (
              <textarea
                rows={9}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste the plain text of your resume..."
                className="min-h-[238px] w-full flex-1 rounded-2xl border border-slate-300 bg-slate-50/40 p-3.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10"
              />
            )}
          </div>

          {/* Job description column */}
          <div className="flex flex-col">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">2. Target Job Description</span>
              <span className="font-mono text-xs text-slate-500">
                {jobDescription.trim().length} chars
              </span>
            </div>
            <textarea
              required
              minLength={30}
              rows={9}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the full job posting (requirements, skills, responsibilities)..."
              className="min-h-[238px] w-full flex-1 rounded-2xl border border-slate-300 bg-slate-50/40 p-3.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? "Parsing & scoring..." : "Analyze match score"}
              <ArrowRight className="h-4 w-4" />
            </button>
            <span className="text-xs text-slate-500">
              Free · Zero signup · Magic-byte validated
            </span>
          </div>
          <span className="text-xs text-slate-500">
            Zero invented metrics — every point shows exact evidence.
          </span>
        </div>
      </form>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-8 space-y-6 border-t border-slate-200 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <ScoreRing score={result.overallScore} />

            <div className="flex flex-wrap gap-2">
              <Link
                href="/tailor"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Tailor bullets honestly
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/interview"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <MessageSquare className="h-4 w-4 text-teal-700" />
                Prep interview
              </Link>
              <Link
                href="/roadmap"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <GraduationCap className="h-4 w-4 text-teal-700" />
                Close skill gaps
              </Link>
            </div>
          </div>

          {result.sourceFilename && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-teal-700" />
                  Extracted cleanly from <strong>{result.sourceFilename}</strong> (
                  {result.sourceKind?.toUpperCase()})
                </span>
                <button
                  type="button"
                  onClick={() => setShowExtracted((v) => !v)}
                  className="font-semibold text-teal-700 hover:underline"
                >
                  {showExtracted ? "Hide preview" : "Inspect parsed text"}
                </button>
              </div>
              {showExtracted && result.extractedTextPreview && (
                <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-3 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
                  {result.extractedTextPreview}…
                </pre>
              )}
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            {result.buckets.map((bucket) => {
              const pct = Math.round((bucket.score / bucket.maxScore) * 100);
              const barColor =
                pct >= 75 ? "bg-teal-600" : pct >= 50 ? "bg-amber-500" : "bg-rose-500";
              return (
                <div key={bucket.key} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                    <span>{bucket.label}</span>
                    <span className="font-mono text-xs text-slate-700">
                      {bucket.score}/{bucket.maxScore}
                    </span>
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{bucket.explanation}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-900">
                Matched keywords ({result.matchedKeywords.length})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {result.matchedKeywords.length > 0 ? (
                  result.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-teal-800 ring-1 ring-teal-200"
                    >
                      {kw}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">None detected yet.</span>
                )}
              </div>
            </div>
            <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Missing keywords ({result.missingKeywords.length})
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {result.missingKeywords.length > 0 ? (
                  result.missingKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-amber-900 ring-1 ring-amber-200"
                    >
                      {kw}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Every detected term matched!</span>
                )}
              </div>
            </div>
          </div>

          {result.suggestions.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">Priority fixes</h3>
              <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                {result.suggestions.map((suggestion) => (
                  <li key={suggestion} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
