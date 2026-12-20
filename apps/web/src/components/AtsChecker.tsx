"use client";

import { AlertTriangle, ArrowRight, Check, FileText, Printer, Trash2, UploadCloud } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { AtsAnalysisResult, AtsAuditV2Result } from "@/modules/ats/analyzer";
import { checkNumericLimit, getLocalUsage, incrementLocalUsage } from "@/modules/billing/entitlements";

interface ExtendedAnalysis extends AtsAnalysisResult {
  audit?: AtsAuditV2Result;
  sourceFilename?: string | null;
  sourceKind?: string;
  extractedTextPreview?: string;
  extractedText?: string;
}

const DEFAULT_SAMPLE_RESUME = `Alex Rivera | alex.rivera@example.com | github.com/alexrivera | Remote
Summary
Full-Stack Software Engineer with 4 years of experience building Go, TypeScript, and PostgreSQL production systems.

Experience
- Built REST API services in Go and PostgreSQL, lowering p95 latency by 38% across 12,000 daily users.
- Worked on Docker deployments and CI/CD pipelines with GitHub Actions.
- Developed accessible React and Next.js interfaces with automated unit testing and Playwright checks.

Skills
Go, TypeScript, React, Next.js, PostgreSQL, SQL, Docker, CI/CD, GitHub Actions, REST API, Kubernetes, Redis

Education
B.S. in Computer Science`;

const DEFAULT_SAMPLE_JD = `Senior Full-Stack Engineer (Remote)
Requirements:
- Strong experience in Go or Node.js, TypeScript, React, and Next.js
- Production PostgreSQL / SQL schema design and REST API engineering
- Experience with Docker, CI/CD, GitHub Actions, and automated unit testing
- Familiarity with Redis caching, observability, cloud security, and system design`;

const PREV_SCORE_KEY = "cp_ats_prev_score";

interface AtsCheckerProps {
  initialJobDescription?: string;
  heading?: string;
  subheading?: string;
  compact?: boolean;
}

