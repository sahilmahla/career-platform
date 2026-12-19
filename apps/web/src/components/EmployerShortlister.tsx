"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useRef, useState } from "react";
import type { ApplicantStage, RankedCandidate, ShortlistVerdict } from "@/modules/shortlist/engine";

const VERDICT_META: Record<ShortlistVerdict, { label: string; badge: string }> = {
  strong_shortlist: {
    label: "Strong Shortlist",
    badge: "bg-teal-50 text-teal-800 ring-teal-200",
  },
  review: {
    label: "Worth Review",
    badge: "bg-amber-50 text-amber-900 ring-amber-200",
  },
  hold: {
    label: "Hold",
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
  },
};

const DEMO_ROLE = "Senior Backend Engineer";
const DEMO_MUST_HAVES = "Go, PostgreSQL";
const DEMO_JD = `Senior Backend Engineer (Remote)
We are hiring a backend engineer to design reliable APIs and PostgreSQL data layers.
Requirements:
- Production experience with Go and PostgreSQL (migrations, query tuning, indexing)
- Strong REST API design, authentication, and automated unit/integration testing
- Hands-on Docker and CI/CD pipelines (GitHub Actions)
- Nice to have: Redis caching, cloud security, and system design`;

const DEMO_CANDIDATES = [
  {
    fullName: "Priya Nair",
    resumeText: `Priya Nair | priya.nair@example.com | +91-98765-43210
Summary: Backend Engineer with 5 years experience shipping Go and PostgreSQL production APIs.
Experience
- Built Go REST API services and PostgreSQL migrations serving 40,000 daily users with 99.95% uptime.
- Reduced slow SQL query latency by 48% using composite indexes and Redis caching.
- Automated Docker builds and CI/CD pipelines in GitHub Actions with integration testing.
Skills: Go, PostgreSQL, REST API, Redis, Docker, CI/CD, GitHub Actions, Unit Testing, System Design`,
  },
  {
    fullName: "David Chen",
    resumeText: `David Chen | david.chen@example.com | +1-415-555-0182
Summary: Full-stack engineer with 3 years experience in Node.js, TypeScript, and PostgreSQL.
Experience
- Built REST API endpoints in TypeScript and PostgreSQL supporting 8,000 monthly customers.
- Set up Docker local environments and GitHub Actions unit testing workflows.
- Maintained authentication flows and role-based access checks.
Skills: TypeScript, Node.js, PostgreSQL, REST API, Docker, GitHub Actions, SQL`,
  },
  {
    fullName: "Hannah Brooks",
    resumeText: `Hannah Brooks | hannah@example.com | +44-20-7946-0192
Summary: Go platform engineer with 4 years experience building distributed services.
Experience
- Owned Go microservice APIs handling 15,000 requests per second with strong observability.
- Managed PostgreSQL schema rollouts, Docker containers, and CI/CD automation in GitHub Actions.
- Improved API reliability and security headers across 6 customer-facing products.
Skills: Go, PostgreSQL, Docker, CI/CD, GitHub Actions, REST API, Cloud Security`,
  },
  {
    fullName: "Arjun Verma",
    resumeText: `Arjun Verma | arjun@example.com | +91-99887-66554
Summary: Frontend developer focused on React and UI systems.
Experience
- Built responsive React marketing websites and Tailwind design tokens.
- Improved Lighthouse accessibility scores by 22% across landing pages.
Skills: React, JavaScript, HTML, CSS, Tailwind, Figma`,
  },
  {
    fullName: "Carlos Mendez",
    resumeText: `Carlos Mendez | carlos@example.com | +1-512-555-0133
Summary: Data engineer with 4 years experience in Python, SQL, and ETL pipelines.
Experience
- Built Python ETL pipelines loading 500k rows daily into PostgreSQL warehouses.
- Containerized batch jobs using Docker and scheduled runs via GitHub Actions.
Skills: Python, SQL, PostgreSQL, Docker, GitHub Actions, ETL`,
  },
];

interface ShortlistResponse {
  roleTitle: string;
  totalParsed: number;
  parseErrors: Array<{ filename: string; reason: string }>;
  summary: { strongShortlist: number; review: number; hold: number };
  candidates: RankedCandidate[];
}

