"use client";

import { AlertTriangle, ArrowRight, Check, FileText, Trash2, UploadCloud } from "lucide-react";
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
- Developed accessible React and Next.js interfaces with automated unit testing and Playwright checks.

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
  compact?: boolean;
}

export function AtsChecker({
  initialJobDescription = "",
  heading = "Resume match check",
  subheading = "Drop a PDF, DOCX, or TXT file beside any job description. No account required; anonymous scans are not stored.",
  compact = false,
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
      setError("Choose a .pdf, .docx, or .txt resume file.");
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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (inputMode === "upload" && !file) {
      setError("Select a PDF, DOCX, or TXT file — or switch to Paste text.");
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
        const fd = new FormData();
        fd.append("file", file);
        fd.append("jobDescription", jobDescription);
        response = await fetch("/api/ats/analyze", { method: "POST", body: fd });
      } else {
        response = await fetch("/api/ats/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeText, jobDescription }),
        });
      }
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not analyze resume.");
        setResult(null);
        return;
      }
      const typed = data as ExtendedAnalysis;
      setResult(typed);
      try {
        if (typed.extractedText) localStorage.setItem("cp_resume_draft", typed.extractedText);
        sessionStorage.setItem(
          "cp_selected_job",
          JSON.stringify({ title: "Target Role", companyName: "", descriptionText: jobDescription }),
        );
        if (typed.missingKeywords.length > 0) {
          sessionStorage.setItem("cp_gap_skills", JSON.stringify(typed.missingKeywords.slice(0, 10)));
        }
      } catch {
        // ignore storage errors
      }
    } catch {
      setError("Network error while analyzing. Please retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div id="checker" className="panel scroll-mt-20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e1dc] px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#111110]">{heading}</h2>
          {!compact && <p className="mt-0.5 text-xs text-[#5c5c57]">{subheading}</p>}
        </div>
        <button
          type="button"
          onClick={loadSample}
          className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1 text-xs font-medium text-[#111110] transition hover:bg-[#f2f2ee]"
        >
          Load sample
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div className="grid gap-4 md:grid-cols-2">
          {/* Resume Column */}
          <div className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
                01 · Resume
              </span>
              <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setInputMode("upload")}
                  className={`rounded-[4px] px-2 py-0.5 ${
                    inputMode === "upload" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
                  }`}
                >
                  PDF / DOCX
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("paste")}
                  className={`rounded-[4px] px-2 py-0.5 ${
                    inputMode === "paste" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
                  }`}
                >
                  Text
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
                className={`flex min-h-[188px] flex-1 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-4 py-6 text-center transition ${
                  dragActive
                    ? "border-[#163a2e] bg-[#eef3f0]"
                    : file
                      ? "border-[#163a2e]/60 bg-[#eef3f0]/50"
                      : "border-[#cfcec6] bg-[#fafaf8] hover:border-[#163a2e]"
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
                    <FileText className="h-5 w-5 text-[#163a2e]" />
                    <p className="mt-2 max-w-full truncate text-xs font-semibold text-[#111110]">
                      {file.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-[#5c5c57] tabular-nums">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFile(null);
                      }}
                      className="mt-3 inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5c5c57] hover:text-[#991b1b]"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </>
                ) : (
                  <>
                    <UploadCloud className="h-5 w-5 text-[#5c5c57]" />
                    <p className="mt-2 text-xs font-medium text-[#111110]">
                      Drop PDF, DOCX, or TXT here
                    </p>
                    <p className="mt-1 text-[11px] text-[#5c5c57]">or click to browse · max 5 MB</p>
                  </>
                )}
              </div>
            ) : (
              <textarea
                rows={7}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste resume text..."
                className="min-h-[188px] w-full flex-1 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-[13px] text-[#111110] outline-none focus:border-[#163a2e] focus:bg-white"
              />
            )}
          </div>

          {/* Job Description Column */}
          <div className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
                02 · Job Description
              </span>
              <span className="font-mono text-[11px] text-[#5c5c57] tabular-nums">
                {jobDescription.trim().length} ch
              </span>
            </div>
            <textarea
              required
              minLength={30}
              rows={7}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste role requirements and responsibilities..."
              className="min-h-[188px] w-full flex-1 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-[13px] text-[#111110] outline-none focus:border-[#163a2e] focus:bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e1dc] pt-4">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2 text-[13px] font-medium text-white transition hover:bg-[#1e4d3e] disabled:opacity-60"
          >
            {loading ? "Analyzing..." : "Run match audit"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[11px] text-[#5c5c57]">
            Deterministic rules · Zero fabricated numbers
          </span>
        </div>
      </form>

      {error && (
        <div className="mx-5 mb-5 flex items-center gap-2 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs text-[#991b1b]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-5 border-t border-[#e2e1dc] bg-[#fafaf8] p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-4xl font-semibold tracking-tight text-[#111110] tabular-nums">
                {result.overallScore}
              </span>
              <span className="font-mono text-xs text-[#5c5c57]">/ 100 · {result.engineVersion}</span>
              <span
                className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                  result.overallScore >= 75
                    ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]"
                    : result.overallScore >= 50
                      ? "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                      : "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
                }`}
              >
                {result.overallScore >= 75
                  ? "Strong fit"
                  : result.overallScore >= 50
                    ? "Needs tailoring"
                    : "Significant gaps"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/tailor"
                className="rounded-md bg-[#111110] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28]"
              >
                Tailor bullets →
              </Link>
              <Link
                href="/interview"
                className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Interview Q&amp;A
              </Link>
              <Link
                href="/roadmap"
                className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Skill roadmap
              </Link>
            </div>
          </div>

          {result.sourceFilename && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-xs text-[#5c5c57]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#166534]" />
                Parsed <strong className="text-[#111110]">{result.sourceFilename}</strong>
              </span>
              <button
                type="button"
                onClick={() => setShowExtracted((v) => !v)}
                className="font-medium text-[#163a2e] hover:underline"
              >
                {showExtracted ? "Hide text" : "Inspect parsed text"}
              </button>
              {showExtracted && result.extractedTextPreview && (
                <pre className="mt-2 max-h-36 w-full overflow-auto whitespace-pre-wrap rounded border border-[#e2e1dc] bg-[#fafaf8] p-2.5 font-mono text-[11px] text-[#5c5c57]">
                  {result.extractedTextPreview}…
                </pre>
              )}
            </div>
          )}

          {/* Hairline breakdown table */}
          <div className="overflow-hidden rounded-md border border-[#e2e1dc] bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                <tr>
                  <th className="px-3.5 py-2">Criterion</th>
                  <th className="px-3.5 py-2">Score</th>
                  <th className="hidden px-3.5 py-2 sm:table-cell">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e1dc]">
                {result.buckets.map((b) => (
                  <tr key={b.key}>
                    <td className="px-3.5 py-2.5 font-medium text-[#111110]">{b.label}</td>
                    <td className="px-3.5 py-2.5 font-mono tabular-nums text-[#111110]">
                      {b.score}/{b.maxScore}
                    </td>
                    <td className="hidden px-3.5 py-2.5 text-[#5c5c57] sm:table-cell">
                      {b.explanation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-md border border-[#e2e1dc] bg-white p-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#166534]">
                Matched ({result.matchedKeywords.length})
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#111110]">
                {result.matchedKeywords.join(" · ") || "None detected."}
              </p>
            </div>
            <div className="rounded-md border border-[#e2e1dc] bg-white p-3.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#92400e]">
                Missing ({result.missingKeywords.length})
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#111110]">
                {result.missingKeywords.join(" · ") || "All detected terms matched."}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