export function AtsChecker({
  initialJobDescription = "",
  heading = "Resume match & ATS audit",
  subheading = "Drop a PDF, DOCX, or TXT file. Run a general ATS audit or match directly against any job description.",
  compact = false,
}: AtsCheckerProps) {
  const { entitlements, bumpUsage, openUpgradeModal } = useAuth();
  const [auditMode, setAuditMode] = useState<"targeted" | "general">(
    initialJobDescription ? "targeted" : "targeted",
  );
  const [inputMode, setInputMode] = useState<"upload" | "paste">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState(initialJobDescription);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtendedAnalysis | null>(null);
  const [prevScore, setPrevScore] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "simulator" | "evidence">("overview");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREV_SCORE_KEY);
      if (saved) setPrevScore(Number(saved));
    } catch {
      // ignore
    }
  }, []);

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
    if (auditMode === "targeted" && !jobDescription.trim()) setJobDescription(DEFAULT_SAMPLE_JD);
    setError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (inputMode === "upload" && !file) {
      setError("Select a PDF, DOCX, or TXT file — or switch to Text.");
      return;
    }
    if (inputMode === "paste" && resumeText.trim().length < 30) {
      setError("Paste at least 30 characters of your resume text.");
      return;
    }
    const jdPayload = auditMode === "targeted" ? jobDescription.trim() : "";
    if (auditMode === "targeted" && jdPayload.length < 30) {
      setError("Paste at least 30 characters of the job description, or switch to General audit.");
      return;
    }

    const atsQuota = checkNumericLimit(entitlements.atsChecksPerMonth, getLocalUsage("ats_checks"));
    if (!atsQuota.allowed) {
      openUpgradeModal(
        `You used all ${atsQuota.limit} free ATS checks this month. Upgrade for unlimited checks and full audits.`,
      );
      return;
    }

    setLoading(true);
    try {
      let response: Response;
      if (inputMode === "upload" && file) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("jobDescription", jdPayload);
        response = await fetch("/api/ats/analyze", { method: "POST", body: fd });
      } else {
        response = await fetch("/api/ats/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeText, jobDescription: jdPayload }),
        });
      }
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error?.message ?? "Could not analyze resume.");
        setResult(null);
        return;
      }
      const typed = data as ExtendedAnalysis;
      if (result?.overallScore !== undefined) {
        setPrevScore(result.overallScore);
      }
      setResult(typed);
      setActiveTab("overview");
      incrementLocalUsage("ats_checks");
      bumpUsage();
      try {
        localStorage.setItem(PREV_SCORE_KEY, String(typed.overallScore));
        if (typed.extractedText) localStorage.setItem("cp_resume_draft", typed.extractedText);
        if (jdPayload) {
          sessionStorage.setItem(
            "cp_selected_job",
            JSON.stringify({ title: "Target Role", companyName: "", descriptionText: jdPayload }),
          );
        }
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

  const audit = result?.audit;
  const delta = result && prevScore !== null && prevScore !== result.overallScore
    ? result.overallScore - prevScore
    : null;

  return (
    <div id="checker" className="panel scroll-mt-20">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e1dc] px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[#111110]">{heading}</h2>
          {!compact && <p className="mt-0.5 text-xs text-[#5c5c57]">{subheading}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-[11px] font-medium">
            <button
              type="button"
              onClick={() => setAuditMode("targeted")}
              className={`rounded-[4px] px-2.5 py-1 ${
                auditMode === "targeted" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
              }`}
            >
              Match to JD
            </button>
            <button
              type="button"
              onClick={() => setAuditMode("general")}
              className={`rounded-[4px] px-2.5 py-1 ${
                auditMode === "general" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
              }`}
            >
              General Audit
            </button>
          </div>
          <button
            type="button"
            onClick={loadSample}
            className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1 text-xs font-medium text-[#111110] transition hover:bg-[#f2f2ee]"
          >
            Load sample
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5 print:hidden">
        <div className={`grid gap-4 ${auditMode === "targeted" ? "md:grid-cols-2" : ""}`}>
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

          {auditMode === "targeted" && (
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
                rows={7}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste role requirements and responsibilities..."
                className="min-h-[188px] w-full flex-1 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-[13px] text-[#111110] outline-none focus:border-[#163a2e] focus:bg-white"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e1dc] pt-4">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2 text-[13px] font-medium text-white transition hover:bg-[#1e4d3e] disabled:opacity-60"
          >
            {loading ? "Auditing..." : auditMode === "general" ? "Run general ATS audit" : "Run match audit"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[11px] text-[#5c5c57]">
            5-pillar rubric · Parse simulator · Claim vs. Proof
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
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono text-4xl font-semibold tracking-tight text-[#111110] tabular-nums">
                {result.overallScore}
              </span>
              <span className="font-mono text-xs text-[#5c5c57]">
                / 100 · {audit?.mode ?? "targeted"} · {result.engineVersion}
              </span>
              {delta !== null && (
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                    delta > 0
                      ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]"
                      : "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                  }`}
                >
                  {delta > 0 ? `+${delta}` : delta} pts vs last scan
                </span>
              )}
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
                  ? "Strong readiness"
                  : result.overallScore >= 50
                    ? "Needs refinement"
                    : "Significant gaps"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Printer className="h-3.5 w-3.5" />
                Print report
              </button>
              <Link
                href="/tailor"
                className="rounded-md bg-[#111110] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28]"
              >
                Tailor bullets →
              </Link>
              <Link
                href="/resume"
                className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Edit in Studio
              </Link>
              <Link
                href="/coach"
                className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Open Coach
              </Link>
            </div>
          </div>

          {result.sourceFilename && (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs text-[#5c5c57]">
              <Check className="h-3.5 w-3.5 text-[#166534]" />
              Parsed <strong className="text-[#111110]">{result.sourceFilename}</strong>
              {audit && (
                <span className="font-mono text-[11px] text-[#8c8c85] tabular-nums">
                  · {audit.wordCount} words · {audit.metricCount} metrics
                </span>
              )}
            </div>
          )}

          {/* Result tabs */}
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium print:hidden">
            {([
              ["overview", "5-Pillar Audit"],
              ["evidence", "Claim vs. Proof"],
              ["simulator", "What ATS Sees"],
            ] as const).map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-[4px] px-3 py-1 ${
                  activeTab === tab ? "bg-white text-[#111110]" : "text-[#5c5c57]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {activeTab === "overview" && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-md border border-[#e2e1dc] bg-white">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                    <tr>
                      <th className="px-3.5 py-2">Pillar</th>
                      <th className="px-3.5 py-2">Score</th>
                      <th className="hidden px-3.5 py-2 sm:table-cell">Evidence</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e1dc]">
                    {(audit?.pillars ?? []).map((p) => (
                      <tr key={p.key}>
                        <td className="px-3.5 py-2.5 font-medium text-[#111110]">{p.label}</td>
                        <td className="px-3.5 py-2.5 font-mono tabular-nums text-[#111110]">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                              p.status === "strong"
                                ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]"
                                : p.status === "moderate"
                                  ? "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                                  : "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
                            }`}
                          >
                            {p.score}/{p.max}
                          </span>
                        </td>
                        <td className="hidden px-3.5 py-2.5 text-[#5c5c57] sm:table-cell">{p.detail}</td>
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
                    {result.missingKeywords.join(" · ") || (audit?.mode === "general" ? "Switch to Match to JD to compare role gaps." : "All detected terms matched.")}
                  </p>
                </div>
              </div>

              {result.suggestions.length > 0 && (
                <div className="rounded-md border border-[#e2e1dc] bg-white p-4">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                    Priority fixes
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#2a2a28]">
                    {result.suggestions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {activeTab === "evidence" && audit && (
            <div className="space-y-4">
              <div className="rounded-md border border-[#e2e1dc] bg-white p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#92400e]">
                  Claimed in Skills — not proven in Experience/Projects ({audit.claimedNotProven.length})
                </p>
                {audit.claimedNotProven.length === 0 ? (
                  <p className="mt-2 text-xs text-[#166534]">
                    Every detected skill in your Skills section is supported by Experience or Projects.
                  </p>
                ) : (
                  <>
                    <p className="mt-1.5 text-xs text-[#5c5c57]">
                      Hiring teams flag skills listed with zero project proof. Add a real bullet or remove unverified buzzwords:
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[11px]">
                      {audit.claimedNotProven.map((sk) => (
                        <span key={sk} className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-amber-900">
                          {sk}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="rounded-md border border-[#e2e1dc] bg-white p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Passive / weak-opening bullets ({audit.weakBullets.length})
                </p>
                {audit.weakBullets.length === 0 ? (
                  <p className="mt-2 text-xs text-[#166534]">No passive bullet openings detected.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs text-[#2a2a28]">
                    {audit.weakBullets.map((b) => (
                      <li key={b} className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2">
                        &ldquo;{b}&rdquo;
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === "simulator" && audit && (
            <div className="space-y-3">
              {audit.parseIssues.length > 0 && (
                <div className="space-y-1.5">
                  {audit.parseIssues.map((pi) => (
                    <div
                      key={pi.code}
                      className={`rounded-md border px-3 py-2 text-xs ${
                        pi.severity === "high"
                          ? "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
                          : "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                      }`}
                    >
                      <strong className="uppercase">{pi.severity}:</strong> {pi.message}
                    </div>
                  ))}
                </div>
              )}
              <div className="rounded-md border border-[#e2e1dc] bg-white p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Raw reading-order text extracted for ATS parsers
                </p>
                <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded border border-[#e2e1dc] bg-[#fafaf8] p-3 font-mono text-[11px] leading-relaxed text-[#2a2a28]">
                  {audit.rawReadingPreview}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