export function EmployerShortlister() {
  const [roleTitle, setRoleTitle] = useState("");
  const [mustHaveSkills, setMustHaveSkills] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShortlistResponse | null>(null);
  const [verdictFilter, setVerdictFilter] = useState<"all" | ShortlistVerdict>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const valid: File[] = [];
    for (const f of Array.from(fileList)) {
      const lower = f.name.toLowerCase();
      if (lower.endsWith(".pdf") || lower.endsWith(".docx") || lower.endsWith(".txt") || lower.endsWith(".md")) {
        valid.push(f);
      }
    }
    setFiles((prev) => {
      const existing = new Set(prev.map((p) => `${p.name}-${p.size}`));
      const merged = [...prev];
      for (const f of valid) {
        if (!existing.has(`${f.name}-${f.size}`) && merged.length < 30) {
          merged.push(f);
        }
      }
      return merged;
    });
    setError(null);
  }

  async function runDemoBatch() {
    setRoleTitle(DEMO_ROLE);
    setMustHaveSkills(DEMO_MUST_HAVES);
    setJobDescription(DEMO_JD);
    setFiles([]);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/employer/shortlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roleTitle: DEMO_ROLE,
          mustHaveSkills: DEMO_MUST_HAVES.split(",").map((s) => s.trim()),
          jobDescription: DEMO_JD,
          candidates: DEMO_CANDIDATES,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not run demo batch.");
        return;
      }
      setResult(data as ShortlistResponse);
      setExpandedId((data as ShortlistResponse).candidates[0]?.id ?? null);
    } catch {
      setError("Network error while running shortlist demo.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (files.length === 0) {
      setError("Upload 1–30 PDF, DOCX, or TXT candidate resumes — or click 'Try 5-candidate demo'.");
      return;
    }
    if (jobDescription.trim().length < 30) {
      setError("Paste at least 30 characters of the role description.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("roleTitle", roleTitle || "Open Role");
      fd.append("mustHaveSkills", mustHaveSkills);
      fd.append("jobDescription", jobDescription);
      for (const file of files) fd.append("files", file);

      const res = await fetch("/api/employer/shortlist", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not shortlist resumes.");
        return;
      }
      setResult(data as ShortlistResponse);
      setExpandedId((data as ShortlistResponse).candidates[0]?.id ?? null);
    } catch {
      setError("Network error while ranking resumes.");
    } finally {
      setLoading(false);
    }
  }

  function updateStage(id: string, stage: ApplicantStage) {
    setResult((prev) =>
      prev
        ? {
            ...prev,
            candidates: prev.candidates.map((c) => (c.id === id ? { ...c, stage } : c)),
          }
        : prev,
    );
    void fetch(`/api/employer/applicants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    }).catch(() => undefined);
  }

  function exportCsv() {
    if (!result) return;
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const header = [
      "rank",
      "name",
      "email",
      "phone",
      "score",
      "verdict",
      "stage",
      "matched_skills",
      "missing_must_haves",
      "reason",
      "hr_notes",
    ];
    const rows = result.candidates.map((c, idx) =>
      [
        String(idx + 1),
        c.fullName,
        c.email ?? "",
        c.phone ?? "",
        String(c.matchScore),
        c.verdict,
        c.stage,
        c.matchedSkills.join("; "),
        c.missingMustHaves.join("; "),
        c.reason,
        notes[c.id] ?? "",
      ]
        .map(esc)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shortlist-${result.roleTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const visibleCandidates = (result?.candidates ?? []).filter((c) =>
    verdictFilter === "all" ? true : c.verdict === verdictFilter,
  );

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="card-elevated space-y-5 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Sparkles className="h-3.5 w-3.5" />
            Batch PDF / DOCX Screening (up to 30 resumes per run)
          </span>
          <button
            type="button"
            onClick={() => void runDemoBatch()}
            disabled={loading}
            className="rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 disabled:opacity-60"
          >
            Try 5-candidate demo
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Role title</span>
            <input
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="e.g. Senior Backend Engineer"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">
              Must-have skills (comma-separated — hard gate for Strong Shortlist)
            </span>
            <input
              value={mustHaveSkills}
              onChange={(e) => setMustHaveSkills(e.target.value)}
              placeholder="e.g. Go, PostgreSQL, Docker"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600"
            />
          </label>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-900">
              Job description
            </span>
            <textarea
              required
              minLength={30}
              rows={8}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the role requirements, responsibilities, and nice-to-haves..."
              className="min-h-[210px] w-full rounded-2xl border border-slate-300 bg-slate-50/40 p-3.5 text-sm outline-none focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10"
            />
          </label>

          <div className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-between text-sm font-semibold text-slate-900">
              <span>Candidate resumes ({files.length}/30)</span>
              {files.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFiles([])}
                  className="text-xs font-medium text-rose-600 hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                addFiles(e.dataTransfer.files);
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
              className={`flex min-h-[210px] flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${
                dragActive
                  ? "border-teal-600 bg-teal-50/60"
                  : "border-slate-300 bg-slate-50/60 hover:border-teal-500"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = "";
                }}
                className="sr-only"
              />
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-teal-700 ring-1 ring-slate-200">
                <UploadCloud className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Drop multiple PDF / DOCX resumes here
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Select up to 30 candidate files (max 5 MB each)
              </p>
            </div>
          </div>
        </div>

        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((f) => (
              <span
                key={`${f.name}-${f.size}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                <FileText className="h-3.5 w-3.5 text-teal-700" />
                {f.name}
                <button
                  type="button"
                  onClick={() =>
                    setFiles((prev) => prev.filter((p) => !(p.name === f.name && p.size === f.size)))
                  }
                  className="text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? "Parsing & ranking candidates..." : "Run shortlist screening"}
        </button>
      </form>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5">
          {/* Summary KPIs */}
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="card-elevated rounded-2xl p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Screened</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900">
                {result.totalParsed}
              </p>
            </div>
            <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4">
              <p className="text-xs font-semibold uppercase text-teal-800">Strong Shortlist</p>
              <p className="mt-1 font-mono text-2xl font-bold text-teal-900">
                {result.summary.strongShortlist}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-semibold uppercase text-amber-800">Worth Review</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-900">
                {result.summary.review}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Hold</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-700">
                {result.summary.hold}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(["all", "strong_shortlist", "review", "hold"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setVerdictFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    verdictFilter === f
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {f === "all" ? "All candidates" : VERDICT_META[f].label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Download className="h-3.5 w-3.5" />
              Export Shortlist CSV
            </button>
          </div>

          {/* Ranked leaderboard */}
          <div className="space-y-3">
            {visibleCandidates.map((c, index) => {
              const isOpen = expandedId === c.id;
              const meta = VERDICT_META[c.verdict];
              return (
                <div key={c.id} className="card-elevated overflow-hidden rounded-2xl">
                  <div className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div className="flex items-center gap-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-mono text-sm font-bold text-white">
                        {c.matchScore}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-slate-400">#{index + 1}</span>
                          <h3 className="text-base font-bold text-slate-900">{c.fullName}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{c.reason}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={c.stage}
                        onChange={(e) => updateStage(c.id, e.target.value as ApplicantStage)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium capitalize"
                      >
                        <option value="new">New</option>
                        <option value="shortlisted">Shortlisted</option>
                        <option value="interview">Interview</option>
                        <option value="offer">Offer</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Evidence
                        {isOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="space-y-4 border-t border-slate-100 bg-slate-50/70 p-5 text-sm">
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
                        <span>Email: {c.email ?? "Not found"}</span>
                        <span>Phone: {c.phone ?? "Not found"}</span>
                        {c.filename && <span>File: {c.filename}</span>}
                      </div>

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <p className="text-xs font-bold uppercase text-teal-800">
                            Matched skills
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {c.matchedSkills.map((s) => (
                              <span
                                key={s}
                                className="rounded bg-white px-2 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-teal-200"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-bold uppercase text-rose-800">
                            Missing must-haves / gaps
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {c.missingMustHaves.map((s) => (
                              <span
                                key={`mh-${s}`}
                                className="rounded bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-800 ring-1 ring-rose-200"
                              >
                                Must-have: {s}
                              </span>
                            ))}
                            {c.missingSkills.slice(0, 5).map((s) => (
                              <span
                                key={`ms-${s}`}
                                className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-900 ring-1 ring-amber-200"
                              >
                                {s}
                              </span>
                            ))}
                            {c.missingMustHaves.length === 0 && c.missingSkills.length === 0 && (
                              <span className="text-xs text-teal-700">No gaps flagged.</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {c.evidenceSnippets.length > 0 && (
                        <div>
                          <p className="text-xs font-bold uppercase text-slate-600">
                            Verified resume evidence
                          </p>
                          <ul className="mt-1.5 space-y-1.5 text-xs text-slate-700">
                            {c.evidenceSnippets.map((line) => (
                              <li key={line} className="flex items-start gap-2">
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <label className="block">
                        <span className="mb-1 block text-xs font-semibold text-slate-700">
                          Recruiter notes
                        </span>
                        <input
                          value={notes[c.id] ?? ""}
                          onChange={(e) => setNotes((p) => ({ ...p, [c.id]: e.target.value }))}
                          placeholder="Add interview screen notes (included in CSV export)..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
