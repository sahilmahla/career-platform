"use client";

import { Download, FileText, Plus, Printer, Save, Trash2, UploadCloud } from "lucide-react";
import { useState } from "react";
import type { StructuredResume } from "@/modules/resumes/parser";

type TemplateId = "classic" | "modern" | "executive";

const INITIAL_DRAFT: StructuredResume = {
  contactLine: "Alex Rivera · alex.rivera@example.com · Remote · github.com/alexrivera",
  summary:
    "Software engineer building reliable backend APIs, clean PostgreSQL data models, and accessible TypeScript web apps.",
  skills: ["Go", "Python", "TypeScript", "React", "Next.js", "PostgreSQL", "Docker", "GitHub Actions"],
  bullets: [
    {
      id: "fact-1",
      section: "experience",
      text: "Built REST API services in Go and PostgreSQL serving 12,000+ monthly users with automated unit and integration tests.",
    },
    {
      id: "fact-2",
      section: "experience",
      text: "Automated Docker builds and CI/CD pipelines with GitHub Actions, eliminating manual release steps.",
    },
  ],
  education: ["B.Tech in Computer Science — University Name (Year)"],
  rawText: "",
};

const TEMPLATE_META: Array<{ id: TemplateId; name: string; note: string }> = [
  { id: "classic", name: "Classic Serif", note: "Centered header, timeless ATS layout" },
  { id: "modern", name: "Modern Forest", note: "Forest hairline rule, clean sans-serif" },
  { id: "executive", name: "Executive Minimal", note: "Left-aligned sharp ink hierarchy" },
];

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

