"use client";

import { useState } from "react";
import type { StructuredResume } from "@/modules/resumes/parser";

const INITIAL_DRAFT: StructuredResume = {
  contactLine: "Your Name · your.email@example.com · City, Country · github.com/you",
  summary: "Backend engineer building reliable APIs and clean, tested web systems.",
  skills: ["Go", "Python", "TypeScript", "PostgreSQL", "Docker", "GitHub Actions"],
  bullets: [
    {
      id: "fact-1",
      section: "experience",
      text: "Built REST API services in Go and PostgreSQL serving 8,000+ monthly users.",
    },
    {
      id: "fact-2",
      section: "experience",
      text: "Worked on automated testing and CI pipelines with GitHub Actions.",
    },
  ],
  education: ["B.Tech in Computer Science — University Name (Year)"],
  rawText: "",
};

export function ResumeStudio() {
  const [resume, setResume] = useState<StructuredResume>(INITIAL_DRAFT);
  const [template, setTemplate] = useState<"classic" | "modern">("classic");
  const [label, setLabel] = useState("Base Resume");
  const [uploading, setUploading] = useState(false);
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
      setResume(data.structured as StructuredResume);
      setMessage(`Parsed ${file.name}. Review and edit before exporting.`);
      try {
        localStorage.setItem("cp_resume_draft", toRawText(data.structured as StructuredResume));
      } catch {
        // ignore storage errors
      }
    } catch {
      setError("Network error while parsing file.");
    } finally {
      setUploading(false);
      event.target.value = "";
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
        setError(
          res.status === 401
            ? "Saved locally in this browser. Sign in under Account to sync across devices."
            : (data?.error?.message ?? "Could not save resume."),
        );
        return;
      }
      setMessage("Saved to your account.");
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
        { id: `fact-${prev.bullets.length + 1}`, section: "experience", text: "" },
      ],
    }));
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-4 print:hidden lg:col-span-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Import existing resume</h2>
              <p className="text-xs text-slate-500">PDF, DOCX, or TXT up to 5 MB.</p>
            </div>
            <label className="cursor-pointer rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100">
              {uploading ? "Parsing..." : "Upload file"}
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md"
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Version label</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Header / contact line</span>
            <input
              value={resume.contactLine}
              onChange={(e) => setResume((p) => ({ ...p, contactLine: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Summary</span>
            <textarea
              rows={3}
              value={resume.summary}
              onChange={(e) => setResume((p) => ({ ...p, summary: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Experience / project bullets</span>
              <button
                type="button"
                onClick={addBullet}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                + Add bullet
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
                    className="w-full rounded-lg border border-slate-300 p-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setResume((p) => ({
                        ...p,
                        bullets: p.bullets.filter((_, i) => i !== idx),
                      }))
                    }
                    className="self-start rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                    title="Remove bullet"
                  >
                    ✕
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
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={saveToAccount}
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save draft"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Export ATS-safe PDF
            </button>
            <select
              value={template}
              onChange={(e) => setTemplate(e.target.value as "classic" | "modern")}
              className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
            >
              <option value="classic">Classic single-column</option>
              <option value="modern">Modern minimal</option>
            </select>
          </div>

          {message && <p className="text-xs font-medium text-teal-700">{message}</p>}
          {error && <p className="text-xs font-medium text-red-700">{error}</p>}
        </div>
      </div>

      <div className="lg:col-span-6">
        <div
          className={`rounded-2xl border border-slate-200 bg-white p-8 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none ${
            template === "classic" ? "font-serif" : "font-sans"
          }`}
        >
          <p className="mb-3 text-xs font-sans font-medium uppercase tracking-wide text-slate-400 print:hidden">
            Live ATS-safe preview ({template}) — selectable text, single column
          </p>
          <header
            className={
              template === "modern"
                ? "border-b-2 border-teal-700 pb-3"
                : "border-b border-slate-900 pb-2 text-center"
            }
          >
            <p className="text-sm text-slate-800">{resume.contactLine}</p>
          </header>

          {resume.summary && (
            <section className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Summary</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-800">{resume.summary}</p>
            </section>
          )}

          {resume.bullets.length > 0 && (
            <section className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Experience
              </h3>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-800">
                {resume.bullets.map((b) => (
                  <li key={b.id}>{b.text || "—"}</li>
                ))}
              </ul>
            </section>
          )}

          {resume.skills.length > 0 && (
            <section className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Skills</h3>
              <p className="mt-1 text-sm text-slate-800">{resume.skills.join(" · ")}</p>
            </section>
          )}

          {resume.education.length > 0 && (
            <section className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Education
              </h3>
              <ul className="mt-1 space-y-1 text-sm text-slate-800">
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
