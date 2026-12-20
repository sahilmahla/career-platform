"use client";

import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  FileText,
  Plus,
  Printer,
  Save,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { exportResumeDocxInBrowser, type ResumeDocumentModel } from "@/modules/resumes/client-docx";
import type { StructuredResume } from "@/modules/resumes/parser";

type TemplateId =
  | "classic"
  | "modern"
  | "executive"
  | "harvard"
  | "compact"
  | "twocol"
  | "sales"
  | "editorial";

type SectionKey = "summary" | "experience" | "projects" | "skills" | "education" | "certifications" | "languages";

const TEMPLATES: Array<{ id: TemplateId; name: string; tag: string; note: string }> = [
  { id: "classic", name: "Classic Serif", tag: "Free", note: "Centered header, timeless ATS layout" },
  { id: "modern", name: "Modern Forest", tag: "Free", note: "Crisp hairline accent, sans-serif" },
  { id: "executive", name: "Executive Minimal", tag: "Free", note: "Left-aligned sharp ink hierarchy" },
  { id: "harvard", name: "Harvard Graduate", tag: "Free", note: "Academic/fresher education-first layout" },
  { id: "compact", name: "Compact Technical", tag: "Pro", note: "High-density 1-page dev & data layout" },
  { id: "twocol", name: "Two-Column Safe", tag: "Pro", note: "Visual sidebar, linear ATS DOM order" },
  { id: "sales", name: "Sales & Impact", tag: "Pro", note: "Bold metrics bar & outcome framing" },
  { id: "editorial", name: "Product Editorial", tag: "Pro", note: "Serif title with monospace metadata" },
];

const ACCENTS = [
  { id: "forest", label: "Forest", hex: "#163a2e" },
  { id: "ink", label: "Ink", hex: "#111110" },
  { id: "navy", label: "Navy", hex: "#1e3a5f" },
  { id: "burgundy", label: "Burgundy", hex: "#6b1f2a" },
];

const ACTION_VERBS = [
  "Architected", "Automated", "Built", "Consolidated", "Cut", "Delivered", "Designed",
  "Eliminated", "Grew", "Launched", "Led", "Lowered", "Migrated", "Optimized",
  "Owned", "Reduced", "Refactored", "Scaled", "Shipped", "Streamlined",
];

const VERSIONS_KEY = "cp_resume_studio_v3_versions";
const ACTIVE_KEY = "cp_resume_studio_v3_active";

