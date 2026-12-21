"use client";

import {
  AlertTriangle,
  Check,
  Download,
  EyeOff,
  FileText,
  FolderOpen,
  HelpCircle,
  Link2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ApplicantStage, RankedCandidate, ShortlistVerdict } from "@/modules/shortlist/engine";
import { auditBatchIntegrity, buildVerificationQuestions } from "@/modules/shortlist/integrity";
import { buildSharedPack, encodeSharedPack } from "@/modules/shortlist/share";

interface ClientFolderEntry {
  id: string;
  agencyName: string;
  clientName: string;
  roleTitle: string;
  status: "open" | "submitted" | "interviewing" | "closed";
  savedAt: string;
  result: ShortlistResponse;
}

const FOLDERS_KEY = "cp_client_folders_v1";
const MAX_BATCH_FILES = 200;
const CHUNK_SIZE = 10;

const VERDICT_META: Record<ShortlistVerdict, { label: string; style: string }> = {
  strong_shortlist: {
    label: "Shortlist",
    style: "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]",
  },
  review: {
    label: "Review",
    style: "border-[#fde68a] bg-[#fffbeb] text-[#92400e]",
  },
  hold: {
    label: "Hold",
    style: "border-[#e2e1dc] bg-[#f2f2ee] text-[#5c5c57]",
  },
};

