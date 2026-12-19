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
  { id: "modern", name: "Modern Slate", note: "Teal hairline accent, crisp sans-serif" },
  { id: "executive", name: "Executive Minimal", note: "Left-aligned sharp ink hierarchy" },
];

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
      bullets: [
        ...prev.bullets,
        { id: `fact-${Date.now()}`, section: "experience", text: "" },
      ],
    }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Editor Column */}
      <div className="space-y-4 print:hidden lg:col-span-6">
        <div className="card-elevated flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Import existing resume</h2>
              <p className="text-xs text-slate-500">PDF, DOCX, or TXT up to 5 MB.</p>
            </div>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800">
            <UploadCloud className="h-3.5 w-3.5" />
            {uploading ? "Parsing..." : "Upload PDF / DOCX"}
            <input
              type="file"
              accept=".pdf,.docx,.txt,.md"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        {/* Template selector */}
        <div className="card-elevated rounded-2xl p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            ATS-Safe Template
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {TEMPLATE_META.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  template === t.id
                    ? "border-teal-600 bg-teal-50/70 ring-1 ring-teal-600/30"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <span className="block text-xs font-bold text-slate-900">{t.name}</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">{t.note}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Fields */}
        <div className="card-elevated space-y-4 rounded-2xl p-5">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Version label</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">
              Header &amp; contact line
            </span>
            <input
              value={resume.contactLine}
              onChange={(e) => setResume((p) => ({ ...p, contactLine: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Summary</span>
            <textarea
              rows={3}
              value={resume.summary}
              onChange={(e) => setResume((p) => ({ ...p, summary: e.target.value }))}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm outline-none focus:border-teal-600"
            />
          </label>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Experience / project bullets ({resume.bullets.length})
              </span>
              <button
                type="button"
                onClick={addBullet}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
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
                        bullets: p.bullets.map((b, i) =>
                          i === idx ? { ...b, text: e.target.value } : b,
                        ),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-300 p-2 text-sm outline-none focus:border-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setResume((p) => ({
                        ...p,
                        bullets: p.bullets.filter((_, i) => i !== idx),
                      }))
                    }
                    className="self-start rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                    title="Remove bullet"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">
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
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">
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
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm outline-none focus:border-teal-600"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => void exportDocx()}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {exporting ? "Generating..." : "Download DOCX"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => void saveToAccount()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save draft"}
            </button>
          </div>

          {message && <p className="text-xs font-medium text-teal-700">{message}</p>}
          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
        </div>
      </div>

      {/* Live Preview Column */}
      <div className="lg:col-span-6">
        <div
          className={`sticky top-20 rounded-2xl border border-slate-200 bg-white p-8 shadow-md print:static print:rounded-none print:border-0 print:p-0 print:shadow-none ${
            template === "classic" ? "font-serif" : "font-sans"
          }`}
        >
          <div className="mb-4 flex items-center justify-between border-b border-dashed border-slate-200 pb-2 text-[11px] font-sans font-medium uppercase tracking-wider text-slate-400 print:hidden">
            <span>Live preview · {template}</span>
            <span>Selectable ATS text</span>
          </div>

          <header
            className={
              template === "classic"
                ? "border-b border-slate-900 pb-3 text-center"
                : template === "modern"
                  ? "border-b-2 border-teal-700 pb-3"
                  : "border-b border-slate-300 pb-3"
            }
          >
            <p className="text-sm font-bold tracking-tight text-slate-950">{resume.contactLine}</p>
          </header>

          {resume.summary && (
            <section className="mt-5">
              <h3
                className={`text-xs font-bold uppercase tracking-widest ${
                  template === "modern" ? "text-teal-800" : "text-slate-900"
                }`}
              >
                Summary
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{resume.summary}</p>
            </section>
          )}

          {resume.bullets.length > 0 && (
            <section className="mt-5">
              <h3
                className={`text-xs font-bold uppercase tracking-widest ${
                  template === "modern" ? "text-teal-800" : "text-slate-900"
                }`}
              >
                Experience &amp; Impact
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-800">
                {resume.bullets.map((b) => (
                  <li key={b.id}>{b.text || "—"}</li>
                ))}
              </ul>
            </section>
          )}

          {resume.skills.length > 0 && (
            <section className="mt-5">
              <h3
                className={`text-xs font-bold uppercase tracking-widest ${
                  template === "modern" ? "text-teal-800" : "text-slate-900"
                }`}
              >
                Technical Skills
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                {resume.skills.join("  ·  ")}
              </p>
            </section>
          )}

          {resume.education.length > 0 && (
            <section className="mt-5">
              <h3
                className={`text-xs font-bold uppercase tracking-widest ${
                  template === "modern" ? "text-teal-800" : "text-slate-900"
                }`}
              >
                Education
              </h3>
              <ul className="mt-1.5 space-y-1 text-sm text-slate-800">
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