const INITIAL_MODEL: ResumeDocumentModel = {
  id: "ver-base",
  versionName: "Base Resume",
  fullName: "Alex Rivera",
  headline: "Senior Software Engineer · Go, TypeScript & PostgreSQL",
  contactLine: "alex.rivera@example.com · +1 415 555 0199 · Remote · github.com/alexrivera",
  summary:
    "Software engineer with 5 years of experience designing reliable backend APIs, clean PostgreSQL data models, and accessible TypeScript web apps.",
  experience: [
    {
      id: "exp-1",
      role: "Senior Software Engineer",
      company: "Acme Systems",
      location: "Remote",
      dates: "2023 – Present",
      bullets: [
        "Built REST API services in Go and PostgreSQL serving 12,000+ daily users, reducing p95 latency by 38%.",
        "Automated Docker builds and CI/CD pipelines with GitHub Actions, eliminating manual release steps.",
      ],
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "Open Metrics Collector",
      link: "github.com/alexrivera/metrics",
      bullets: [
        "Authored a lightweight Go telemetry agent processing 50k events/min in <35 MB RAM.",
      ],
    },
  ],
  skillGroups: [
    { id: "sk-1", label: "Languages", items: ["Go", "TypeScript", "Python", "SQL"] },
    { id: "sk-2", label: "Platform", items: ["PostgreSQL", "Docker", "GitHub Actions", "React", "Next.js"] },
  ],
  education: [
    { id: "edu-1", degree: "B.Tech in Computer Science", school: "University Name", year: "2020" },
  ],
  certifications: [],
  languages: ["English"],
};

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-[12px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

function modelToPlainText(m: ResumeDocumentModel): string {
  const parts = [
    m.fullName,
    m.headline,
    m.contactLine,
    "",
    "SUMMARY",
    m.summary,
    "",
    "EXPERIENCE",
    ...m.experience.flatMap((e) => [
      `${e.role} — ${e.company} (${[e.location, e.dates].filter(Boolean).join(" · ")})`,
      ...e.bullets.map((b) => `- ${b}`),
    ]),
    "",
    "PROJECTS",
    ...m.projects.flatMap((p) => [`${p.name} ${p.link ? `(${p.link})` : ""}`, ...p.bullets.map((b) => `- ${b}`)]),
    "",
    "SKILLS",
    ...m.skillGroups.map((g) => `${g.label}: ${g.items.join(", ")}`),
    "",
    "EDUCATION",
    ...m.education.map((e) => [e.degree, e.school, e.year].filter(Boolean).join(" — ")),
  ];
  if (m.certifications.length > 0) parts.push("", "CERTIFICATIONS", m.certifications.join(" · "));
  if (m.languages.length > 0) parts.push("", "LANGUAGES", m.languages.join(" · "));
  return parts.join("\n");
}

export function ResumeStudio() {
  const [versions, setVersions] = useState<ResumeDocumentModel[]>([INITIAL_MODEL]);
  const [activeId, setActiveId] = useState<string>(INITIAL_MODEL.id);
  const [template, setTemplate] = useState<TemplateId>("modern");
  const [accent, setAccent] = useState<string>("#163a2e");
  const [pageSize, setPageSize] = useState<"letter" | "a4">("letter");
  const [density, setDensity] = useState<"compact" | "regular" | "roomy">("regular");
  const [sectionOrder, setSectionOrder] = useState<SectionKey[]>([
    "summary", "experience", "projects", "skills", "education", "certifications", "languages",
  ]);
  const [hiddenSections, setHiddenSections] = useState<Record<string, boolean>>({});
  const [showVerbs, setShowVerbs] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(VERSIONS_KEY);
      if (raw) {
        const list = JSON.parse(raw) as ResumeDocumentModel[];
        if (Array.isArray(list) && list.length > 0) {
          setVersions(list);
          const storedActive = localStorage.getItem(ACTIVE_KEY);
          if (storedActive && list.some((v) => v.id === storedActive)) setActiveId(storedActive);
          else if (list[0]) setActiveId(list[0].id);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const resume: ResumeDocumentModel = versions.find((v) => v.id === activeId) ?? versions[0] ?? INITIAL_MODEL;

  function persistVersions(next: ResumeDocumentModel[], nextActive = activeId) {
    setVersions(next);
    setActiveId(nextActive);
    try {
      localStorage.setItem(VERSIONS_KEY, JSON.stringify(next));
      localStorage.setItem(ACTIVE_KEY, nextActive);
      const current = next.find((v) => v.id === nextActive);
      if (current) localStorage.setItem("cp_resume_draft", modelToPlainText(current));
    } catch {
      // ignore
    }
  }

  function updateCurrent(updater: (prev: ResumeDocumentModel) => ResumeDocumentModel) {
    const next = versions.map((v) => (v.id === resume.id ? updater(v) : v));
    persistVersions(next, resume.id);
  }

  function duplicateVersion() {
    const copy: ResumeDocumentModel = {
      ...JSON.parse(JSON.stringify(resume)) as ResumeDocumentModel,
      id: `ver-${Date.now()}`,
      versionName: `${resume.versionName} (Copy)`,
    };
    persistVersions([...versions, copy], copy.id);
    setMessage(`Duplicated into "${copy.versionName}".`);
  }

  function deleteVersion() {
    if (versions.length <= 1) return;
    const remaining = versions.filter((v) => v.id !== resume.id);
    if (remaining[0]) persistVersions(remaining, remaining[0].id);
  }

  function moveSection(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= sectionOrder.length) return;
    const next = [...sectionOrder];
    const a = next[index];
    const b = next[target];
    if (!a || !b) return;
    next[index] = b;
    next[target] = a;
    setSectionOrder(next);
  }

  // Live compact hygiene check (100% browser-side, zero server call).
  const hygiene = useMemo(() => {
    const text = modelToPlainText(resume);
    const words = text.split(/\s+/).filter(Boolean).length;
    const hasEmail = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(resume.contactLine);
    const metricMatches = text.match(/\b\d+%|\$\d+|\b\d+(?:\.\d+)?\s*(k|ms|x|users|requests|hours|days|events)\b/gi) ?? [];
    const passive = resume.experience
      .flatMap((e) => e.bullets)
      .filter((b) => /^(responsible for|helped with|worked on|assisted with)\b/i.test(b.trim())).length;
    const likelyTwoPage = words > 540;
    return { words, hasEmail, metrics: metricMatches.length, passive, likelyTwoPage };
  }, [resume]);

  async function handleFileImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resumes/parse", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not parse file.");
        return;
      }
      const parsed = data.structured as StructuredResume;
      updateCurrent((prev) => ({
        ...prev,
        contactLine: parsed.contactLine || prev.contactLine,
        summary: parsed.summary || prev.summary,
        skillGroups: parsed.skills.length
          ? [{ id: `sk-${Date.now()}`, label: "Core Skills", items: parsed.skills }]
          : prev.skillGroups,
        experience: parsed.bullets.length
          ? [
              {
                id: `exp-${Date.now()}`,
                role: "Imported Experience",
                company: "",
                location: "",
                dates: "",
                bullets: parsed.bullets.map((b) => b.text),
              },
            ]
          : prev.experience,
        education: parsed.education.length
          ? parsed.education.map((line, i) => ({ id: `edu-${i}`, degree: line, school: "", year: "" }))
          : prev.education,
      }));
      setMessage(`Imported ${file.name}. Edit details and choose a template.`);
    } catch {
      setError("Network error while importing file.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleDocxExport() {
    setExporting(true);
    setError(null);
    try {
      const blob = await exportResumeDocxInBrowser(resume, pageSize);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${resume.versionName.toLowerCase().replace(/[^a-z0-9-_]+/g, "-") || "resume"}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Exported .docx directly in your browser (zero server compute).");
    } catch {
      setError("Could not generate DOCX in browser.");
    } finally {
      setExporting(false);
    }
  }

  function exportJsonBackup() {
    const blob = new Blob([JSON.stringify(resume, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${resume.versionName.toLowerCase().replace(/[^a-z0-9-_]+/g, "-") || "resume"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importJsonBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as ResumeDocumentModel;
      if (!parsed.fullName || !Array.isArray(parsed.experience)) {
        setError("Invalid resume JSON backup file.");
        return;
      }
      const nextItem = { ...parsed, id: `ver-${Date.now()}` };
      persistVersions([...versions, nextItem], nextItem.id);
      setMessage(`Restored "${nextItem.versionName}" from JSON.`);
    } catch {
      setError("Could not read JSON file.");
    } finally {
      event.target.value = "";
    }
  }

  async function copyPlainText() {
    try {
      await navigator.clipboard.writeText(modelToPlainText(resume));
      setMessage("Copied plain ATS text to clipboard.");
    } catch {
      setError("Clipboard permission denied.");
    }
  }

  async function saveCloud() {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const rawText = modelToPlainText(resume);
      const res = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: resume.versionName, rawText, isPrimary: true }),
      });
      if (!res.ok) {
        setMessage(
          res.status === 401
            ? "Autosaved in browser storage. Sign in under Account to sync across devices."
            : "Saved locally in browser.",
        );
        return;
      }
      setMessage("Synced compact JSON draft to your PostgreSQL account.");
    } catch {
      setMessage("Saved locally in browser.");
    } finally {
      setSaving(false);
    }
  }

  const fontSizeClass =
    density === "compact" ? "text-[11px] leading-[1.38]" : density === "roomy" ? "text-[13px] leading-[1.58]" : "text-[12px] leading-[1.48]";
  const isCentered = template === "classic" || template === "harvard";
  const orderedVisible = sectionOrder.filter((key) => !hiddenSections[key]);

  function renderSection(key: SectionKey) {
    const headingStyle =
      template === "editorial"
        ? "font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
        : template === "harvard"
          ? "border-b border-[#111110] pb-0.5 text-[11px] font-bold uppercase tracking-wider"
          : "border-b pb-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest";

    switch (key) {
      case "summary":
        if (!resume.summary.trim()) return null;
        return (
          <section key={key} className="mt-4">
            <h3 className={headingStyle} style={{ color: accent, borderColor: template === "harvard" ? "#111110" : "#e2e1dc" }}>
              Summary
            </h3>
            <p className={`mt-1.5 text-[#2a2a28] ${fontSizeClass}`}>{resume.summary}</p>
          </section>
        );
      case "experience":
        if (resume.experience.length === 0) return null;
        return (
          <section key={key} className="mt-4">
            <h3 className={headingStyle} style={{ color: accent, borderColor: template === "harvard" ? "#111110" : "#e2e1dc" }}>
              {template === "sales" ? "Track Record & Revenue Impact" : "Experience"}
            </h3>
            <div className="mt-2 space-y-3">
              {resume.experience.map((exp) => (
                <div key={exp.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-[12.5px] font-semibold text-[#111110]">
                      {exp.role}
                      {exp.company && <span className="font-normal text-[#5c5c57]"> · {exp.company}</span>}
                    </p>
                    <p className="font-mono text-[10px] text-[#5c5c57]">
                      {[exp.location, exp.dates].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <ul className={`mt-1 list-disc space-y-1 pl-4 text-[#2a2a28] ${fontSizeClass}`}>
                    {exp.bullets.filter((b) => b.trim()).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      case "projects":
        if (resume.projects.length === 0) return null;
        return (
          <section key={key} className="mt-4">
            <h3 className={headingStyle} style={{ color: accent, borderColor: template === "harvard" ? "#111110" : "#e2e1dc" }}>
              Projects
            </h3>
            <div className="mt-2 space-y-2.5">
              {resume.projects.map((proj) => (
                <div key={proj.id}>
                  <p className="text-[12.5px] font-semibold text-[#111110]">
                    {proj.name}
                    {proj.link && <span className="ml-2 font-mono text-[10px] font-normal text-[#5c5c57]">{proj.link}</span>}
                  </p>
                  <ul className={`mt-1 list-disc space-y-1 pl-4 text-[#2a2a28] ${fontSizeClass}`}>
                    {proj.bullets.filter((b) => b.trim()).map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      case "skills":
        if (resume.skillGroups.length === 0) return null;
        return (
          <section key={key} className="mt-4">
            <h3 className={headingStyle} style={{ color: accent, borderColor: template === "harvard" ? "#111110" : "#e2e1dc" }}>
              Technical &amp; Core Skills
            </h3>
            <div className={`mt-1.5 space-y-1 text-[#2a2a28] ${fontSizeClass}`}>
              {resume.skillGroups.map((grp) => (
                <p key={grp.id}>
                  <strong className="text-[#111110]">{grp.label}:</strong> {grp.items.join(" · ")}
                </p>
              ))}
            </div>
          </section>
        );
      case "education":
        if (resume.education.length === 0) return null;
        return (
          <section key={key} className="mt-4">
            <h3 className={headingStyle} style={{ color: accent, borderColor: template === "harvard" ? "#111110" : "#e2e1dc" }}>
              Education
            </h3>
            <div className={`mt-1.5 space-y-1 text-[#2a2a28] ${fontSizeClass}`}>
              {resume.education.map((edu) => (
                <div key={edu.id} className="flex flex-wrap justify-between gap-2">
                  <span>
                    <strong className="text-[#111110]">{edu.degree}</strong>
                    {edu.school && ` — ${edu.school}`}
                  </span>
                  <span className="font-mono text-[10px] text-[#5c5c57]">{edu.year}</span>
                </div>
              ))}
            </div>
          </section>
        );
      case "certifications":
        if (resume.certifications.filter(Boolean).length === 0) return null;
        return (
          <section key={key} className="mt-4">
            <h3 className={headingStyle} style={{ color: accent, borderColor: template === "harvard" ? "#111110" : "#e2e1dc" }}>
              Certifications
            </h3>
            <p className={`mt-1.5 text-[#2a2a28] ${fontSizeClass}`}>{resume.certifications.filter(Boolean).join(" · ")}</p>
          </section>
        );
      case "languages":
        if (resume.languages.filter(Boolean).length === 0) return null;
        return (
          <section key={key} className="mt-4">
            <h3 className={headingStyle} style={{ color: accent, borderColor: template === "harvard" ? "#111110" : "#e2e1dc" }}>
              Languages
            </h3>
            <p className={`mt-1.5 text-[#2a2a28] ${fontSizeClass}`}>{resume.languages.filter(Boolean).join(" · ")}</p>
          </section>
        );
    }
  }

  return (
    <div className="space-y-5">
      {/* Top toolbar: versions + hygiene pill + client exports */}
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-3.5 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={resume.id}
            onChange={(e) => {
              setActiveId(e.target.value);
              try { localStorage.setItem(ACTIVE_KEY, e.target.value); } catch { /* ignore */ }
            }}
            className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs font-medium text-[#111110]"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>{v.versionName}</option>
            ))}
          </select>
          <button type="button" onClick={duplicateVersion} className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
            + Duplicate
          </button>
          {versions.length > 1 && (
            <button type="button" onClick={deleteVersion} className="rounded-md px-2 py-1.5 text-xs text-rose-700 hover:bg-rose-50">
              Delete
            </button>
          )}
          <span className="ml-1 rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1 font-mono text-[10px] text-[#5c5c57] tabular-nums">
            {hygiene.words}w · {hygiene.metrics} metrics
            {hygiene.passive > 0 ? ` · ${hygiene.passive} passive` : ""}
            {hygiene.likelyTwoPage ? " · ~2 pages" : " · 1 page"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#111110] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28]">
            <UploadCloud className="h-3.5 w-3.5" />
            {uploading ? "Parsing..." : "Import PDF/DOCX"}
            <input type="file" accept=".pdf,.docx,.txt,.md" onChange={handleFileImport} className="sr-only" />
          </label>
          <button type="button" onClick={() => void handleDocxExport()} disabled={exporting} className="inline-flex items-center gap-1 rounded-md bg-[#163a2e] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60">
            <Download className="h-3.5 w-3.5" />
            DOCX
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
            <Printer className="h-3.5 w-3.5" />
            PDF
          </button>
          <button type="button" onClick={() => void copyPlainText()} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2 py-1.5 text-xs text-[#5c5c57] hover:text-[#111110]" title="Copy plain text">
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={exportJsonBackup} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2 py-1.5 text-xs text-[#5c5c57] hover:text-[#111110]" title="Export JSON backup">
            <FileJson className="h-3.5 w-3.5" />
          </button>
          <input ref={jsonInputRef} type="file" accept=".json" onChange={(e) => void importJsonBackup(e)} className="sr-only" />
          <button type="button" onClick={() => jsonInputRef.current?.click()} className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1.5 text-[11px] text-[#5c5c57] hover:text-[#111110]">
            Restore
          </button>
          <button type="button" onClick={() => void saveCloud()} disabled={saving} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
            <Save className="h-3.5 w-3.5" />
            Sync
          </button>
        </div>
      </div>

      {message && <p className="text-xs font-medium text-[#163a2e] print:hidden">{message}</p>}
      {error && <p className="text-xs font-medium text-rose-700 print:hidden">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Editor */}
        <div className="space-y-4 print:hidden lg:col-span-6">
          {/* 8 Templates + Format Controls */}
          <div className="panel space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                8 ATS-Safe Templates (100% browser-rendered)
              </span>
              <div className="flex items-center gap-2">
                {ACCENTS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setAccent(a.hex)}
                    title={a.label}
                    className={`h-4 w-4 rounded-full border ${accent === a.hex ? "ring-2 ring-[#111110] ring-offset-1" : "border-[#cfcec6]"}`}
                    style={{ background: a.hex }}
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplate(t.id)}
                  className={`rounded-md border p-2 text-left transition ${
                    template === t.id ? "border-[#163a2e] bg-[#eef3f0]" : "border-[#e2e1dc] bg-[#fafaf8] hover:border-[#cfcec6]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-[#111110]">{t.name}</span>
                    <span className="font-mono text-[9px] text-[#5c5c57]">{t.tag}</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e1dc] pt-2.5 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="text-[#5c5c57]">Page:</span>
                {(["letter", "a4"] as const).map((p) => (
                  <button key={p} type="button" onClick={() => setPageSize(p)} className={`rounded border px-2 py-0.5 uppercase ${pageSize === p ? "border-[#163a2e] bg-[#eef3f0] font-semibold text-[#163a2e]" : "border-[#e2e1dc] text-[#5c5c57]"}`}>
                    {p}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[#5c5c57]">Spacing:</span>
                {(["compact", "regular", "roomy"] as const).map((d) => (
                  <button key={d} type="button" onClick={() => setDensity(d)} className={`rounded border px-2 py-0.5 capitalize ${density === d ? "border-[#163a2e] bg-[#eef3f0] font-semibold text-[#163a2e]" : "border-[#e2e1dc] text-[#5c5c57]"}`}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section Order & Visibility */}
          <div className="panel p-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              Section order &amp; visibility
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {sectionOrder.map((key, idx) => {
                const hidden = Boolean(hiddenSections[key]);
                return (
                  <div key={key} className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] capitalize ${hidden ? "border-dashed border-[#cfcec6] text-[#8c8c85]" : "border-[#e2e1dc] bg-[#fafaf8] text-[#111110]"}`}>
                    <button type="button" onClick={() => moveSection(idx, -1)} disabled={idx === 0} className="disabled:opacity-30" title="Move up"><ArrowUp className="h-3 w-3" /></button>
                    <span>{key}</span>
                    <button type="button" onClick={() => moveSection(idx, 1)} disabled={idx === sectionOrder.length - 1} className="disabled:opacity-30" title="Move down"><ArrowDown className="h-3 w-3" /></button>
                    <button type="button" onClick={() => setHiddenSections((p) => ({ ...p, [key]: !p[key] }))} title="Toggle visibility">
                      {hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Header fields */}
          <div className="panel space-y-2.5 p-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={resume.versionName} onChange={(e) => updateCurrent((p) => ({ ...p, versionName: e.target.value }))} placeholder="Version name" className={INPUT_CLS} />
              <input value={resume.fullName} onChange={(e) => updateCurrent((p) => ({ ...p, fullName: e.target.value }))} placeholder="Full name" className={INPUT_CLS} />
            </div>
            <input value={resume.headline} onChange={(e) => updateCurrent((p) => ({ ...p, headline: e.target.value }))} placeholder="Target headline" className={INPUT_CLS} />
            <input value={resume.contactLine} onChange={(e) => updateCurrent((p) => ({ ...p, contactLine: e.target.value }))} placeholder="Email · Phone · Location · Links" className={INPUT_CLS} />
            <textarea rows={2} value={resume.summary} onChange={(e) => updateCurrent((p) => ({ ...p, summary: e.target.value }))} placeholder="Concise summary..." className={INPUT_CLS} />
          </div>

          {/* Experience */}
          <div className="panel space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">Experience</span>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setShowVerbs((v) => !v)} className="text-[11px] text-[#5c5c57] underline">
                  {showVerbs ? "Hide verbs" : "Action verbs"}
                </button>
                <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: [...p.experience, { id: `exp-${Date.now()}`, role: "Role Title", company: "Company", location: "", dates: "2024 – Present", bullets: [""] }] }))} className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e]">
                  <Plus className="h-3.5 w-3.5" /> Add role
                </button>
              </div>
            </div>
            {showVerbs && (
              <div className="flex flex-wrap gap-1 rounded border border-[#e2e1dc] bg-[#fafaf8] p-2">
                {ACTION_VERBS.map((v) => (
                  <span key={v} className="rounded border border-[#e2e1dc] bg-white px-1.5 py-0.5 text-[10px] text-[#111110]">{v}</span>
                ))}
              </div>
            )}
            {resume.experience.map((exp, ei) => (
              <div key={exp.id} className="space-y-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3">
                <div className="grid gap-1.5 sm:grid-cols-2">
                  <input value={exp.role} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, role: e.target.value } : x)) }))} placeholder="Role" className={INPUT_CLS} />
                  <input value={exp.company} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, company: e.target.value } : x)) }))} placeholder="Company" className={INPUT_CLS} />
                  <input value={exp.location} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, location: e.target.value } : x)) }))} placeholder="Location" className={INPUT_CLS} />
                  <input value={exp.dates} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, dates: e.target.value } : x)) }))} placeholder="Dates" className={INPUT_CLS} />
                </div>
                {exp.bullets.map((b, bi) => (
                  <div key={bi} className="flex gap-1.5">
                    <textarea rows={2} value={b} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, bullets: x.bullets.map((old, j) => (j === bi ? e.target.value : old)) } : x)) }))} placeholder="Impact bullet with real metric..." className={INPUT_CLS} />
                    <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, bullets: x.bullets.filter((_, j) => j !== bi) } : x)) }))} className="self-start p-1 text-[#8c8c85] hover:text-rose-700">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <div className="flex justify-between text-[11px]">
                  <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, bullets: [...x.bullets, ""] } : x)) }))} className="font-medium text-[#163a2e]">+ Add bullet</button>
                  <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== ei) }))} className="text-rose-700">Remove role</button>
                </div>
              </div>
            ))}
          </div>

          {/* Skills, Education, Certs, Languages */}
          <div className="panel space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">Skills, Projects &amp; Education</span>
              <button type="button" onClick={() => updateCurrent((p) => ({ ...p, skillGroups: [...p.skillGroups, { id: `sk-${Date.now()}`, label: "Group", items: [] }] }))} className="text-xs font-medium text-[#163a2e]">+ Skill group</button>
            </div>
            {resume.skillGroups.map((g, gi) => (
              <div key={g.id} className="grid gap-1.5 sm:grid-cols-12">
                <input value={g.label} onChange={(e) => updateCurrent((p) => ({ ...p, skillGroups: p.skillGroups.map((x, i) => (i === gi ? { ...x, label: e.target.value } : x)) }))} placeholder="Label" className={`${INPUT_CLS} sm:col-span-4`} />
                <input value={g.items.join(", ")} onChange={(e) => updateCurrent((p) => ({ ...p, skillGroups: p.skillGroups.map((x, i) => (i === gi ? { ...x, items: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : x)) }))} placeholder="Comma-separated skills" className={`${INPUT_CLS} sm:col-span-8`} />
              </div>
            ))}
            {resume.education.map((edu, ei) => (
              <div key={edu.id} className="grid gap-1.5 sm:grid-cols-12">
                <input value={edu.degree} onChange={(e) => updateCurrent((p) => ({ ...p, education: p.education.map((x, i) => (i === ei ? { ...x, degree: e.target.value } : x)) }))} placeholder="Degree" className={`${INPUT_CLS} sm:col-span-5`} />
                <input value={edu.school} onChange={(e) => updateCurrent((p) => ({ ...p, education: p.education.map((x, i) => (i === ei ? { ...x, school: e.target.value } : x)) }))} placeholder="Institution" className={`${INPUT_CLS} sm:col-span-5`} />
                <input value={edu.year} onChange={(e) => updateCurrent((p) => ({ ...p, education: p.education.map((x, i) => (i === ei ? { ...x, year: e.target.value } : x)) }))} placeholder="Year" className={`${INPUT_CLS} sm:col-span-2`} />
              </div>
            ))}
            <div className="grid gap-2 sm:grid-cols-2">
              <input value={resume.certifications.join(", ")} onChange={(e) => updateCurrent((p) => ({ ...p, certifications: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }))} placeholder="Certifications (comma-separated)" className={INPUT_CLS} />
              <input value={resume.languages.join(", ")} onChange={(e) => updateCurrent((p) => ({ ...p, languages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }))} placeholder="Languages (comma-separated)" className={INPUT_CLS} />
            </div>
          </div>
        </div>

        {/* Right Live Sheet Preview */}
        <div className="lg:col-span-6">
          <div
            className={`resume-sheet sticky top-20 p-7 print:static print:p-0 ${
              template === "classic" || template === "harvard" ? "font-serif" : "font-sans"
            } ${pageSize === "a4" ? "aspect-[210/297]" : "aspect-[8.5/11]"}`}
          >
            <div className="mb-3 flex items-center justify-between border-b border-dashed border-[#e2e1dc] pb-2 font-mono text-[10px] uppercase tracking-wider text-[#8c8c85] print:hidden">
              <span className="inline-flex items-center gap-1">
                <FileText className="h-3 w-3" /> {template} · {pageSize.toUpperCase()}
              </span>
              <span>Vector PDF / client DOCX</span>
            </div>

            <header
              className={`pb-3 ${isCentered ? "text-center" : ""} ${
                template === "executive" ? "border-b border-[#cfcec6]" : "border-b-2"
              }`}
              style={{ borderColor: template === "executive" ? "#cfcec6" : accent }}
            >
              <h2 className={`${template === "editorial" ? "font-serif text-3xl" : "text-xl font-bold"} tracking-tight text-[#111110]`}>
                {resume.fullName || "Your Name"}
              </h2>
              {resume.headline && (
                <p className="mt-0.5 text-[12px] font-medium" style={{ color: accent }}>
                  {resume.headline}
                </p>
              )}
              <p className="mt-1 font-mono text-[10px] text-[#5c5c57]">{resume.contactLine}</p>
            </header>

            {template === "twocol" ? (
              <div className="grid grid-cols-12 gap-5">
                <div className="col-span-8">
                  {orderedVisible.filter((k) => ["summary", "experience", "projects"].includes(k)).map((k) => renderSection(k))}
                </div>
                <div className="col-span-4 border-l border-[#e2e1dc] pl-4">
                  {orderedVisible.filter((k) => !["summary", "experience", "projects"].includes(k)).map((k) => renderSection(k))}
                </div>
              </div>
            ) : (
              <div>{orderedVisible.map((k) => renderSection(k))}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