const DEMO_ROLE = "Senior Backend Engineer";
const DEMO_MUST_HAVES = "Go, PostgreSQL";
const DEMO_JD = `Senior Backend Engineer (Remote)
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
  const [agencyName, setAgencyName] = useState("");
  const [clientName, setClientName] = useState("");
  const [mustHaveSkills, setMustHaveSkills] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [blindMode, setBlindMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const cancelQueueRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShortlistResponse | null>(null);
  const [verdictFilter, setVerdictFilter] = useState<"all" | ShortlistVerdict>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [inboxNotice, setInboxNotice] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [folders, setFolders] = useState<ClientFolderEntry[]>([]);
  const [showFolders, setShowFolders] = useState(false);
  const [attested, setAttested] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [drawerCandidateId, setDrawerCandidateId] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(FOLDERS_KEY);
      if (raw) setFolders(JSON.parse(raw) as ClientFolderEntry[]);
    } catch {
      // ignore
    }
  }, []);

  const integrityMap = useMemo(
    () => (result ? auditBatchIntegrity(result.candidates) : {}),
    [result],
  );
  const highRiskCount = Object.values(integrityMap).filter((r) => r.risk === "high").length;

  const visible = (result?.candidates ?? [])
    .filter((c) => (verdictFilter === "all" ? true : c.verdict === verdictFilter))
    .filter((c) => {
      const q = searchTerm.toLowerCase().trim();
      if (!q) return true;
      return `${blindMode ? "" : c.fullName} ${c.matchedSkills.join(" ")} ${c.missingMustHaves.join(" ")} ${c.reason}`
        .toLowerCase()
        .includes(q);
    });
  const drawerCandidate = visible.find((c) => c.id === drawerCandidateId) ?? null;

  // Detect duplicate email or identical full name within the same batch.
  const duplicateIds = new Set<string>();
  const seenKeys = new Map<string, string>();
  for (const c of result?.candidates ?? []) {
    const key = (c.email?.trim().toLowerCase() || c.fullName.trim().toLowerCase());
    if (!key || key === "candidate") continue;
    const prevId = seenKeys.get(key);
    if (prevId) {
      duplicateIds.add(prevId);
      duplicateIds.add(c.id);
    } else {
      seenKeys.set(key, c.id);
    }
  }
  const allCands = result?.candidates ?? [];
  const scoreBuckets = [
    { label: "80–100", count: allCands.filter((c) => c.matchScore >= 80).length, cls: "bg-[#163a2e]" },
    { label: "60–79", count: allCands.filter((c) => c.matchScore >= 60 && c.matchScore < 80).length, cls: "bg-[#5f8273]" },
    { label: "40–59", count: allCands.filter((c) => c.matchScore >= 40 && c.matchScore < 60).length, cls: "bg-amber-600" },
    { label: "0–39", count: allCands.filter((c) => c.matchScore < 40).length, cls: "bg-[#cfcec6]" },
  ];

  // Keyboard navigation (j/k move row, Enter opens evidence drawer, Escape closes)
  useEffect(() => {
    if (!result || visible.length === 0) return;
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "j") {
        setActiveIndex((i) => Math.min(visible.length - 1, i + 1));
      } else if (e.key === "k") {
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && visible[activeIndex]) {
        setDrawerCandidateId(visible[activeIndex]!.id);
      } else if (e.key === "Escape") {
        setDrawerCandidateId(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, visible, activeIndex]);

  function addFiles(list: FileList | null) {
    if (!list) return;
    const valid = Array.from(list).filter((f) =>
      /\.(pdf|docx|txt|md)$/i.test(f.name),
    );
    setFiles((prev) => {
      const seen = new Set(prev.map((p) => `${p.name}-${p.size}`));
      const next = [...prev];
      for (const f of valid) {
        if (!seen.has(`${f.name}-${f.size}`) && next.length < MAX_BATCH_FILES) next.push(f);
      }
      return next;
    });
    setError(null);
  }

  async function runDemo() {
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
        setError(data?.error?.message ?? "Demo failed.");
        return;
      }
      setResult(data as ShortlistResponse);
      setActiveIndex(0);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setShareUrl(null);
    if (files.length === 0) {
      setError(`Drop 1–${MAX_BATCH_FILES} PDF, DOCX, or TXT files — or load the 5-candidate demo.`);
      return;
    }
    if (jobDescription.trim().length < 30) {
      setError("Paste at least 30 characters of the job description.");
      return;
    }
    if (!attested) {
      setError("Confirm the lawful hiring-purpose attestation before uploading candidate resumes.");
      return;
    }
    setLoading(true);
    cancelQueueRef.current = false;
    setProgress({ done: 0, total: files.length });

    try {
      const mergedCandidates: RankedCandidate[] = [];
      const mergedErrors: Array<{ filename: string; reason: string }> = [];

      for (let start = 0; start < files.length; start += CHUNK_SIZE) {
        if (cancelQueueRef.current) break;
        const slice = files.slice(start, start + CHUNK_SIZE);
        const fd = new FormData();
        fd.append("roleTitle", roleTitle || "Open Role");
        fd.append("mustHaveSkills", mustHaveSkills);
        fd.append("jobDescription", jobDescription);
        for (const f of slice) fd.append("files", f);

        const res = await fetch("/api/employer/shortlist", { method: "POST", body: fd });
        const data = (await res.json()) as Partial<ShortlistResponse> & { error?: { message?: string } };
        if (!res.ok) {
          mergedErrors.push({ filename: `Batch ${Math.floor(start / CHUNK_SIZE) + 1}`, reason: data?.error?.message ?? "Chunk failed" });
        } else {
          if (Array.isArray(data.candidates)) mergedCandidates.push(...data.candidates);
          if (Array.isArray(data.parseErrors)) mergedErrors.push(...data.parseErrors);
        }
        setProgress({ done: Math.min(files.length, start + slice.length), total: files.length });
      }

      if (mergedCandidates.length === 0) {
        setError(mergedErrors[0]?.reason ?? "No resumes could be parsed.");
        return;
      }

      mergedCandidates.sort((a, b) => b.matchScore - a.matchScore || a.missingMustHaves.length - b.missingMustHaves.length);
      setResult({
        roleTitle: roleTitle || "Open Role",
        totalParsed: mergedCandidates.length,
        parseErrors: mergedErrors,
        summary: {
          strongShortlist: mergedCandidates.filter((c) => c.verdict === "strong_shortlist").length,
          review: mergedCandidates.filter((c) => c.verdict === "review").length,
          hold: mergedCandidates.filter((c) => c.verdict === "hold").length,
        },
        candidates: mergedCandidates,
      });
      setActiveIndex(0);
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }

  async function generateSharePack() {
    if (!result) return;
    const pack = buildSharedPack({
      agencyName: agencyName || "ProofFit Recruiting",
      clientName: clientName || "Hiring Team",
      roleTitle: result.roleTitle,
      defaultBlind: blindMode,
      totalScreened: result.totalParsed,
      candidates: result.candidates,
      integrity: integrityMap,
      buildQuestions: buildVerificationQuestions,
      topN: 8,
    });
    const encoded = encodeSharedPack(pack);
    const url = `${window.location.origin}/shortlist/share#p=${encoded}`;
    setShareUrl(url);
    try {
      await navigator.clipboard.writeText(url);
      setInboxNotice("Copied shareable Client Shortlist link! Anyone with the link can review & send feedback.");
    } catch {
      setInboxNotice("Share link generated below — copy and send to your client.");
    }
  }

  function saveToClientFolder() {
    if (!result) return;
    const entry: ClientFolderEntry = {
      id: crypto.randomUUID(),
      agencyName: agencyName.trim() || "My Team",
      clientName: clientName.trim() || "Internal Role",
      roleTitle: result.roleTitle,
      status: "submitted",
      savedAt: new Date().toISOString(),
      result,
    };
    const next = [entry, ...folders].slice(0, 20);
    setFolders(next);
    try {
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
      setInboxNotice(`Saved shortlist to folder "${entry.clientName} — ${entry.roleTitle}".`);
    } catch {
      setInboxNotice("Browser storage is full; export CSV or delete older folders.");
    }
  }

  function updateFolderStatus(id: string, status: ClientFolderEntry["status"]) {
    const next = folders.map((f) => (f.id === id ? { ...f, status } : f));
    setFolders(next);
    try {
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function deleteFolder(id: string) {
    const next = folders.filter((f) => f.id !== id);
    setFolders(next);
    try {
      localStorage.setItem(FOLDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function updateStage(id: string, stage: ApplicantStage) {
    setResult((prev) =>
      prev
        ? { ...prev, candidates: prev.candidates.map((c) => (c.id === id ? { ...c, stage } : c)) }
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
    const header = ["rank", "name", "email", "score", "verdict", "stage", "rating", "matched", "missing_must_haves", "reason", "notes"];
    const rows = result.candidates.map((c, idx) =>
      [
        String(idx + 1),
        blindMode ? `Candidate #${idx + 1}` : c.fullName,
        blindMode ? "" : (c.email ?? ""),
        String(c.matchScore),
        c.verdict,
        c.stage,
        String(ratings[c.id] ?? ""),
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

  async function copyClientBrief() {
    if (!result) return;
    const shortlisted = result.candidates.slice(0, 10);
    const lines = [
      `# Shortlist Decision Brief — ${result.roleTitle}`,
      `Total Screened: ${result.totalParsed} | Strong Shortlist: ${result.summary.strongShortlist} | Review: ${result.summary.review}`,
      blindMode ? "Mode: Blind Review (identities masked)" : "Mode: Full Profiles",
      "",
      ...shortlisted.map((c, idx) => {
        const name = blindMode ? `Candidate #${idx + 1}` : c.fullName;
        const flag = c.claimedNotProven?.length ? ` | Claim-vs-Proof gap: ${c.claimedNotProven.join(", ")}` : "";
        return `${idx + 1}. **${name}** — ${c.matchScore}/100 (${VERDICT_META[c.verdict].label})${flag}\n   - ${c.reason}${c.evidenceSnippets[0] ? `\n   - Evidence: "${c.evidenceSnippets[0]}"` : ""}`;
      }),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setInboxNotice("Copied client-ready Markdown decision brief.");
    } catch {
      setInboxNotice("Clipboard permission denied.");
    }
  }

  function saveBatchToInbox() {
    if (!result) return;
    try {
      const raw = localStorage.getItem("cp_employer_inbox");
      const existing = raw ? (JSON.parse(raw) as Array<Record<string, unknown>>) : [];
      const seen = new Set(existing.map((e) => String(e.id)));
      const additions = result.candidates
        .filter((c) => !seen.has(c.id))
        .map((c) => ({
          id: c.id,
          roleTitle: result.roleTitle,
          fullName: c.fullName,
          email: c.email ?? "",
          matchScore: c.matchScore,
          verdict: c.verdict,
          stage: c.stage,
          matchedSkills: c.matchedSkills,
          missingMustHaves: c.missingMustHaves,
          rating: ratings[c.id] ?? 0,
          notes: notes[c.id] ?? "",
          source: "hr_bulk_upload",
          savedAt: new Date().toISOString(),
        }));
      localStorage.setItem("cp_employer_inbox", JSON.stringify([...additions, ...existing]));
      setInboxNotice(`Saved ${additions.length} candidate(s) to Applicant Inbox.`);
    } catch {
      setInboxNotice("Could not save to browser inbox.");
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="panel space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e1dc] pb-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
            New Screening Batch · Chunked Queue (up to {MAX_BATCH_FILES} CVs)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFolders((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[#163a2e]" />
              Client Folders ({folders.length})
            </button>
            <button
              type="button"
              onClick={() => void runDemo()}
              disabled={loading}
              className="rounded-md border border-[#163a2e]/30 bg-[#eef3f0] px-3 py-1 text-xs font-medium text-[#163a2e] hover:bg-[#e1ebe5]"
            >
              Run 5-candidate demo
            </button>
          </div>
        </div>

        {showFolders && (
          <div className="rounded-lg border border-[#e2e1dc] bg-[#fafaf8] p-3.5 text-xs">
            {folders.length === 0 ? (
              <p className="text-[#5c5c57]">No saved client folders yet. Run a shortlist and click &ldquo;Save folder&rdquo;.</p>
            ) : (
              <div className="divide-y divide-[#e2e1dc]">
                {folders.map((folder) => (
                  <div key={folder.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-semibold text-[#111110]">
                        {folder.clientName} · {folder.roleTitle}
                      </p>
                      <p className="text-[11px] text-[#5c5c57]">
                        {folder.agencyName} · {folder.result.totalParsed} CVs · {new Date(folder.savedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={folder.status}
                        onChange={(e) => updateFolderStatus(folder.id, e.target.value as ClientFolderEntry["status"])}
                        className="rounded border border-[#e2e1dc] bg-white px-2 py-1 text-[11px] capitalize"
                      >
                        <option value="open">Open</option>
                        <option value="submitted">Submitted</option>
                        <option value="interviewing">Interviewing</option>
                        <option value="closed">Closed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setAgencyName(folder.agencyName);
                          setClientName(folder.clientName);
                          setRoleTitle(folder.roleTitle);
                          setResult(folder.result);
                          setShowFolders(false);
                        }}
                        className="rounded bg-[#163a2e] px-2.5 py-1 text-[11px] font-medium text-white"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFolder(folder.id)}
                        className="p-1 text-[#5c5c57] hover:text-rose-600"
                        aria-label="Delete folder"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5c5c57]">Role title</span>
            <input
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="Senior Backend Engineer"
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-sm outline-none focus:border-[#163a2e] focus:bg-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5c5c57]">Must-have skills</span>
            <input
              value={mustHaveSkills}
              onChange={(e) => setMustHaveSkills(e.target.value)}
              placeholder="Go, PostgreSQL"
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-sm outline-none focus:border-[#163a2e] focus:bg-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5c5c57]">Agency / Team (white-label)</span>
            <input
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              placeholder="e.g. Apex Talent"
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-sm outline-none focus:border-[#163a2e] focus:bg-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5c5c57]">Client company</span>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Acme Corp"
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-sm outline-none focus:border-[#163a2e] focus:bg-white"
            />
          </label>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-[#5c5c57]">Job description</span>
            <textarea
              required
              minLength={30}
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste requirements and responsibilities..."
              className="min-h-[160px] w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-[13px] outline-none focus:border-[#163a2e] focus:bg-white"
            />
          </label>

          <div className="flex flex-col">
            <span className="mb-1 block text-xs font-medium text-[#5c5c57]">
              Resumes ({files.length}/{MAX_BATCH_FILES})
            </span>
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
              className={`flex min-h-[160px] flex-1 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed p-5 text-center transition ${
                dragActive ? "border-[#163a2e] bg-[#eef3f0]" : "border-[#cfcec6] bg-[#fafaf8] hover:border-[#163a2e]"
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
              <UploadCloud className="h-5 w-5 text-[#5c5c57]" />
              <p className="mt-2 text-xs font-medium text-[#111110]">Drop multiple PDF / DOCX files</p>
              <p className="mt-0.5 text-[11px] text-[#5c5c57]">Max 5 MB each</p>
            </div>
          </div>
        </div>

        {files.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {files.map((f) => (
              <span
                key={`${f.name}-${f.size}`}
                className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-[#f2f2ee] px-2 py-0.5 text-[11px] text-[#111110]"
              >
                <FileText className="h-3 w-3 text-[#5c5c57]" />
                {f.name}
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((p) => !(p.name === f.name && p.size === f.size)))}
                >
                  <Trash2 className="h-3 w-3 text-[#5c5c57] hover:text-[#991b1b]" />
                </button>
              </span>
            ))}
          </div>
        )}

        <label className="flex items-start gap-2 text-[11px] text-[#5c5c57]">
          <input
            type="checkbox"
            checked={attested}
            onChange={(e) => setAttested(e.target.checked)}
            className="mt-0.5 accent-[#163a2e]"
          />
          <span>
            I confirm these resumes are processed lawfully for hiring evaluation with human review
            (no automated final rejection).
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e1dc] pt-3">
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-[#163a2e] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
            >
              {loading && progress
                ? `Screening ${progress.done}/${progress.total}...`
                : loading
                  ? "Screening..."
                  : "Run shortlist"}
            </button>
            {loading && progress && (
              <button
                type="button"
                onClick={() => {
                  cancelQueueRef.current = true;
                }}
                className="text-xs font-medium text-rose-600 hover:underline"
              >
                Cancel
              </button>
            )}
          </div>
          <span className="font-mono text-[11px] text-[#5c5c57]">
            Keys: j/k navigate · Enter opens drawer · Esc closes
          </span>
        </div>
        {progress && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e2e1dc]">
            <div
              className="h-full bg-[#163a2e] transition-all duration-200"
              style={{ width: `${Math.round((progress.done / Math.max(1, progress.total)) * 100)}%` }}
            />
          </div>
        )}
      </form>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-xs text-[#991b1b]">
          <AlertTriangle className="h-3.5 w-3.5" />
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "strong_shortlist", "review", "hold"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setVerdictFilter(f);
                    setActiveIndex(0);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    verdictFilter === f
                      ? "border-[#111110] bg-[#111110] text-white"
                      : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
                  }`}
                >
                  {f === "all" ? `All (${result.totalParsed})` : VERDICT_META[f].label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search skill or name..."
                className="w-40 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs outline-none focus:border-[#163a2e]"
              />
              <button
                type="button"
                onClick={() => setBlindMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${
                  blindMode
                    ? "border-[#163a2e] bg-[#eef3f0] text-[#163a2e]"
                    : "border-[#e2e1dc] bg-white text-[#5c5c57]"
                }`}
              >
                <EyeOff className="h-3.5 w-3.5" />
                Blind {blindMode ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                onClick={() => void generateSharePack()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#163a2e]/40 bg-[#eef3f0] px-2.5 py-1 text-xs font-semibold text-[#163a2e] hover:bg-[#dce8e1]"
              >
                <Link2 className="h-3.5 w-3.5" />
                Share Client Link
              </button>
              <button
                type="button"
                onClick={saveToClientFolder}
                className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Save folder
              </button>
              <button
                type="button"
                onClick={() => void copyClientBrief()}
                className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Copy Brief
              </button>
              <button
                type="button"
                onClick={saveBatchToInbox}
                className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Save to Inbox
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                PDF Dossier
              </button>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-3 py-1 text-xs font-medium text-white hover:bg-[#1e4d3e]"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          {inboxNotice && (
            <p className="text-xs font-medium text-[#163a2e] print:hidden">{inboxNotice}</p>
          )}

          {shareUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs print:hidden">
              <span className="truncate font-mono text-[11px] text-[#111110]">{shareUrl.slice(0, 95)}…</span>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-semibold text-[#163a2e] underline"
              >
                Open client view →
              </a>
            </div>
          )}

          {/* Branded white-label print dossier header */}
          <div className="hidden border-b border-[#111110] pb-4 print:block">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#5c5c57]">
              {agencyName || "ProofFit Recruiting"} → {clientName || "Hiring Team"}
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#111110]">{result.roleTitle} — Shortlist Dossier</h2>
            <p className="mt-1 text-xs text-[#5c5c57]">
              {result.totalParsed} screened · {result.summary.strongShortlist} shortlist · {blindMode ? "Blind Mode ON" : "Full profiles"}
            </p>
          </div>

          {/* Compact Score Distribution & Duplicate Check Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#e2e1dc] bg-white px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-[#5c5c57] tabular-nums">
              <span className="uppercase tracking-wider text-[#111110]">Score spread</span>
              {scoreBuckets.map((b) => (
                <span key={b.label} className="inline-flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${b.cls}`} />
                  {b.label}: <strong className="text-[#111110]">{b.count}</strong>
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {highRiskCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded border border-rose-300 bg-rose-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-rose-800">
                  <ShieldAlert className="h-3 w-3" />
                  {highRiskCount} high-risk spam flag{highRiskCount === 1 ? "" : "s"}
                </span>
              )}
              {duplicateIds.size > 0 && (
                <span className="rounded border border-amber-600/30 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-900">
                  {duplicateIds.size} possible duplicate{duplicateIds.size === 1 ? "" : "s"} in batch
                </span>
              )}
            </div>
          </div>

          {/* High-Density Data Table */}
          <div className="overflow-x-auto rounded-[10px] border border-[#e2e1dc] bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                <tr>
                  <th className="w-12 px-3 py-2.5">#</th>
                  <th className="px-3 py-2.5">Candidate</th>
                  <th className="w-20 px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">Verdict</th>
                  <th className="hidden px-3 py-2.5 md:table-cell">Missing Must-Haves</th>
                  <th className="px-3 py-2.5">Stage</th>
                  <th className="px-3 py-2.5 text-right">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e1dc]">
                {visible.map((c, idx) => {
                  const meta = VERDICT_META[c.verdict];
                  const isFocused = idx === activeIndex;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => {
                        setActiveIndex(idx);
                        setDrawerCandidateId(c.id);
                      }}
                      className={`h-11 cursor-pointer transition ${
                        isFocused ? "bg-[#eef3f0]/55" : "hover:bg-[#fafaf8]"
                      }`}
                    >
                      <td className="px-3 py-2 font-mono text-xs text-[#5c5c57] tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2 font-medium text-[#111110]">
                        <div>{blindMode ? `Candidate #${idx + 1}` : c.fullName}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {c.claimedNotProven && c.claimedNotProven.length > 0 && (
                            <span className="font-mono text-[10px] text-[#92400e]">
                              {c.claimedNotProven.length} unproven skill{c.claimedNotProven.length === 1 ? "" : "s"}
                            </span>
                          )}
                          {duplicateIds.has(c.id) && (
                            <span className="font-mono text-[10px] text-amber-900">· possible duplicate</span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-[#111110] tabular-nums">
                        {c.matchScore}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`inline-block rounded border px-2 py-0.5 text-[11px] font-medium ${meta.style}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="hidden px-3 py-2 text-xs text-[#5c5c57] md:table-cell">
                        {c.missingMustHaves.length > 0 ? (
                          <span className="text-[#991b1b]">{c.missingMustHaves.join(", ")}</span>
                        ) : (
                          <span className="text-[#166534]">All met</span>
                        )}
                      </td>
                      <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={c.stage}
                          onChange={(e) => updateStage(c.id, e.target.value as ApplicantStage)}
                          className="rounded border border-[#e2e1dc] bg-white px-2 py-1 text-xs capitalize"
                        >
                          <option value="new">New</option>
                          <option value="shortlisted">Shortlisted</option>
                          <option value="interview">Interview</option>
                          <option value="offer">Offer</option>
                          <option value="rejected">Rejected</option>
                        </select>
                      </td>
                      <td className="px-3 py-2 text-right font-mono text-xs text-[#163a2e]">
                        Open →
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Right-Hand Slide-Over Candidate Evidence Drawer */}
      {drawerCandidate && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/20" onClick={() => setDrawerCandidateId(null)}>
          <aside
            className="flex h-full w-full max-w-lg flex-col border-l border-[#e2e1dc] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#e2e1dc] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Candidate Evidence Drawer
                </p>
                <h2 className="mt-1 font-serif text-2xl text-[#111110]">
                  {blindMode ? "Candidate (Blind Review)" : drawerCandidate.fullName}
                </h2>
                {!blindMode && (
                  <p className="mt-0.5 font-mono text-xs text-[#5c5c57]">
                    {drawerCandidate.email ?? "no email"} · {drawerCandidate.phone ?? "no phone"}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDrawerCandidateId(null)}
                className="rounded-md border border-[#e2e1dc] p-1.5 text-[#5c5c57] hover:text-[#111110]"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-sm">
              <div className="flex items-center justify-between rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-4 py-3">
                <div>
                  <span className="font-mono text-3xl font-semibold text-[#111110] tabular-nums">
                    {drawerCandidate.matchScore}
                  </span>
                  <span className="ml-1 font-mono text-xs text-[#5c5c57]">/ 100</span>
                </div>
                <span className={`rounded border px-2.5 py-1 text-xs font-medium ${VERDICT_META[drawerCandidate.verdict].style}`}>
                  {VERDICT_META[drawerCandidate.verdict].label}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#5c5c57]">{drawerCandidate.reason}</p>

              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Verbatim Resume Evidence
                </h3>
                <ul className="mt-2 space-y-2 text-xs text-[#111110]">
                  {drawerCandidate.evidenceSnippets.map((line) => (
                    <li key={line} className="flex items-start gap-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-2.5">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#166534]" />
                      <span>{line}</span>
                    </li>
                  ))}
                  {drawerCandidate.evidenceSnippets.length === 0 && (
                    <li className="text-[#5c5c57]">No matching evidence lines extracted.</li>
                  )}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-md border border-[#e2e1dc] p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase text-[#166534]">Matched</p>
                  <p className="mt-1 text-[#111110]">{drawerCandidate.matchedSkills.join(", ") || "—"}</p>
                </div>
                <div className="rounded-md border border-[#e2e1dc] p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase text-[#991b1b]">Missing</p>
                  <p className="mt-1 text-[#111110]">
                    {[...drawerCandidate.missingMustHaves, ...drawerCandidate.missingSkills].slice(0, 8).join(", ") || "None"}
                  </p>
                </div>
              </div>

              {(() => {
                const integ = integrityMap[drawerCandidate.id];
                const qs = buildVerificationQuestions(drawerCandidate, result?.roleTitle ?? "this role");
                return (
                  <>
                    {integ && (
                      <div
                        className={`rounded-md border p-3 text-xs ${
                          integ.risk === "clean"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                            : integ.risk === "watch"
                              ? "border-amber-200 bg-amber-50 text-amber-900"
                              : "border-rose-200 bg-rose-50 text-rose-900"
                        }`}
                      >
                        <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider">
                          {integ.risk === "clean" ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                          Anti-Spam Integrity: {integ.score}/100 ({integ.risk})
                        </p>
                        {integ.flags.length > 0 ? (
                          <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                            {integ.flags.map((fl) => (
                              <li key={fl}>{fl}</li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1">No hidden text, clone overlap, or excessive AI cliché density detected.</p>
                        )}
                      </div>
                    )}

                    {qs.length > 0 && (
                      <div className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-xs">
                        <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#163a2e]">
                          <HelpCircle className="h-3.5 w-3.5" />
                          Verify in Screening Call
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#111110]">
                          {qs.map((q) => (
                            <li key={q}>{q}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                );
              })()}

              {drawerCandidate.claimedNotProven && drawerCandidate.claimedNotProven.length > 0 && (
                <div className="rounded-md border border-[#fde68a] bg-[#fffbeb] p-3 text-xs text-[#92400e]">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider">
                    Integrity Signal · Listed in Skills without Experience proof
                  </p>
                  <p className="mt-1">{drawerCandidate.claimedNotProven.join(", ")}</p>
                </div>
              )}

              <div>
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Structured Scorecard (1–5)
                </h3>
                <div className="mt-2 flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatings((p) => ({ ...p, [drawerCandidate.id]: star }))}
                      className={`h-8 w-8 rounded border font-mono text-xs font-semibold ${
                        (ratings[drawerCandidate.id] ?? 0) >= star
                          ? "border-[#163a2e] bg-[#163a2e] text-white"
                          : "border-[#e2e1dc] bg-white text-[#5c5c57]"
                      }`}
                    >
                      {star}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                  Recruiter Notes (exported to CSV)
                </span>
                <textarea
                  rows={3}
                  value={notes[drawerCandidate.id] ?? ""}
                  onChange={(e) => setNotes((p) => ({ ...p, [drawerCandidate.id]: e.target.value }))}
                  placeholder="Record screen notes or next steps..."
                  className="mt-1.5 w-full rounded-md border border-[#e2e1dc] p-2.5 text-xs outline-none focus:border-[#163a2e]"
                />
              </label>

              {!blindMode && drawerCandidate.email && (
                <div className="flex flex-wrap gap-2 border-t border-[#e2e1dc] pt-4">
                  <a
                    href={`mailto:${drawerCandidate.email}?subject=${encodeURIComponent(`Interview invitation — ${result?.roleTitle ?? "Role"}`)}&body=${encodeURIComponent(`Hi ${drawerCandidate.fullName},\n\nThank you for applying for ${result?.roleTitle ?? "this role"}. We reviewed your background and would love to schedule a brief introductory conversation.\n\nPlease reply with two or three times that work well this week.\n\nBest,`)}`}
                    className="rounded-md bg-[#163a2e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
                  >
                    Draft Interview Invite
                  </a>
                  <a
                    href={`mailto:${drawerCandidate.email}?subject=${encodeURIComponent(`Update on your application — ${result?.roleTitle ?? "Role"}`)}&body=${encodeURIComponent(`Hi ${drawerCandidate.fullName},\n\nThank you for your time and interest in ${result?.roleTitle ?? "this role"}. After reviewing applications carefully, we are moving forward with other candidates whose experience more closely aligns with our current requirements.\n\nWe wish you the best in your search.\n\nBest,`)}`}
                    className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#5c5c57] hover:text-[#111110]"
                  >
                    Draft Polite Update
                  </a>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
