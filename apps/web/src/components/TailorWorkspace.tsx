"use client";

import { ArrowRight, Check, Copy, FileText, UploadCloud, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { checkNumericLimit, getLocalUsage, incrementLocalUsage } from "@/modules/billing/entitlements";
import type { TailorResult } from "@/modules/resumes/diff";

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

const SAMPLE_RESUME = `Alex Rivera | alex@example.com | Remote
Experience
- Worked on Go REST APIs backed by PostgreSQL for billing customers.
- Helped with Docker deployments and CI/CD pipelines using GitHub Actions.
- Built React dashboard screens for internal support teams.

Skills
Go, PostgreSQL, Docker, CI/CD, GitHub Actions, React`;

const SAMPLE_JD = `Senior Backend Engineer
Requirements:
- Production Go REST API engineering and PostgreSQL performance tuning
- Automated unit testing, Docker containers, and CI/CD pipelines
- Experience with Redis caching, Kubernetes, and observability`;

const STUDIO_VERSIONS_KEY = "cp_resume_studio_v3_versions";
const STUDIO_ACTIVE_KEY = "cp_resume_studio_v3_active";

export function TailorWorkspace() {
  const { entitlements, bumpUsage, openUpgradeModal } = useAuth();
  const [resumeText, setResumeText] = useState("");
  const [resumeFilename, setResumeFilename] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [result, setResult] = useState<TailorResult | null>(null);
  const [decisions, setDecisions] = useState<Record<string, "accepted" | "rejected">>({});
  const [editedText, setEditedText] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem("cp_resume_draft");
      if (savedDraft) setResumeText(savedDraft);

      const params = new URLSearchParams(window.location.search);
      const clipTitle = params.get("clipTitle");
      const clipText = params.get("clipText");
      if (clipText && clipText.trim().length > 20) {
        if (clipTitle) setJobTitle(clipTitle.slice(0, 120));
        setJobDescription(clipText.slice(0, 12_000));
        return;
      }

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

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resumes/parse", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not parse uploaded resume.");
        return;
      }
      const raw = data?.structured?.rawText ?? "";
      setResumeText(raw);
      setResumeFilename(file.name);
      try { localStorage.setItem("cp_resume_draft", raw); } catch { /* ignore */ }
    } catch {
      setError("Network error while parsing resume.");
    } finally {
      setUploading(false);
    }
  }

  async function handleTailor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quota = checkNumericLimit(entitlements.tailorDraftsPerMonth, getLocalUsage("tailor_drafts"));
    if (!quota.allowed) {
      openUpgradeModal(
        `You used all ${quota.limit} free tailoring drafts this month. Upgrade for unlimited evidence-locked tailoring.`,
      );
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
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
      const typed = data as TailorResult;
      setResult(typed);
      incrementLocalUsage("tailor_drafts");
      bumpUsage();
      const nextEdited: Record<string, string> = {};
      const nextDec: Record<string, "accepted" | "rejected"> = {};
      for (const d of typed.diffs) {
        nextEdited[d.sourceFactId] = d.proposed;
        nextDec[d.sourceFactId] = "accepted";
      }
      setEditedText(nextEdited);
      setDecisions(nextDec);
      if (typed.honestGaps.length > 0) {
        try { sessionStorage.setItem("cp_gap_skills", JSON.stringify(typed.honestGaps)); } catch { /* ignore */ }
      }
    } catch {
      setError("Network error while tailoring resume.");
    } finally {
      setLoading(false);
    }
  }

  function buildAcceptedBullets(): string[] {
    if (!result) return [];
    return result.diffs.map((d) =>
      decisions[d.sourceFactId] === "rejected"
        ? d.original
        : (editedText[d.sourceFactId] ?? d.proposed),
    );
  }

  async function copyTailored() {
    const bullets = buildAcceptedBullets().map((b) => `- ${b}`).join("\n");
    try {
      await navigator.clipboard.writeText(bullets);
      setNotice("Copied tailored bullets to clipboard.");
    } catch {
      setError("Clipboard access denied.");
    }
  }

  function pushToStudio() {
    if (!result) return;
    const bullets = buildAcceptedBullets();
    const versionId = `ver-tailored-${Date.now()}`;
    const label = jobTitle.trim() ? `Tailored: ${jobTitle.trim()}` : "Tailored Resume";
    const newVersion = {
      id: versionId,
      versionName: label,
      fullName: resumeText.split("\n")[0]?.split("|")[0]?.trim() || "Candidate Name",
      headline: jobTitle.trim() || "Targeted Role",
      contactLine: resumeText.split("\n")[0]?.trim() || "",
      summary: `Targeted resume draft prepared from ${result.diffs.length} verified experience bullets.`,
      experience: [
        {
          id: `exp-${Date.now()}`,
          role: jobTitle.trim() || "Tailored Experience",
          company: "",
          location: "",
          dates: "",
          bullets,
        },
      ],
      projects: [],
      skillGroups: [
        {
          id: `sk-${Date.now()}`,
          label: "Matched Skills",
          items: result.analysis.matchedKeywords.slice(0, 14),
        },
      ],
      education: [],
      certifications: [],
      languages: [],
    };

    try {
      const raw = localStorage.getItem(STUDIO_VERSIONS_KEY);
      const existing = raw ? (JSON.parse(raw) as unknown[]) : [];
      localStorage.setItem(STUDIO_VERSIONS_KEY, JSON.stringify([...existing, newVersion]));
      localStorage.setItem(STUDIO_ACTIVE_KEY, versionId);
      setNotice(`Created "${label}" in Resume Studio. Open Studio to choose a template and export.`);
    } catch {
      setError("Could not save tailored version in browser storage.");
    }
  }

  const acceptedCount = result
    ? result.diffs.filter((d) => decisions[d.sourceFactId] !== "rejected").length
    : 0;

  return (
    <div className="space-y-6">
      <form onSubmit={handleTailor} className="panel space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#5c5c57]">
            {resumeFilename ? (
              <span className="inline-flex items-center gap-1.5 rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-1 font-mono text-[11px] font-medium text-[#163a2e]">
                <FileText className="h-3.5 w-3.5" />
                Loaded: {resumeFilename}
              </span>
            ) : (
              <span>Upload your PDF/DOCX resume or paste text below.</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setResumeText(SAMPLE_RESUME);
                setJobTitle("Senior Backend Engineer @ Acme");
                setJobDescription(SAMPLE_JD);
              }}
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              Load sample
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#111110] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28] disabled:opacity-60"
            >
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.docx,.txt,.md"
                onChange={(e) => void handleFileUpload(e.target.files?.[0])}
                className="sr-only"
              />
              <UploadCloud className="h-3.5 w-3.5" />
              {uploading ? "Parsing..." : "Upload PDF / DOCX"}
            </button>
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Target role (labels your new Studio version)
          </span>
          <input
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Senior Backend Engineer @ Acme"
            className={INPUT_CLS}
          />
        </label>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Your resume text
            </span>
            <textarea
              required
              minLength={30}
              rows={9}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder={"Experience\n- Worked on Go REST APIs with PostgreSQL..."}
              className={`${INPUT_CLS} font-mono text-xs leading-relaxed`}
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Job description
            </span>
            <textarea
              required
              minLength={30}
              rows={9}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste the target job description..."
              className={`${INPUT_CLS} font-mono text-xs leading-relaxed`}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
        >
          {loading ? "Building honest diff..." : "Generate evidence-locked diff"}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          {error}
        </p>
      )}
      {notice && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#163a2e]/25 bg-[#eef3f0] px-4 py-3 text-[13px] text-[#163a2e]">
          <span>{notice}</span>
          <Link href="/resume" className="font-semibold underline underline-offset-2">
            Open Resume Studio →
          </Link>
        </div>
      )}

      {result && (
        <div className="space-y-5">
          <div className="panel flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="text-[13px] font-semibold text-[#111110] tabular-nums">
                Baseline Match Score: <span className="font-mono text-[#163a2e]">{result.analysis.overallScore}/100</span>{" "}
                <span className="font-mono text-[11px] font-normal text-[#5c5c57]">
                  · {acceptedCount}/{result.diffs.length} suggestions accepted
                </span>
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-[#5c5c57]">
                {result.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void copyTailored()}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy bullets
              </button>
              <button
                type="button"
                onClick={pushToStudio}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
              >
                Send to Resume Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {result.honestGaps.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[13px] font-semibold text-amber-950">
                  Honest gap checklist (only claim skills you truly have)
                </h2>
                <Link href="/coach" className="text-xs font-semibold text-amber-950 underline underline-offset-2">
                  Build plan in Coach →
                </Link>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[11px]">
                {result.honestGaps.map((kw) => (
                  <span key={kw} className="rounded border border-amber-200 bg-white px-2 py-0.5 text-amber-900">
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-2xl text-[#111110]">Interactive bullet diff</h2>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, "accepted" | "rejected"> = {};
                    result.diffs.forEach((d) => { next[d.sourceFactId] = "accepted"; });
                    setDecisions(next);
                  }}
                  className="rounded border border-[#e2e1dc] bg-white px-2.5 py-1 text-[#163a2e] hover:bg-[#eef3f0]"
                >
                  Accept all
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next: Record<string, "accepted" | "rejected"> = {};
                    result.diffs.forEach((d) => { next[d.sourceFactId] = "rejected"; });
                    setDecisions(next);
                  }}
                  className="rounded border border-[#e2e1dc] bg-white px-2.5 py-1 text-[#5c5c57] hover:bg-[#f2f2ee]"
                >
                  Keep originals
                </button>
              </div>
            </div>

            {result.diffs.map((item) => {
              const accepted = decisions[item.sourceFactId] !== "rejected";
              return (
                <div key={item.sourceFactId} className="panel p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-[#e2e1dc] bg-[#f2f2ee] px-2 py-0.5 font-mono text-[11px] text-[#5c5c57]">
                        {item.sourceFactId} · {item.section}
                      </span>
                      {item.needsMetric && (
                        <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-900">
                          Replace [ADD METRIC]
                        </span>
                      )}
                    </div>
                    <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-[11px] font-medium">
                      <button
                        type="button"
                        onClick={() => setDecisions((p) => ({ ...p, [item.sourceFactId]: "accepted" }))}
                        className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 ${accepted ? "bg-white text-[#163a2e]" : "text-[#5c5c57]"}`}
                      >
                        <Check className="h-3 w-3" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecisions((p) => ({ ...p, [item.sourceFactId]: "rejected" }))}
                        className={`inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 ${!accepted ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
                      >
                        <X className="h-3 w-3" /> Original
                      </button>
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-[13px] leading-relaxed text-[#5c5c57]">
                      <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                        Original
                      </div>
                      {item.original}
                    </div>
                    <div className={`rounded-md border p-3 ${accepted ? "border-[#163a2e]/25 bg-[#eef3f0]" : "border-dashed border-[#cfcec6] bg-[#fafaf8] opacity-65"}`}>
                      <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#163a2e]">
                        Proposed (editable)
                      </div>
                      <textarea
                        rows={2}
                        value={editedText[item.sourceFactId] ?? item.proposed}
                        onChange={(e) => setEditedText((p) => ({ ...p, [item.sourceFactId]: e.target.value }))}
                        className="w-full rounded border border-[#d5d4cc] bg-white px-2 py-1 text-[13px] leading-relaxed text-[#111110] outline-none focus:border-[#163a2e]"
                      />
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs text-[#5c5c57]">{item.reason}</p>
                </div>
              );
            })}
          </div>

          {/* Deterministic Honest Cover Note (zero AI API calls, strictly grounded in real resume lines) */}
          {(() => {
            const matched = result.analysis.matchedKeywords.slice(0, 5);
            const firstBullet = result.diffs
              .filter((d) => decisions[d.sourceFactId] !== "rejected")
              .map((d) => editedText[d.sourceFactId] ?? d.proposed)[0];
            const draft = [
              "Hi Hiring Team,",
              "",
              `I am applying for this role based on hands-on experience with ${matched.length > 0 ? matched.join(", ") : "the core skills listed in the job description"}.`,
              firstBullet ? `\nOne relevant highlight from my background:\n• ${firstBullet.replace(/^[-•*]\s*/, "")}` : "",
              result.honestGaps.length > 0
                ? `\nI am transparent about areas where I have less direct exposure (${result.honestGaps.slice(0, 3).join(", ")}) and would be glad to discuss how I ramp up quickly on adjacent tooling.`
                : "",
              "\nHappy to share additional code samples or architecture notes. Thank you for reviewing my application.",
              "\nBest regards,\n[Your Name]",
            ]
              .filter(Boolean)
              .join("\n");

            return (
              <section className="panel space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl text-[#111110]">Honest cover note &amp; outreach draft</h2>
                    <p className="text-xs text-[#5c5c57]">
                      Built strictly from your verified resume lines and matched skills — zero invented claims.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard.writeText(draft);
                      setNotice("Copied cover note to clipboard.");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy note
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-4 font-sans text-[13px] leading-relaxed text-[#111110]">
                  {draft}
                </pre>
              </section>
            );
          })()}
        </div>
      )}
    </div>
  );
}
