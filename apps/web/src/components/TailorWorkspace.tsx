"use client";

import { FileText, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { TailorResult } from "@/modules/resumes/diff";

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

export function TailorWorkspace() {
  const [resumeText, setResumeText] = useState("");
  const [resumeFilename, setResumeFilename] = useState<string | null>(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailorResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
      try {
        localStorage.setItem("cp_resume_draft", raw);
      } catch {
        // ignore
      }
    } catch {
      setError("Network error while parsing resume.");
    } finally {
      setUploading(false);
    }
  }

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
      <form onSubmit={handleTailor} className="panel space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#5c5c57]">
            {resumeFilename ? (
              <span className="inline-flex items-center gap-1.5 rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-1 font-mono text-[11px] font-medium text-[#163a2e]">
                <FileText className="h-3.5 w-3.5" />
                Loaded: {resumeFilename}
              </span>
            ) : (
              <span>Upload your PDF/DOCX resume directly or paste text below.</span>
            )}
          </div>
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

        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Target role (optional label)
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
              rows={10}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder={"Upload PDF/DOCX above, or paste:\nExperience\n- Worked on Go REST APIs with PostgreSQL..."}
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
              rows={10}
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
          className="rounded-md bg-[#163a2e] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
        >
          {loading ? "Building honest diff..." : "Generate evidence-locked diff"}
        </button>
      </form>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-800">
          {error}
        </p>
      )}

      {result && (
        <div className="space-y-6">
          <div className="rounded-md border border-[#163a2e]/25 bg-[#eef3f0] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[13px] font-semibold text-[#163a2e] tabular-nums">
                Current Match Score: <span className="font-mono">{result.analysis.overallScore}/100</span>{" "}
                <span className="font-mono text-[11px] font-normal text-[#5c5c57]">
                  ({result.engineVersion})
                </span>
              </p>
              <span className="font-mono text-[11px] text-[#163a2e] tabular-nums">
                {result.diffs.length} evidence-linked bullets analyzed
              </span>
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#274036]">
              {result.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>

          {result.honestGaps.length > 0 && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-5">
              <h2 className="text-[13px] font-semibold text-amber-950">
                Honest gap checklist (only add skills you truly have)
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
                {result.honestGaps.map((kw) => (
                  <span
                    key={kw}
                    className="rounded border border-amber-200 bg-white px-2 py-0.5 text-amber-900"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="font-serif text-2xl text-[#111110]">Bullet-by-bullet diff</h2>
            {result.diffs.map((item) => (
              <div key={item.sourceFactId} className="panel p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="rounded border border-[#e2e1dc] bg-[#f2f2ee] px-2 py-0.5 font-mono text-[11px] text-[#5c5c57]">
                    {item.sourceFactId} · {item.section}
                  </span>
                  {item.needsMetric && (
                    <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-900">
                      Needs real metric
                    </span>
                  )}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-[13px] leading-relaxed text-[#5c5c57]">
                    <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                      Original
                    </div>
                    {item.original}
                  </div>
                  <div className="rounded-md border border-[#163a2e]/20 bg-[#eef3f0] p-3 text-[13px] leading-relaxed text-[#111110]">
                    <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#163a2e]">
                      Proposed
                    </div>
                    {item.proposed}
                  </div>
                </div>
                <p className="mt-2.5 text-xs text-[#5c5c57]">{item.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
