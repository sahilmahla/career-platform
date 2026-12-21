"use client";

import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  LayoutTemplate,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  UploadCloud,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { exportResumeDocxInBrowser, type ResumeDocumentModel } from "@/modules/resumes/client-docx";
import type { StructuredResume } from "@/modules/resumes/parser";
import {
  getTemplateById,
  RESUME_TEMPLATES,
  TEMPLATE_CATEGORY_LABELS,
  type ResumeTemplateSpec,
  type TemplateCategory,
} from "@/modules/resumes/templates";

type SectionKey = "summary" | "experience" | "projects" | "skills" | "education" | "certifications" | "languages";
type AccordionKey = "header" | "experience" | "projects" | "skills" | "education" | "extras" | "layout";

const ACCENTS = [
  { id: "forest", label: "Forest", hex: "#163a2e" },
  { id: "ink", label: "Ink", hex: "#111110" },
  { id: "navy", label: "Navy", hex: "#1e3a5f" },
  { id: "teal", label: "Slate Teal", hex: "#0f4c5c" },
  { id: "burgundy", label: "Burgundy", hex: "#6b1f2a" },
  { id: "charcoal", label: "Charcoal", hex: "#334155" },
];

const ACTION_VERBS = [
  "Architected", "Automated", "Built", "Consolidated", "Cut", "Delivered", "Designed",
  "Eliminated", "Grew", "Launched", "Led", "Lowered", "Migrated", "Optimized",
  "Owned", "Reduced", "Refactored", "Scaled", "Shipped", "Streamlined",
];

const VERSIONS_KEY = "cp_resume_studio_v3_versions";
const ACTIVE_KEY = "cp_resume_studio_v3_active";
const TEMPLATE_KEY = "cp_resume_studio_v4_template";

const PAGE_DIMS = {
  letter: { widthPx: 816, heightPx: 1056 },
  a4: { widthPx: 794, heightPx: 1123 },
};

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
      bullets: ["Authored a lightweight Go telemetry agent processing 50k events/min in <35 MB RAM."],
    },
  ],
  skillGroups: [
    { id: "sk-1", label: "Languages", items: ["Go", "TypeScript", "Python", "SQL"] },
    { id: "sk-2", label: "Platform", items: ["PostgreSQL", "Docker", "GitHub Actions", "React", "Next.js"] },
  ],
  education: [{ id: "edu-1", degree: "B.Tech in Computer Science", school: "University Name", year: "2020" }],
  certifications: [],
  languages: ["English"],
};

const INPUT_CLS =
  "w-full min-w-0 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-[12px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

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

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "CV";
}

function TemplateMiniWireframe({ tpl }: { tpl: ResumeTemplateSpec }) {
  const accent = tpl.defaultAccent;
  const isSidebarLeft = tpl.layout === "sidebar-left";
  const isSidebarRight = tpl.layout === "sidebar-right";
  const isBand = tpl.headerStyle === "band";
  const isCenter = tpl.headerStyle === "center";

  return (
    <div className="flex h-28 w-full flex-col overflow-hidden rounded-[4px] border border-[#d5d4cc] bg-white p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Mini header */}
      <div
        className={`mb-2 rounded-[2px] ${isBand ? "p-1.5 text-white" : "pb-1.5 border-b"} ${isCenter ? "flex flex-col items-center" : ""}`}
        style={{
          background: isBand ? accent : "transparent",
          borderColor: isBand ? "transparent" : accent,
        }}
      >
        <div className="flex items-center gap-1">
          {tpl.headerStyle === "monogram" && (
            <span className="inline-block h-3 w-3 rounded-[2px]" style={{ background: accent }} />
          )}
          <div className="h-1.5 w-14 rounded-[1px]" style={{ background: isBand ? "#fff" : "#111110" }} />
        </div>
        <div className="mt-1 h-1 w-20 rounded-[1px]" style={{ background: isBand ? "rgba(255,255,255,0.65)" : "#a8a29e" }} />
      </div>

      {/* Mini body */}
      {isSidebarLeft || isSidebarRight ? (
        <div className="grid flex-1 grid-cols-12 gap-1.5">
          <div className={`${isSidebarLeft ? "col-span-4 border-r pr-1" : "col-span-8"} space-y-1.5 border-[#e2e1dc]`}>
            <div className="h-1 w-8 rounded-[1px]" style={{ background: accent }} />
            <div className="h-1 w-full rounded-[1px] bg-[#e2e1dc]" />
            <div className="h-1 w-4/5 rounded-[1px] bg-[#e2e1dc]" />
            <div className="mt-2 h-1 w-10 rounded-[1px]" style={{ background: accent }} />
            <div className="h-1 w-full rounded-[1px] bg-[#e2e1dc]" />
          </div>
          <div className={`${isSidebarLeft ? "col-span-8" : "col-span-4 border-l pl-1"} space-y-1.5 border-[#e2e1dc]`}>
            <div className="h-1 w-8 rounded-[1px]" style={{ background: accent }} />
            <div className="h-1 w-full rounded-[1px] bg-[#e2e1dc]" />
            <div className="h-1 w-3/4 rounded-[1px] bg-[#e2e1dc]" />
            <div className="h-1 w-2/3 rounded-[1px] bg-[#e2e1dc]" />
          </div>
        </div>
      ) : (
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center gap-1">
            <div className="h-1 w-10 rounded-[1px]" style={{ background: accent }} />
            {tpl.dividerStyle === "tinted-band" && <div className="h-1.5 flex-1 rounded-[1px] bg-[#f2f2ee]" />}
          </div>
          <div className="h-1 w-full rounded-[1px] bg-[#e2e1dc]" />
          <div className="h-1 w-11/12 rounded-[1px] bg-[#e2e1dc]" />
          <div className="mt-1.5 h-1 w-12 rounded-[1px]" style={{ background: accent }} />
          <div className="h-1 w-full rounded-[1px] bg-[#e2e1dc]" />
          <div className="h-1 w-5/6 rounded-[1px] bg-[#e2e1dc]" />
          <div className="h-1 w-4/6 rounded-[1px] bg-[#e2e1dc]" />
        </div>
      )}
    </div>
  );
}