export function ResumeStudio() {
  const [resume, setResume] = useState<StructuredResume>(INITIAL_DRAFT);
  const [template, setTemplate] = useState<TemplateId>("modern");
  const [label, setLabel] = useState("Base Resume");
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function toRawText(r: StructuredResume): string {
    return [
      r.contactLine,
      "",
      "Summary",
      r.summary,
      "",
      "Experience",
      ...r.bullets.map((b) => `- ${b.text}`),
      "",
      "Skills",
      r.skills.join(", "),
      "",
      "Education",
      ...r.education,
    ].join("\n");
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/resumes/parse", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not parse uploaded file.");
        return;
      }
      const next = data.structured as StructuredResume;
      setResume(next);
      setMessage(`Parsed ${file.name}. Review and refine before exporting.`);
      try {
        localStorage.setItem("cp_resume_draft", toRawText(next));
      } catch {
        // ignore
      }
    } catch {
      setError("Network error while parsing file.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function exportDocx() {
    setExporting(true);
    setError(null);
    try {
      const res = await fetch("/api/resumes/export-docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactLine: resume.contactLine,
          summary: resume.summary,
          skills: resume.skills,
          bullets: resume.bullets.map((b) => ({ text: b.text })),
          education: resume.education,
          template,
          filename: label,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error?.message ?? "Could not generate DOCX.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${label.toLowerCase().replace(/[^a-z0-9-_]+/g, "-") || "resume"}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Downloaded DOCX file.");
    } catch {
      setError("Network error while exporting DOCX.");
    } finally {
      setExporting(false);
    }
  }

  async function saveToAccount() {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const rawText = toRawText(resume);
      localStorage.setItem("cp_resume_draft", rawText);
      const res = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label, rawText, isPrimary: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(
          res.status === 401
            ? "Saved locally in this browser. Sign in under Account to sync across devices."
            : null,
        );
        if (res.status !== 401) setError(data?.error?.message ?? "Could not save resume.");
        return;
      }
      setMessage("Saved to your PostgreSQL account.");
    } catch {
      setError("Network error while saving resume.");
    } finally {
      setSaving(false);
    }
  }

  function addBullet() {
    setResume((prev) => ({
      ...prev,
      bullets: [...prev.bullets, { id: `fact-${Date.now()}`, section: "experience", text: "" }],
    }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Editor Column */}
      <div className="space-y-4 print:hidden lg:col-span-6">
        <div className="panel flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e2e1dc] bg-[#f2f2ee] text-[#163a2e]">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[13px] font-semibold text-[#111110]">Import existing resume</h2>
              <p className="text-xs text-[#5c5c57]">PDF, DOCX, or TXT up to 5 MB.</p>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#111110] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28]">
            <UploadCloud className="h-3.5 w-3.5" />
            {uploading ? "Parsing..." : "Upload PDF / DOCX"}
            <input type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFileUpload} className="sr-only" />
          </label>
        </div>

        {/* Template selector */}
        <div className="panel p-4">
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            ATS-Safe Template
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {TEMPLATE_META.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`rounded-md border p-3 text-left transition ${
                  template === t.id
                    ? "border-[#163a2e] bg-[#eef3f0]"
                    : "border-[#e2e1dc] bg-[#fafaf8] hover:border-[#cfcec6]"
                }`}
              >
                <span className="block text-xs font-semibold text-[#111110]">{t.name}</span>
                <span className="mt-0.5 block text-[11px] text-[#5c5c57]">{t.note}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Fields */}
        <div className="panel space-y-4 p-5">
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Version label
            </span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} className={INPUT_CLS} />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Header &amp; contact line
            </span>
            <input
              value={resume.contactLine}
              onChange={(e) => setResume((p) => ({ ...p, contactLine: e.target.value }))}
              className={INPUT_CLS}
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Summary
            </span>
            <textarea
              rows={3}
              value={resume.summary}
              onChange={(e) => setResume((p) => ({ ...p, summary: e.target.value }))}
              className={INPUT_CLS}
            />
          </label>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Experience bullets ({resume.bullets.length})
              </span>
              <button
                type="button"
                onClick={addBullet}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add bullet
              </button>
            </div>
            <div className="space-y-2">
              {resume.bullets.map((bullet, idx) => (
                <div key={bullet.id} className="flex gap-2">
                  <textarea
                    rows={2}
                    value={bullet.text}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        bullets: p.bullets.map((b, i) => (i === idx ? { ...b, text: e.target.value } : b)),
                      }))
                    }
                    className={INPUT_CLS}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setResume((p) => ({ ...p, bullets: p.bullets.filter((_, i) => i !== idx) }))
                    }
                    className="self-start rounded-md p-2 text-[#8c8c85] hover:bg-[#f2f2ee] hover:text-rose-700"
                    title="Remove bullet"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Skills (comma-separated)
            </span>
            <input
              value={resume.skills.join(", ")}
              onChange={(e) =>
                setResume((p) => ({
                  ...p,
                  skills: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              className={INPUT_CLS}
            />
          </label>

          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Education (one per line)
            </span>
            <textarea
              rows={2}
              value={resume.education.join("\n")}
              onChange={(e) =>
                setResume((p) => ({
                  ...p,
                  education: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              className={INPUT_CLS}
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 border-t border-[#e2e1dc] pt-4">
            <button
              type="button"
              onClick={() => void exportDocx()}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "Generating..." : "Download DOCX"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#111110] px-4 py-2 text-xs font-medium text-white hover:bg-[#2a2a28]"
            >
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => void saveToAccount()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save draft"}
            </button>
          </div>

          {message && <p className="text-xs font-medium text-[#163a2e]">{message}</p>}
          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
        </div>
      </div>

      {/* Live Preview Column */}
      <div className="lg:col-span-6">
        <div
          className={`resume-sheet sticky top-20 p-8 print:static print:p-0 ${
            template === "classic" ? "font-serif" : "font-sans"
          }`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-dashed border-[#e2e1dc] pb-2 font-mono text-[10px] uppercase tracking-wider text-[#8c8c85] print:hidden">
            <span>Live preview · {template}</span>
            <span>Selectable ATS text</span>
          </div>

          <header
            className={
              template === "classic"
                ? "border-b border-[#111110] pb-3 text-center"
                : template === "modern"
                  ? "border-b-2 border-[#163a2e] pb-3"
                  : "border-b border-[#cfcec6] pb-3"
            }
          >
            <p className="text-[13px] font-semibold tracking-tight text-[#111110]">
              {resume.contactLine}
            </p>
          </header>

          {resume.summary && (
            <section className="mt-5">
              <h3
                className={`font-mono text-[10px] font-semibold uppercase tracking-widest ${
                  template === "modern" ? "text-[#163a2e]" : "text-[#111110]"
                }`}
              >
                Summary
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#2a2a28]">{resume.summary}</p>
            </section>
          )}

          {resume.bullets.length > 0 && (
            <section className="mt-5">
              <h3
                className={`font-mono text-[10px] font-semibold uppercase tracking-widest ${
                  template === "modern" ? "text-[#163a2e]" : "text-[#111110]"
                }`}
              >
                Experience &amp; Impact
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[13px] leading-relaxed text-[#2a2a28]">
                {resume.bullets.map((b) => (
                  <li key={b.id}>{b.text || "—"}</li>
                ))}
              </ul>
            </section>
          )}

          {resume.skills.length > 0 && (
            <section className="mt-5">
              <h3
                className={`font-mono text-[10px] font-semibold uppercase tracking-widest ${
                  template === "modern" ? "text-[#163a2e]" : "text-[#111110]"
                }`}
              >
                Technical Skills
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#2a2a28]">
                {resume.skills.join("  ·  ")}
              </p>
            </section>
          )}

          {resume.education.length > 0 && (
            <section className="mt-5">
              <h3
                className={`font-mono text-[10px] font-semibold uppercase tracking-widest ${
                  template === "modern" ? "text-[#163a2e]" : "text-[#111110]"
                }`}
              >
                Education
              </h3>
              <ul className="mt-1.5 space-y-1 text-[13px] text-[#2a2a28]">
                {resume.education.map((edu) => (
                  <li key={edu}>{edu}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