export function ResumeStudio() {
  const { entitlements, openUpgradeModal } = useAuth();
  const [studioTab, setStudioTab] = useState<"editor" | "templates">("editor");
  const [versions, setVersions] = useState<ResumeDocumentModel[]>([INITIAL_MODEL]);
  const [activeId, setActiveId] = useState<string>(INITIAL_MODEL.id);
  const [templateId, setTemplateId] = useState<string>("modern-forest");
  const [accent, setAccent] = useState<string>("#163a2e");
  const [pageSize, setPageSize] = useState<"letter" | "a4">("letter");
  const [density, setDensity] = useState<"compact" | "regular" | "roomy">("regular");
  const [zoom, setZoom] = useState<number>(0.78);
  const [sectionOrder, setSectionOrder] = useState<SectionKey[]>([
    "summary", "experience", "projects", "skills", "education", "certifications", "languages",
  ]);
  const [hiddenSections, setHiddenSections] = useState<Record<string, boolean>>({});
  const [openAcc, setOpenAcc] = useState<Record<AccordionKey, boolean>>({
    header: true,
    experience: true,
    projects: false,
    skills: false,
    education: false,
    extras: false,
    layout: false,
  });
  const [showVerbs, setShowVerbs] = useState(false);

  // Template gallery filters
  const [tplCat, setTplCat] = useState<"all" | TemplateCategory>("all");
  const [tplQuery, setTplQuery] = useState("");

  // Measured paper height for dynamic page-break indicators (no fixed height clipping!)
  const sheetRef = useRef<HTMLDivElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const [sheetHeight, setSheetHeight] = useState<number>(PAGE_DIMS.letter.heightPx);

  const [past, setPast] = useState<ResumeDocumentModel[][]>([]);
  const [future, setFuture] = useState<ResumeDocumentModel[][]>([]);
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
      const urlTpl = new URLSearchParams(window.location.search).get("template");
      const savedTpl = urlTpl && RESUME_TEMPLATES.some((t) => t.id === urlTpl)
        ? urlTpl
        : localStorage.getItem(TEMPLATE_KEY);
      if (savedTpl && RESUME_TEMPLATES.some((t) => t.id === savedTpl)) {
        const found = getTemplateById(savedTpl);
        setTemplateId(found.id);
        setAccent(found.defaultAccent);
        setDensity(found.defaultDensity);
      }
    } catch {
      // ignore
    }
  }, []);

  // Auto-fit zoom cleanly to preview container width on mount & resize.
  useEffect(() => {
    const updateFit = () => {
      const el = previewWrapRef.current;
      if (!el) return;
      const available = el.clientWidth - 24;
      const target = PAGE_DIMS[pageSize].widthPx;
      if (available > 180 && available < target) {
        setZoom(Math.max(0.36, Math.min(0.95, Math.floor((available / target) * 100) / 100)));
      } else if (available >= target) {
        setZoom(0.86);
      }
    };
    updateFit();
    window.addEventListener("resize", updateFit);
    return () => window.removeEventListener("resize", updateFit);
  }, [pageSize, studioTab]);

  // Measure real rendered sheet height so page-break guides match reality exactly.
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSheetHeight(el.scrollHeight);
    });
    ro.observe(el);
    setSheetHeight(el.scrollHeight);
    return () => ro.disconnect();
  }, [versions, activeId, templateId, pageSize, density, sectionOrder, hiddenSections, studioTab]);

  const resume: ResumeDocumentModel = versions.find((v) => v.id === activeId) ?? versions[0] ?? INITIAL_MODEL;
  const tpl = getTemplateById(templateId);
  const pageDims = PAGE_DIMS[pageSize];
  const pageCount = Math.max(1, Math.ceil((sheetHeight - 8) / pageDims.heightPx));

  function applyTemplate(next: ResumeTemplateSpec) {
    const idx = RESUME_TEMPLATES.findIndex((t) => t.id === next.id);
    if (
      entitlements.resumeTemplatesFreeCount !== null &&
      idx >= entitlements.resumeTemplatesFreeCount
    ) {
      openUpgradeModal(
        `Free plan includes the first ${entitlements.resumeTemplatesFreeCount} core templates. Upgrade to unlock all ${RESUME_TEMPLATES.length} templates.`,
      );
      return;
    }
    setTemplateId(next.id);
    setAccent(next.defaultAccent);
    setDensity(next.defaultDensity);
    try { localStorage.setItem(TEMPLATE_KEY, next.id); } catch { /* ignore */ }
    setStudioTab("editor");
    setMessage(`Applied template: ${next.name}`);
  }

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
    setPast((p) => [...p.slice(-24), versions]);
    setFuture([]);
    const next = versions.map((v) => (v.id === resume.id ? updater(v) : v));
    persistVersions(next, resume.id);
  }

  function undo() {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    if (!prev) return;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [versions, ...f.slice(0, 24)]);
    persistVersions(prev, activeId);
  }

  function redo() {
    if (future.length === 0) return;
    const next = future[0];
    if (!next) return;
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-24), versions]);
    persistVersions(next, activeId);
  }

  function moveRole(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= resume.experience.length) return;
    updateCurrent((p) => {
      const copy = [...p.experience];
      const a = copy[index];
      const b = copy[target];
      if (!a || !b) return p;
      copy[index] = b;
      copy[target] = a;
      return { ...p, experience: copy };
    });
  }

  function duplicateVersion() {
    if (
      entitlements.resumeVersions !== null &&
      versions.length >= entitlements.resumeVersions
    ) {
      openUpgradeModal(
        `Free plan includes ${entitlements.resumeVersions} saved resume version. Upgrade for unlimited tailored versions.`,
      );
      return;
    }
    const copy: ResumeDocumentModel = {
      ...(JSON.parse(JSON.stringify(resume)) as ResumeDocumentModel),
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

  const toggleAcc = (key: AccordionKey) => setOpenAcc((p) => ({ ...p, [key]: !p[key] }));

  const hygiene = useMemo(() => {
    const text = modelToPlainText(resume);
    const words = text.split(/\s+/).filter(Boolean).length;
    const metricMatches = text.match(/\b\d+%|\$\d+|\b\d+(?:\.\d+)?\s*(k|ms|x|users|requests|hours|days|events)\b/gi) ?? [];
    const passive = resume.experience
      .flatMap((e) => e.bullets)
      .filter((b) => /^(responsible for|helped with|worked on|assisted with)\b/i.test(b.trim())).length;
    return { words, metrics: metricMatches.length, passive };
  }, [resume]);

  const filteredTemplates = useMemo(() => {
    const q = tplQuery.toLowerCase().trim();
    return RESUME_TEMPLATES.filter((t) => {
      if (tplCat !== "all" && t.category !== tplCat) return false;
      if (q && !`${t.name} ${t.note} ${t.category} ${t.layout}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tplCat, tplQuery]);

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
          ? [{
              id: `exp-${Date.now()}`,
              role: "Imported Experience",
              company: "",
              location: "",
              dates: "",
              bullets: parsed.bullets.map((b) => b.text),
            }]
          : prev.experience,
        education: parsed.education.length
          ? parsed.education.map((line, i) => ({ id: `edu-${i}`, degree: line, school: "", year: "" }))
          : prev.education,
      }));
      setMessage(`Imported ${file.name}.`);
    } catch {
      setError("Network error while importing file.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleDocxExport() {
    if (!entitlements.resumeDocxExport) {
      openUpgradeModal("DOCX export is included on Sprint, 90-Day Pass, and Pro Monthly plans.");
      return;
    }
    setExporting(true);
    setError(null);
    try {
      const blob = await exportResumeDocxInBrowser(resume, pageSize, accent);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${resume.versionName.toLowerCase().replace(/[^a-z0-9-_]+/g, "-") || "resume"}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Exported .docx directly in your browser.");
    } catch {
      setError("Could not generate DOCX.");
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
      setMessage(`Restored "${nextItem.versionName}".`);
    } catch {
      setError("Could not read JSON file.");
    } finally {
      event.target.value = "";
    }
  }

  async function copyPlainText() {
    try {
      await navigator.clipboard.writeText(modelToPlainText(resume));
      setMessage("Copied plain ATS text.");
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
      setMessage(
        res.ok
          ? "Synced to your PostgreSQL account."
          : res.status === 401
            ? "Saved in browser storage. Sign in to sync across devices."
            : "Saved locally in browser.",
      );
    } catch {
      setMessage("Saved locally in browser.");
    } finally {
      setSaving(false);
    }
  }

  // Font & divider style resolution driven by the active template spec
  const fontClass =
    tpl.fontPair === "classic-serif" || tpl.fontPair === "serif"
      ? "font-serif"
      : "font-sans";
  const bodySizeCls =
    density === "compact"
      ? "text-[11px] leading-[1.42]"
      : density === "roomy"
        ? "text-[13px] leading-[1.6]"
        : "text-[12px] leading-[1.5]";
  const sectionGapCls = density === "compact" ? "mt-3.5" : density === "roomy" ? "mt-6" : "mt-5";
  const orderedVisible = sectionOrder.filter((k) => !hiddenSections[k]);

  function renderHeading(label: string) {
    const isMono = tpl.fontPair === "mono-meta" || tpl.fontPair === "editorial-mix";
    const baseText = isMono
      ? "font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
      : "text-[11px] font-bold uppercase tracking-[0.12em]";

    switch (tpl.dividerStyle) {
      case "double":
        return <h3 className={`${baseText} border-b-[3px] border-double pb-1`} style={{ color: accent, borderColor: accent }}>{label}</h3>;
      case "accent-bar":
        return <h3 className={`${baseText} border-b-2 pb-1`} style={{ color: accent, borderColor: accent }}>{label}</h3>;
      case "left-bar":
        return <h3 className={`${baseText} border-l-[3px] pl-2`} style={{ color: accent, borderColor: accent }}>{label}</h3>;
      case "tinted-band":
        return <h3 className={`${baseText} rounded-[2px] bg-[#f2f2ee] px-2 py-1`} style={{ color: accent }}>{label}</h3>;
      case "underline-short":
        return (
          <div className="mb-1">
            <h3 className={baseText} style={{ color: accent }}>{label}</h3>
            <div className="mt-1 h-[2px] w-10" style={{ background: accent }} />
          </div>
        );
      case "caps-clean":
        return <h3 className={baseText} style={{ color: accent }}>{label}</h3>;
      default:
        return <h3 className={`${baseText} border-b border-[#d5d4cc] pb-1`} style={{ color: accent }}>{label}</h3>;
    }
  }

  function renderSection(key: SectionKey) {
    switch (key) {
      case "summary":
        if (!resume.summary.trim()) return null;
        return (
          <section key={key} className={`resume-entry ${sectionGapCls}`}>
            {renderHeading("Summary")}
            <p className={`mt-2 whitespace-pre-line text-[#2a2a28] ${bodySizeCls}`}>{resume.summary}</p>
          </section>
        );
      case "experience":
        if (resume.experience.length === 0) return null;
        return (
          <section key={key} className={sectionGapCls}>
            {renderHeading("Experience")}
            <div className={`mt-2.5 space-y-3.5 ${tpl.layout === "timeline" ? "border-l border-[#d5d4cc] pl-3.5" : ""}`}>
              {resume.experience.map((exp) => (
                <div key={exp.id} className="resume-entry relative">
                  {tpl.layout === "timeline" && (
                    <span className="absolute -left-[19px] top-1.5 h-2 w-2 rounded-full" style={{ background: accent }} />
                  )}
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="min-w-0 text-[13px] font-semibold text-[#111110]">
                      {exp.role}
                      {exp.company && <span className="font-normal text-[#5c5c57]"> · {exp.company}</span>}
                    </p>
                    <p className="shrink-0 font-mono text-[10px] text-[#5c5c57]">
                      {[exp.location, exp.dates].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <ul className={`mt-1.5 list-disc space-y-1 pl-4 text-[#2a2a28] ${bodySizeCls}`}>
                    {exp.bullets.filter((b) => b.trim()).map((b, i) => (
                      <li key={i} className="whitespace-pre-line">{b}</li>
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
          <section key={key} className={sectionGapCls}>
            {renderHeading("Projects")}
            <div className="mt-2.5 space-y-2.5">
              {resume.projects.map((proj) => (
                <div key={proj.id} className="resume-entry">
                  <p className="text-[12.5px] font-semibold text-[#111110]">
                    {proj.name}
                    {proj.link && <span className="ml-2 font-mono text-[10px] font-normal text-[#5c5c57]">{proj.link}</span>}
                  </p>
                  <ul className={`mt-1 list-disc space-y-1 pl-4 text-[#2a2a28] ${bodySizeCls}`}>
                    {proj.bullets.filter((b) => b.trim()).map((b, i) => (
                      <li key={i} className="whitespace-pre-line">{b}</li>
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
          <section key={key} className={`resume-entry ${sectionGapCls}`}>
            {renderHeading("Skills")}
            {tpl.skillDisplay === "pills" ? (
              <div className="mt-2 space-y-2">
                {resume.skillGroups.map((g) => (
                  <div key={g.id}>
                    <p className="text-[10.5px] font-semibold text-[#111110]">{g.label}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {g.items.map((item) => (
                        <span key={item} className="rounded-[3px] border border-[#d5d4cc] bg-[#fafaf8] px-1.5 py-0.5 text-[10.5px] text-[#2a2a28]">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : tpl.skillDisplay === "grid" ? (
              <div className={`mt-2 grid gap-2 sm:grid-cols-2 ${bodySizeCls}`}>
                {resume.skillGroups.map((g) => (
                  <div key={g.id} className="rounded-[3px] border border-[#e2e1dc] p-2">
                    <p className="font-mono text-[9.5px] font-semibold uppercase tracking-wider" style={{ color: accent }}>{g.label}</p>
                    <p className="mt-0.5 text-[#2a2a28]">{g.items.join(", ")}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className={`mt-2 space-y-1 text-[#2a2a28] ${bodySizeCls}`}>
                {resume.skillGroups.map((g) => (
                  <p key={g.id}>
                    <strong className="text-[#111110]">{g.label}:</strong>{" "}
                    {g.items.join(tpl.skillDisplay === "comma" ? ", " : " · ")}
                  </p>
                ))}
              </div>
            )}
          </section>
        );
      case "education":
        if (resume.education.length === 0) return null;
        return (
          <section key={key} className={`resume-entry ${sectionGapCls}`}>
            {renderHeading("Education")}
            <div className={`mt-2 space-y-1.5 text-[#2a2a28] ${bodySizeCls}`}>
              {resume.education.map((edu) => (
                <div key={edu.id} className="flex flex-wrap justify-between gap-x-3">
                  <span>
                    <strong className="text-[#111110]">{edu.degree}</strong>
                    {edu.school && ` — ${edu.school}`}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#5c5c57]">{edu.year}</span>
                </div>
              ))}
            </div>
          </section>
        );
      case "certifications":
        if (resume.certifications.filter(Boolean).length === 0) return null;
        return (
          <section key={key} className={`resume-entry ${sectionGapCls}`}>
            {renderHeading("Certifications")}
            <p className={`mt-2 text-[#2a2a28] ${bodySizeCls}`}>{resume.certifications.filter(Boolean).join(" · ")}</p>
          </section>
        );
      case "languages":
        if (resume.languages.filter(Boolean).length === 0) return null;
        return (
          <section key={key} className={`resume-entry ${sectionGapCls}`}>
            {renderHeading("Languages")}
            <p className={`mt-2 text-[#2a2a28] ${bodySizeCls}`}>{resume.languages.filter(Boolean).join(" · ")}</p>
          </section>
        );
    }
  }

  function renderHeader() {
    const isBand = tpl.headerStyle === "band";
    const isCenter = tpl.headerStyle === "center";
    const isSplit = tpl.headerStyle === "split";
    const isBoxed = tpl.headerStyle === "boxed";
    const isMonogram = tpl.headerStyle === "monogram";
    const isAccentLeft = tpl.headerStyle === "accent-left";

    const nameCls =
      tpl.fontPair === "editorial-mix"
        ? "font-serif text-[32px] leading-tight"
        : "text-[26px] font-bold leading-tight tracking-tight";

    if (isBand) {
      return (
        <header className="-mx-10 -mt-10 mb-5 px-10 py-6 text-white" style={{ background: accent }}>
          <h2 className={nameCls}>{resume.fullName || "Your Name"}</h2>
          {resume.headline && <p className="mt-1 text-[12.5px] opacity-90">{resume.headline}</p>}
          <p className="mt-2 font-mono text-[10.5px] opacity-80">{resume.contactLine}</p>
        </header>
      );
    }

    return (
      <header
        className={`pb-3.5 ${isCenter ? "text-center" : ""} ${isBoxed ? "rounded-[4px] border border-[#d5d4cc] bg-[#fafaf8] p-4" : "border-b-2"} ${isAccentLeft ? "border-b-0 border-l-4 pl-4" : ""}`}
        style={{ borderColor: isBoxed ? "#d5d4cc" : accent }}
      >
        <div className={`flex flex-wrap items-center gap-3 ${isCenter ? "justify-center" : isSplit ? "justify-between" : ""}`}>
          <div className={`flex items-center gap-3 ${isCenter ? "flex-col gap-1" : ""}`}>
            {isMonogram && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] font-serif text-lg font-semibold text-white" style={{ background: accent }}>
                {getInitials(resume.fullName)}
              </div>
            )}
            <div>
              <h2 className={`${nameCls} text-[#111110]`}>{resume.fullName || "Your Name"}</h2>
              {resume.headline && (
                <p className="mt-0.5 text-[12.5px] font-medium" style={{ color: accent }}>
                  {resume.headline}
                </p>
              )}
            </div>
          </div>
          {isSplit ? (
            <p className="max-w-[260px] text-right font-mono text-[10px] leading-relaxed text-[#5c5c57]">
              {resume.contactLine}
            </p>
          ) : null}
        </div>
        {!isSplit && <p className="mt-1.5 font-mono text-[10.5px] text-[#5c5c57]">{resume.contactLine}</p>}
      </header>
    );
  }

  return (
    <div className="space-y-4">
      {/* Studio Top Bar */}
      <div className="panel flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setStudioTab("editor")}
              className={`rounded-[4px] px-3 py-1 ${studioTab === "editor" ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setStudioTab("templates")}
              className={`inline-flex items-center gap-1 rounded-[4px] px-3 py-1 ${studioTab === "templates" ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
            >
              <LayoutTemplate className="h-3.5 w-3.5" />
              Templates ({RESUME_TEMPLATES.length})
            </button>
          </div>

          <select
            value={resume.id}
            onChange={(e) => {
              setActiveId(e.target.value);
              try { localStorage.setItem(ACTIVE_KEY, e.target.value); } catch { /* ignore */ }
            }}
            className="max-w-[160px] rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1 text-xs font-medium text-[#111110]"
          >
            {versions.map((v) => (
              <option key={v.id} value={v.id}>{v.versionName}</option>
            ))}
          </select>
          <button type="button" onClick={undo} disabled={past.length === 0} className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1 text-xs text-[#111110] disabled:opacity-40" title="Undo">
            ↶
          </button>
          <button type="button" onClick={redo} disabled={future.length === 0} className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1 text-xs text-[#111110] disabled:opacity-40" title="Redo">
            ↷
          </button>
          <button type="button" onClick={duplicateVersion} className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1 text-xs text-[#111110] hover:bg-[#f2f2ee]">
            + Copy
          </button>
          {versions.length > 1 && (
            <button type="button" onClick={deleteVersion} className="rounded-md px-2 py-1 text-xs text-rose-700 hover:bg-rose-50">
              Del
            </button>
          )}
          <span className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-0.5 font-mono text-[10px] text-[#5c5c57] tabular-nums">
            {hygiene.words}w · {hygiene.metrics} metrics · {pageCount} {pageCount === 1 ? "page" : "pages"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#111110] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#2a2a28]">
            <UploadCloud className="h-3.5 w-3.5" />
            {uploading ? "Parsing..." : "Import"}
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
          <button type="button" onClick={() => void copyPlainText()} className="rounded-md border border-[#e2e1dc] bg-white p-1.5 text-[#5c5c57] hover:text-[#111110]" title="Copy plain text">
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={exportJsonBackup} className="rounded-md border border-[#e2e1dc] bg-white p-1.5 text-[#5c5c57] hover:text-[#111110]" title="Export JSON">
            <FileJson className="h-3.5 w-3.5" />
          </button>
          <input ref={jsonInputRef} type="file" accept=".json" onChange={(e) => void importJsonBackup(e)} className="sr-only" />
          <button type="button" onClick={() => jsonInputRef.current?.click()} className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1 text-[11px] text-[#5c5c57] hover:text-[#111110]">
            JSON In
          </button>
          <button type="button" onClick={() => void saveCloud()} disabled={saving} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
            <Save className="h-3.5 w-3.5" />
            Sync
          </button>
        </div>
      </div>

      {message && <p className="text-xs font-medium text-[#163a2e] print:hidden">{message}</p>}
      {error && <p className="text-xs font-medium text-rose-700 print:hidden">{error}</p>}

      {/* Full 56-Template Gallery */}
      {studioTab === "templates" ? (
        <div className="panel space-y-5 p-5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl text-[#111110]">
                {RESUME_TEMPLATES.length} ATS-Safe Templates
              </h2>
              <p className="text-xs text-[#5c5c57]">
                All templates render real selectable text in linear DOM order — click any card to apply instantly.
              </p>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c8c85]" />
              <input
                value={tplQuery}
                onChange={(e) => setTplQuery(e.target.value)}
                placeholder="Search templates..."
                className="w-56 rounded-md border border-[#e2e1dc] bg-[#fafaf8] py-1.5 pl-8 pr-3 text-xs text-[#111110] outline-none focus:border-[#163a2e]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTplCat("all")}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium ${tplCat === "all" ? "border-[#163a2e] bg-[#163a2e] text-white" : "border-[#e2e1dc] bg-white text-[#5c5c57]"}`}
            >
              All ({RESUME_TEMPLATES.length})
            </button>
            {(Object.keys(TEMPLATE_CATEGORY_LABELS) as TemplateCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTplCat(cat)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium ${tplCat === cat ? "border-[#163a2e] bg-[#163a2e] text-white" : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"}`}
              >
                {TEMPLATE_CATEGORY_LABELS[cat]} (7)
              </button>
            ))}
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredTemplates.map((t) => {
              const active = t.id === templateId;
              const idx = RESUME_TEMPLATES.findIndex((x) => x.id === t.id);
              const locked =
                entitlements.resumeTemplatesFreeCount !== null &&
                idx >= entitlements.resumeTemplatesFreeCount;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTemplate(t)}
                  className={`group flex flex-col gap-2 rounded-[8px] border p-2.5 text-left transition ${
                    active ? "border-[#163a2e] bg-[#eef3f0]" : "border-[#e2e1dc] bg-[#fafaf8] hover:border-[#163a2e]/60 hover:bg-white"
                  }`}
                >
                  <TemplateMiniWireframe tpl={t} />
                  <div className="flex items-start justify-between gap-2 px-0.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#111110]">{t.name}</p>
                      <p className="truncate text-[11px] text-[#5c5c57]">{t.note}</p>
                    </div>
                    <span className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] font-medium ${locked ? "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]" : "border-[#e2e1dc] bg-white text-[#5c5c57]"}`}>
                      {locked ? "Pro" : t.tier}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* Split Independent Scrollable Studio Workspace */
        <div className="grid min-w-0 gap-5 lg:grid-cols-12 print:block">
          {/* Left Pane: Independently scrollable accordion editor */}
          <div className="min-w-0 space-y-2.5 lg:col-span-5 lg:h-[calc(100vh-150px)] lg:overflow-y-auto lg:pr-1 print:hidden">
            {/* Active template bar */}
            <div className="panel flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Active template</p>
                <p className="truncate text-xs font-semibold text-[#111110]">{tpl.name} · {TEMPLATE_CATEGORY_LABELS[tpl.category]}</p>
              </div>
              <button
                type="button"
                onClick={() => setStudioTab("templates")}
                className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1 text-xs font-medium text-[#163a2e] hover:bg-[#eef3f0]"
              >
                Browse 56 →
              </button>
            </div>

            {/* Accordion helper */}
            <Accordion title="Header & Summary" open={openAcc.header} onToggle={() => toggleAcc("header")}>
              <div className="grid gap-2 sm:grid-cols-2">
                <input value={resume.versionName} onChange={(e) => updateCurrent((p) => ({ ...p, versionName: e.target.value }))} placeholder="Version name" className={INPUT_CLS} />
                <input value={resume.fullName} onChange={(e) => updateCurrent((p) => ({ ...p, fullName: e.target.value }))} placeholder="Full name" className={INPUT_CLS} />
              </div>
              <input value={resume.headline} onChange={(e) => updateCurrent((p) => ({ ...p, headline: e.target.value }))} placeholder="Role headline" className={INPUT_CLS} />
              <input value={resume.contactLine} onChange={(e) => updateCurrent((p) => ({ ...p, contactLine: e.target.value }))} placeholder="Email · Phone · Location · Links" className={INPUT_CLS} />
              <textarea rows={3} value={resume.summary} onChange={(e) => updateCurrent((p) => ({ ...p, summary: e.target.value }))} placeholder="Professional summary..." className={INPUT_CLS} />
            </Accordion>

            <Accordion
              title={`Experience (${resume.experience.length})`}
              open={openAcc.experience}
              onToggle={() => toggleAcc("experience")}
            >
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => setShowVerbs((v) => !v)} className="text-[11px] text-[#5c5c57] underline">
                  {showVerbs ? "Hide action verbs" : "Action verb bank"}
                </button>
                <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: [...p.experience, { id: `exp-${Date.now()}`, role: "Role Title", company: "Company", location: "Remote", dates: "2024 – Present", bullets: [""] }] }))} className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e]">
                  <Plus className="h-3.5 w-3.5" /> Add role
                </button>
              </div>
              {showVerbs && (
                <div className="flex flex-wrap gap-1 rounded border border-[#e2e1dc] bg-[#fafaf8] p-2">
                  {ACTION_VERBS.map((v) => (
                    <span key={v} className="rounded border border-[#e2e1dc] bg-white px-1.5 py-0.5 text-[10px] text-[#111110]">{v}</span>
                  ))}
                </div>
              )}
              {resume.experience.map((exp, ei) => (
                <div key={exp.id} className="space-y-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-2.5">
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    <input value={exp.role} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, role: e.target.value } : x)) }))} placeholder="Role" className={INPUT_CLS} />
                    <input value={exp.company} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, company: e.target.value } : x)) }))} placeholder="Company" className={INPUT_CLS} />
                    <input value={exp.location} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, location: e.target.value } : x)) }))} placeholder="Location" className={INPUT_CLS} />
                    <input value={exp.dates} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, dates: e.target.value } : x)) }))} placeholder="Dates" className={INPUT_CLS} />
                  </div>
                  {exp.bullets.map((b, bi) => {
                    const isPassive = /^(responsible for|helped with|worked on|assisted with)\b/i.test(b.trim());
                    const hasNum = /\b\d+%|\$\d+|\b\d+(?:\.\d+)?\s*(k|ms|x|users|requests|hours|days|events)\b/i.test(b);
                    return (
                      <div key={bi} className="space-y-0.5">
                        <div className="flex gap-1">
                          <textarea rows={2} value={b} onChange={(e) => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, bullets: x.bullets.map((old, j) => (j === bi ? e.target.value : old)) } : x)) }))} placeholder="Impact bullet with real metric..." className={INPUT_CLS} />
                          <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, bullets: x.bullets.filter((_, j) => j !== bi) } : x)) }))} className="self-start p-1 text-[#8c8c85] hover:text-rose-700"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                        {(isPassive || (b.trim().length > 25 && !hasNum)) && (
                          <p className="pl-0.5 font-mono text-[9.5px] text-[#92400e]">
                            {isPassive ? "Passive opening — try a strong verb." : "Consider adding a real metric if truthful."}
                          </p>
                        )}
                      </div>
                    );
                  })}
                  <div className="flex items-center justify-between text-[11px]">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: p.experience.map((x, i) => (i === ei ? { ...x, bullets: [...x.bullets, ""] } : x)) }))} className="font-medium text-[#163a2e]">+ Add bullet</button>
                      <button type="button" onClick={() => moveRole(ei, -1)} disabled={ei === 0} className="text-[#5c5c57] disabled:opacity-30" title="Move role up">↑</button>
                      <button type="button" onClick={() => moveRole(ei, 1)} disabled={ei === resume.experience.length - 1} className="text-[#5c5c57] disabled:opacity-30" title="Move role down">↓</button>
                    </div>
                    <button type="button" onClick={() => updateCurrent((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== ei) }))} className="text-rose-700">Remove role</button>
                  </div>
                </div>
              ))}
            </Accordion>

            <Accordion title={`Projects (${resume.projects.length})`} open={openAcc.projects} onToggle={() => toggleAcc("projects")}>
              <button type="button" onClick={() => updateCurrent((p) => ({ ...p, projects: [...p.projects, { id: `proj-${Date.now()}`, name: "Project Name", link: "", bullets: [""] }] }))} className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e]">
                <Plus className="h-3.5 w-3.5" /> Add project
              </button>
              {resume.projects.map((proj, pi) => (
                <div key={proj.id} className="space-y-1.5 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-2.5">
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    <input value={proj.name} onChange={(e) => updateCurrent((p) => ({ ...p, projects: p.projects.map((x, i) => (i === pi ? { ...x, name: e.target.value } : x)) }))} placeholder="Project name" className={INPUT_CLS} />
                    <input value={proj.link} onChange={(e) => updateCurrent((p) => ({ ...p, projects: p.projects.map((x, i) => (i === pi ? { ...x, link: e.target.value } : x)) }))} placeholder="URL or GitHub" className={INPUT_CLS} />
                  </div>
                  {proj.bullets.map((b, bi) => (
                    <textarea key={bi} rows={2} value={b} onChange={(e) => updateCurrent((p) => ({ ...p, projects: p.projects.map((x, i) => (i === pi ? { ...x, bullets: x.bullets.map((old, j) => (j === bi ? e.target.value : old)) } : x)) }))} placeholder="Outcome & tech stack..." className={INPUT_CLS} />
                  ))}
                  <div className="flex justify-between text-[11px]">
                    <button type="button" onClick={() => updateCurrent((p) => ({ ...p, projects: p.projects.map((x, i) => (i === pi ? { ...x, bullets: [...x.bullets, ""] } : x)) }))} className="font-medium text-[#163a2e]">+ Bullet</button>
                    <button type="button" onClick={() => updateCurrent((p) => ({ ...p, projects: p.projects.filter((_, i) => i !== pi) }))} className="text-rose-700">Remove</button>
                  </div>
                </div>
              ))}
            </Accordion>

            <Accordion title={`Skills (${resume.skillGroups.length} groups)`} open={openAcc.skills} onToggle={() => toggleAcc("skills")}>
              <button type="button" onClick={() => updateCurrent((p) => ({ ...p, skillGroups: [...p.skillGroups, { id: `sk-${Date.now()}`, label: "Tools", items: [] }] }))} className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e]">
                <Plus className="h-3.5 w-3.5" /> Add skill group
              </button>
              {resume.skillGroups.map((g, gi) => (
                <div key={g.id} className="grid gap-1.5 sm:grid-cols-12">
                  <input value={g.label} onChange={(e) => updateCurrent((p) => ({ ...p, skillGroups: p.skillGroups.map((x, i) => (i === gi ? { ...x, label: e.target.value } : x)) }))} placeholder="Group" className={`${INPUT_CLS} sm:col-span-4`} />
                  <input value={g.items.join(", ")} onChange={(e) => updateCurrent((p) => ({ ...p, skillGroups: p.skillGroups.map((x, i) => (i === gi ? { ...x, items: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) } : x)) }))} placeholder="Comma-separated" className={`${INPUT_CLS} sm:col-span-7`} />
                  <button type="button" onClick={() => updateCurrent((p) => ({ ...p, skillGroups: p.skillGroups.filter((_, i) => i !== gi) }))} className="text-[#8c8c85] hover:text-rose-700 sm:col-span-1"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </Accordion>

            <Accordion title={`Education (${resume.education.length})`} open={openAcc.education} onToggle={() => toggleAcc("education")}>
              <button type="button" onClick={() => updateCurrent((p) => ({ ...p, education: [...p.education, { id: `edu-${Date.now()}`, degree: "", school: "", year: "" }] }))} className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e]">
                <Plus className="h-3.5 w-3.5" /> Add degree
              </button>
              {resume.education.map((edu, ei) => (
                <div key={edu.id} className="grid gap-1.5 sm:grid-cols-12">
                  <input value={edu.degree} onChange={(e) => updateCurrent((p) => ({ ...p, education: p.education.map((x, i) => (i === ei ? { ...x, degree: e.target.value } : x)) }))} placeholder="Degree" className={`${INPUT_CLS} sm:col-span-5`} />
                  <input value={edu.school} onChange={(e) => updateCurrent((p) => ({ ...p, education: p.education.map((x, i) => (i === ei ? { ...x, school: e.target.value } : x)) }))} placeholder="School" className={`${INPUT_CLS} sm:col-span-4`} />
                  <input value={edu.year} onChange={(e) => updateCurrent((p) => ({ ...p, education: p.education.map((x, i) => (i === ei ? { ...x, year: e.target.value } : x)) }))} placeholder="Year" className={`${INPUT_CLS} sm:col-span-2`} />
                  <button type="button" onClick={() => updateCurrent((p) => ({ ...p, education: p.education.filter((_, i) => i !== ei) }))} className="text-[#8c8c85] hover:text-rose-700 sm:col-span-1"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </Accordion>

            <Accordion title="Certifications & Languages" open={openAcc.extras} onToggle={() => toggleAcc("extras")}>
              <input value={resume.certifications.join(", ")} onChange={(e) => updateCurrent((p) => ({ ...p, certifications: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }))} placeholder="Certifications (comma-separated)" className={INPUT_CLS} />
              <input value={resume.languages.join(", ")} onChange={(e) => updateCurrent((p) => ({ ...p, languages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }))} placeholder="Languages (comma-separated)" className={INPUT_CLS} />
            </Accordion>

            <Accordion title="Layout, Accent & Section Order" open={openAcc.layout} onToggle={() => toggleAcc("layout")}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  {ACCENTS.map((a) => (
                    <button key={a.id} type="button" onClick={() => setAccent(a.hex)} title={a.label} className={`h-4 w-4 rounded-full border ${accent === a.hex ? "ring-2 ring-[#111110] ring-offset-1" : "border-[#cfcec6]"}`} style={{ background: a.hex }} />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {(["letter", "a4"] as const).map((p) => (
                    <button key={p} type="button" onClick={() => setPageSize(p)} className={`rounded border px-2 py-0.5 text-[11px] uppercase ${pageSize === p ? "border-[#163a2e] bg-[#eef3f0] font-semibold text-[#163a2e]" : "border-[#e2e1dc]"}`}>{p}</button>
                  ))}
                  {(["compact", "regular", "roomy"] as const).map((d) => (
                    <button key={d} type="button" onClick={() => setDensity(d)} className={`rounded border px-2 py-0.5 text-[11px] capitalize ${density === d ? "border-[#163a2e] bg-[#eef3f0] font-semibold text-[#163a2e]" : "border-[#e2e1dc]"}`}>{d}</button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sectionOrder.map((key, idx) => {
                  const hidden = Boolean(hiddenSections[key]);
                  return (
                    <div key={key} className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] capitalize ${hidden ? "border-dashed border-[#cfcec6] text-[#8c8c85]" : "border-[#e2e1dc] bg-[#fafaf8]"}`}>
                      <button type="button" onClick={() => moveSection(idx, -1)} disabled={idx === 0} className="disabled:opacity-30"><ArrowUp className="h-3 w-3" /></button>
                      <span>{key}</span>
                      <button type="button" onClick={() => moveSection(idx, 1)} disabled={idx === sectionOrder.length - 1} className="disabled:opacity-30"><ArrowDown className="h-3 w-3" /></button>
                      <button type="button" onClick={() => setHiddenSections((p) => ({ ...p, [key]: !p[key] }))}>{hidden ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                    </div>
                  );
                })}
              </div>
            </Accordion>
          </div>

          {/* Right Pane: Scrollable scaled paper viewport — ZERO clipping or spilling ever */}
          <div className="min-w-0 lg:col-span-7 print:w-full">
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-[#5c5c57] print:hidden">
              <span className="font-mono">
                {pageSize.toUpperCase()} ({pageDims.widthPx}×{pageDims.heightPx}) · {pageCount} {pageCount === 1 ? "page" : "pages"}
              </span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setZoom((z) => Math.max(0.36, Math.round((z - 0.1) * 100) / 100))} className="rounded border border-[#e2e1dc] bg-white p-1 hover:bg-[#f2f2ee]" title="Zoom out"><ZoomOut className="h-3.5 w-3.5" /></button>
                <span className="w-10 text-center font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
                <button type="button" onClick={() => setZoom((z) => Math.min(1.1, Math.round((z + 0.1) * 100) / 100))} className="rounded border border-[#e2e1dc] bg-white p-1 hover:bg-[#f2f2ee]" title="Zoom in"><ZoomIn className="h-3.5 w-3.5" /></button>
              </div>
            </div>

            <div
              ref={previewWrapRef}
              className="overflow-auto rounded-[10px] border border-[#e2e1dc] bg-[#ecebe5] p-2.5 sm:p-5 lg:h-[calc(100vh-185px)] print:h-auto print:overflow-visible print:border-0 print:bg-white print:p-0"
            >
              {/* Outer scaled bounding box preserves exact scroll height */}
              <div
                className="mx-auto print:m-0 print:!h-auto print:!w-full"
                style={{
                  width: `${Math.round(pageDims.widthPx * zoom)}px`,
                  height: `${Math.round(Math.max(sheetHeight, pageDims.heightPx) * zoom)}px`,
                }}
              >
                <div
                  ref={sheetRef}
                  className={`resume-sheet relative origin-top-left p-10 ${fontClass}`}
                  style={{
                    width: `${pageDims.widthPx}px`,
                    minHeight: `${pageDims.heightPx}px`,
                    transform: `scale(${zoom})`,
                  }}
                >
                  {renderHeader()}

                  {tpl.layout === "sidebar-left" ? (
                    <div className="grid grid-cols-12 gap-6">
                      <div className="col-span-4 border-r border-[#e2e1dc] pr-4">
                        {orderedVisible.filter((k) => ["summary", "skills", "education", "certifications", "languages"].includes(k)).map((k) => renderSection(k))}
                      </div>
                      <div className="col-span-8 min-w-0">
                        {orderedVisible.filter((k) => ["experience", "projects"].includes(k)).map((k) => renderSection(k))}
                      </div>
                    </div>
                  ) : tpl.layout === "sidebar-right" ? (
                    <div className="grid grid-cols-12 gap-6">
                      <div className="col-span-8 min-w-0">
                        {orderedVisible.filter((k) => ["summary", "experience", "projects"].includes(k)).map((k) => renderSection(k))}
                      </div>
                      <div className="col-span-4 border-l border-[#e2e1dc] pl-4">
                        {orderedVisible.filter((k) => ["skills", "education", "certifications", "languages"].includes(k)).map((k) => renderSection(k))}
                      </div>
                    </div>
                  ) : (
                    <div>{orderedVisible.map((k) => renderSection(k))}</div>
                  )}

                  {/* Dynamic visual page-break guides (hidden on print) */}
                  {Array.from({ length: Math.max(0, pageCount - 1) }).map((_, i) => (
                    <div
                      key={i}
                      className="resume-page-guide pointer-events-none absolute inset-x-0 border-t border-dashed border-[#b45309]/60"
                      style={{ top: `${(i + 1) * pageDims.heightPx}px` }}
                    >
                      <span className="absolute -top-2.5 right-3 rounded bg-[#fffbeb] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-[#92400e] ring-1 ring-[#fde68a]">
                        Page {i + 1} end · Page {i + 2} starts
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Accordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="panel overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-[#111110] hover:bg-[#fafaf8]"
      >
        <span>{title}</span>
        {open ? <ChevronDown className="h-3.5 w-3.5 text-[#5c5c57]" /> : <ChevronRight className="h-3.5 w-3.5 text-[#5c5c57]" />}
      </button>
      {open && <div className="space-y-2.5 border-t border-[#e2e1dc] p-3.5">{children}</div>}
    </div>
  );
}
