"use client";

import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Flame,
  FolderGit2,
  GraduationCap,
  Layers,
  ListChecks,
  Map as MapIcon,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PRIORITY_META,
  RoadmapTopicDrawer,
  STATUS_META,
} from "@/components/RoadmapTopicDrawer";
import {
  DEFAULT_ROADMAP_STATE,
  ROADMAP_STORAGE_KEY,
  ROLE_ROADMAPS,
  computeRoadmapStats,
  computeStudyStreak,
  exportRoadmapMarkdown,
  flattenRoleTopics,
  getRoleRoadmap,
  getTopicProgress,
  matchGapSkillsToRoadmap,
} from "@/modules/roadmap/catalog";
import type { RoadmapItem } from "@/modules/roadmap/generator";
import type {
  RoadmapStoreState,
  StudyLogEntry,
  TopicPriority,
  TopicProgressRecord,
  TopicStatus,
} from "@/modules/roadmap/types";

type ViewMode = "map" | "curriculum" | "projects" | "log" | "custom";

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

const LEVEL_BADGE = {
  beginner: "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]",
  intermediate: "border-[#cfcec6] bg-[#f2f2ee] text-[#111110]",
  advanced: "border-[#111110] bg-[#111110] text-white",
} as const;

export function RoadmapBuilder() {
  const [state, setState] = useState<RoadmapStoreState>(DEFAULT_ROADMAP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<ViewMode>("map");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "remaining" | TopicStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TopicPriority>("all");
  const [gapInput, setGapInput] = useState("");
  const [onlyGaps, setOnlyGaps] = useState(false);
  const [collapsedPhases, setCollapsedPhases] = useState<Record<string, boolean>>({});
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);

  // Study log quick form
  const [logTopicTitle, setLogTopicTitle] = useState("");
  const [logHours, setLogHours] = useState("1.5");
  const [logNote, setLogNote] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Custom skill-gap plan (legacy /api/roadmap mode)
  const [customRole, setCustomRole] = useState("Backend Engineer");
  const [customItems, setCustomItems] = useState<RoadmapItem[]>([]);
  const [customDone, setCustomDone] = useState<Record<string, boolean>>({});
  const [customNotes, setCustomNotes] = useState<Record<string, string>>({});
  const [customLoading, setCustomLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ROADMAP_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<RoadmapStoreState>;
        setState({
          version: 2,
          activeRole: parsed.activeRole || DEFAULT_ROADMAP_STATE.activeRole,
          weeklyHours: Math.max(1, Number(parsed.weeklyHours) || 8),
          topics: parsed.topics ?? {},
          projectsDone: parsed.projectsDone ?? {},
          studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
        });
      }
      const gapRaw = sessionStorage.getItem("cp_gap_skills");
      if (gapRaw) {
        const gaps = JSON.parse(gapRaw) as string[];
        if (Array.isArray(gaps) && gaps.length > 0) setGapInput(gaps.join(", "));
      }
      const legacyDone = localStorage.getItem("cp_roadmap_done");
      if (legacyDone) setCustomDone(JSON.parse(legacyDone) as Record<string, boolean>);
      const legacyNotes = localStorage.getItem("cp_roadmap_notes");
      if (legacyNotes) setCustomNotes(JSON.parse(legacyNotes) as Record<string, string>);
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  function updateState(updater: (prev: RoadmapStoreState) => RoadmapStoreState) {
    setState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(ROADMAP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }

  const activeRoadmap = useMemo(() => getRoleRoadmap(state.activeRole), [state.activeRole]);
  const allFlatTopics = useMemo(() => flattenRoleTopics(activeRoadmap), [activeRoadmap]);
  const stats = useMemo(() => computeRoadmapStats(activeRoadmap, state), [activeRoadmap, state]);
  const streak = useMemo(() => computeStudyStreak(state.studyLogs), [state.studyLogs]);

  const gapSkills = useMemo(
    () => gapInput.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean),
    [gapInput]
  );
  const gapMatches = useMemo(
    () => matchGapSkillsToRoadmap(activeRoadmap, gapSkills),
    [activeRoadmap, gapSkills]
  );
  const gapMatchCount = Object.keys(gapMatches).length;

  const filteredPhases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeRoadmap.phases
      .map((phase) => {
        const topics = phase.topics.filter((topic) => {
          const rec = getTopicProgress(state, topic.id);
          if (statusFilter === "remaining" && (rec.status === "mastered" || rec.status === "skipped")) return false;
          if (statusFilter !== "all" && statusFilter !== "remaining" && rec.status !== statusFilter) return false;
          if (priorityFilter !== "all" && topic.priority !== priorityFilter) return false;
          if (onlyGaps && !gapMatches[topic.id]) return false;
          if (q) {
            const hay = [topic.title, topic.summary, ...topic.subtopics, ...topic.resources.map((r) => r.title)]
              .join(" ")
              .toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { ...phase, topics };
      })
      .filter((phase) => phase.topics.length > 0 || (!q && statusFilter === "all" && priorityFilter === "all" && !onlyGaps));
  }, [activeRoadmap, state, search, statusFilter, priorityFilter, onlyGaps, gapMatches]);

  const activeTopicIndex = activeTopicId ? allFlatTopics.findIndex((t) => t.id === activeTopicId) : -1;
  const activeTopic = activeTopicIndex >= 0 ? allFlatTopics[activeTopicIndex]! : null;

  function setTopicStatus(topicId: string, status: TopicStatus) {
    updateState((prev) => {
      const existing = getTopicProgress(prev, topicId);
      return {
        ...prev,
        topics: {
          ...prev.topics,
          [topicId]: { ...existing, status, updatedAt: new Date().toISOString() },
        },
      };
    });
  }

  function toggleSubtopic(topicId: string, subtopic: string) {
    updateState((prev) => {
      const existing = getTopicProgress(prev, topicId);
      const has = existing.subtopicsDone.includes(subtopic);
      const subtopicsDone = has
        ? existing.subtopicsDone.filter((s) => s !== subtopic)
        : [...existing.subtopicsDone, subtopic];
      const nextStatus: TopicStatus =
        existing.status === "not_started" && subtopicsDone.length > 0 ? "learning" : existing.status;
      return {
        ...prev,
        topics: {
          ...prev.topics,
          [topicId]: { ...existing, status: nextStatus, subtopicsDone, updatedAt: new Date().toISOString() },
        },
      };
    });
  }

  function updateTopicField(topicId: string, patch: Partial<Pick<TopicProgressRecord, "note" | "proofUrl">>) {
    updateState((prev) => {
      const existing = getTopicProgress(prev, topicId);
      return {
        ...prev,
        topics: {
          ...prev.topics,
          [topicId]: { ...existing, ...patch, updatedAt: new Date().toISOString() },
        },
      };
    });
  }

  function addStudyLog(entry: { topicId?: string; topicTitle: string; hours: number; note: string }) {
    const cleanHours = Math.max(0.25, Math.min(24, Number(entry.hours) || 1));
    const item: StudyLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString().slice(0, 10),
      roleSlug: activeRoadmap.slug,
      topicId: entry.topicId,
      topicTitle: entry.topicTitle.trim() || `${activeRoadmap.shortTitle} study session`,
      hours: cleanHours,
      note: entry.note.trim(),
    };
    updateState((prev) => ({
      ...prev,
      studyLogs: [item, ...prev.studyLogs].slice(0, 200),
    }));
    showToast(`Logged ${cleanHours}h for "${item.topicTitle}"`);
  }

  function toggleProject(phaseId: string) {
    updateState((prev) => ({
      ...prev,
      projectsDone: { ...prev.projectsDone, [phaseId]: !prev.projectsDone[phaseId] },
    }));
  }

  function resetCurrentRole() {
    updateState((prev) => {
      const nextTopics = { ...prev.topics };
      const nextProjects = { ...prev.projectsDone };
      for (const p of activeRoadmap.phases) {
        delete nextProjects[p.id];
        for (const t of p.topics) delete nextTopics[t.id];
      }
      return { ...prev, topics: nextTopics, projectsDone: nextProjects };
    });
    showToast(`Reset progress for ${activeRoadmap.title}`);
  }

  function downloadFile(filename: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    downloadFile(
      `roadmap-${activeRoadmap.slug}.json`,
      JSON.stringify(state, null, 2),
      "application/json"
    );
  }

  function exportMarkdown() {
    downloadFile(
      `roadmap-${activeRoadmap.slug}.md`,
      exportRoadmapMarkdown(activeRoadmap, state),
      "text/markdown;charset=utf-8"
    );
  }

  async function importJson(file: File | null) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<RoadmapStoreState>;
      if (typeof parsed !== "object" || !parsed.topics) {
        showToast("Invalid roadmap JSON backup.");
        return;
      }
      updateState(() => ({
        version: 2,
        activeRole: parsed.activeRole || state.activeRole,
        weeklyHours: Math.max(1, Number(parsed.weeklyHours) || 8),
        topics: parsed.topics ?? {},
        projectsDone: parsed.projectsDone ?? {},
        studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
      }));
      showToast("Roadmap backup restored.");
    } catch {
      showToast("Could not parse JSON file.");
    }
  }

  async function buildCustomPlan(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setCustomLoading(true);
    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole: customRole, skills: gapSkills }),
      });
      const data = await res.json();
      if (res.ok) setCustomItems((data.items ?? []) as RoadmapItem[]);
    } finally {
      setCustomLoading(false);
    }
  }

  const masteredBarPct = stats.activeTopics > 0 ? (stats.counts.mastered / stats.activeTopics) * 100 : 0;
  const practicedBarPct = stats.activeTopics > 0 ? (stats.counts.practiced / stats.activeTopics) * 100 : 0;
  const learningBarPct = stats.activeTopics > 0 ? (stats.counts.learning / stats.activeTopics) * 100 : 0;

  return (
    <div className="min-w-0 space-y-5">
      {/* Toast feedback */}
      {toast && (
        <div className="fixed bottom-5 left-4 right-4 z-40 rounded-md border border-[#163a2e] bg-[#163a2e] px-3.5 py-2 text-center text-xs font-medium text-white shadow-lg sm:left-auto sm:right-5 sm:text-left">
          {toast}
        </div>
      )}

      {/* Role track selector grid */}
      <section aria-label="Role SkillMaps" className="min-w-0">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Choose a career track ({ROLE_ROADMAPS.length} complete blueprints)
          </p>
          <div className="flex items-center gap-3 font-mono text-[11px] text-[#5c5c57]">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-amber-700" />
              {hydrated ? `${streak.currentStreak}d streak · ${streak.totalHours}h logged` : "0d streak"}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 lg:grid-cols-5">
          {ROLE_ROADMAPS.map((role) => {
            const active = role.slug === activeRoadmap.slug && view !== "custom";
            const rStats = computeRoadmapStats(role, state);
            return (
              <button
                key={role.slug}
                type="button"
                onClick={() => {
                  updateState((prev) => ({ ...prev, activeRole: role.slug }));
                  if (view === "custom") setView("map");
                  setActiveTopicId(null);
                  setSearch("");
                  setStatusFilter("all");
                  setPriorityFilter("all");
                  setOnlyGaps(false);
                }}
                className={`flex min-w-0 flex-col justify-between rounded-[10px] border p-3 text-left transition ${
                  active
                    ? "border-[#163a2e] bg-[#eef3f0]/75 shadow-sm"
                    : "border-[#e2e1dc] bg-white hover:border-[#163a2e]/50"
                }`}
              >
                <div>
                  <div className="truncate font-mono text-[9px] uppercase tracking-wider text-[#5c5c57]">
                    {role.category}
                  </div>
                  <div className="mt-1 truncate text-[13px] font-semibold text-[#111110]">
                    {role.shortTitle}
                  </div>
                </div>
                <div className="mt-2.5">
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#5c5c57] tabular-nums">
                    <span>{rStats.totalTopics} topics</span>
                    <span className={rStats.completionPct > 0 ? "font-semibold text-[#163a2e]" : ""}>
                      {hydrated ? `${rStats.completionPct}%` : "0%"}
                    </span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#e2e1dc]">
                    <div
                      className="h-full rounded-full bg-[#163a2e] transition-all"
                      style={{ width: `${hydrated ? rStats.completionPct : 0}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Role Summary & Command Bar */}
      <section className="panel min-w-0 space-y-4 p-4 sm:p-5 print:border-0 print:p-0">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#163a2e]">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>{activeRoadmap.levelRange}</span>
              <span>·</span>
              <span>{activeRoadmap.phases.length} phases</span>
              <span>·</span>
              <span>~{stats.totalHours}h total</span>
            </div>
            <h2 className="mt-1.5 font-serif text-3xl leading-tight text-[#111110]">
              {activeRoadmap.title} SkillMap
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#5c5c57]">
              {activeRoadmap.overview}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {activeRoadmap.coreStack.map((item) => (
                <span
                  key={item}
                  className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-0.5 font-mono text-[10px] text-[#3a3a36]"
                >
                  {item}
                </span>
              ))}
            </div>
            {(() => {
              const nextTopic =
                allFlatTopics.find((t) => getTopicProgress(state, t.id).status === "learning") ??
                allFlatTopics.find((t) => t.priority === "core" && getTopicProgress(state, t.id).status === "not_started") ??
                allFlatTopics.find((t) => getTopicProgress(state, t.id).status === "not_started");
              if (!nextTopic) return null;
              return (
                <button
                  type="button"
                  onClick={() => setActiveTopicId(nextTopic.id)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#163a2e]/30 bg-[#eef3f0] px-3 py-1.5 text-xs font-medium text-[#163a2e] hover:bg-[#e1ebe5]"
                >
                  Continue: {nextTopic.title} (~{nextTopic.estHours}h) →
                </button>
              );
            })()}
          </div>

          {/* Pace calculator & KPI box */}
          <div className="grid shrink-0 grid-cols-2 gap-2.5 rounded-[10px] border border-[#e2e1dc] bg-[#fafaf8] p-3.5 sm:grid-cols-4 lg:w-[410px] lg:grid-cols-2">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Completion</div>
              <div className="mt-0.5 font-serif text-2xl text-[#111110] tabular-nums">{stats.completionPct}%</div>
              <div className="font-mono text-[10px] text-[#5c5c57] tabular-nums">
                {stats.counts.mastered} mastered · {stats.subtopicsDone}/{stats.subtopicsTotal} subtopics
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Pace & ETA</div>
              <div className="mt-0.5 font-serif text-2xl text-[#163a2e] tabular-nums">{stats.targetDateLabel}</div>
              <div className="font-mono text-[10px] text-[#5c5c57] tabular-nums">
                ~{stats.remainingHours}h left · {stats.estimatedWeeks}w
              </div>
            </div>
            <label className="col-span-2 flex items-center justify-between gap-3 border-t border-[#e2e1dc] pt-2.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                Weekly study hours
              </span>
              <input
                type="number"
                min={1}
                max={60}
                value={state.weeklyHours}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    weeklyHours: Math.max(1, Math.min(60, Number(e.target.value) || 8)),
                  }))
                }
                className="w-20 rounded-md border border-[#e2e1dc] bg-white px-2 py-1 text-right font-mono text-xs text-[#111110] tabular-nums outline-none focus:border-[#163a2e]"
              />
            </label>
          </div>
        </div>

        {/* Segmented progress bar */}
        <div className="space-y-1.5">
          <div className="flex h-2 overflow-hidden rounded-full bg-[#f2f2ee]">
            <div className="h-full bg-[#163a2e] transition-all duration-300" style={{ width: `${masteredBarPct}%` }} />
            <div className="h-full bg-[#5f8273] transition-all duration-300" style={{ width: `${practicedBarPct}%` }} />
            <div className="h-full bg-amber-600 transition-all duration-300" style={{ width: `${learningBarPct}%` }} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-[#5c5c57] tabular-nums">
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#163a2e]" /> Mastered ({stats.counts.mastered})</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#5f8273]" /> Practiced ({stats.counts.practiced})</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-600" /> Learning ({stats.counts.learning})</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#e2e1dc]" /> Todo ({stats.counts.not_started})</span>
            {stats.counts.skipped > 0 && <span>Skipped ({stats.counts.skipped})</span>}
            <span className="ml-auto">Projects: {stats.projectsDone}/{stats.projectsTotal}</span>
          </div>
        </div>

        {/* View switcher + action toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e2e1dc] pt-3.5 print:hidden">
          <div className="flex max-w-full overflow-x-auto rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            {([
              { id: "map", label: "Skill Map", icon: MapIcon },
              { id: "curriculum", label: "Curriculum", icon: ListChecks },
              { id: "projects", label: `Projects (${stats.projectsDone}/${stats.projectsTotal})`, icon: FolderGit2 },
              { id: "log", label: "Study Log", icon: Clock },
              { id: "custom", label: "Custom Gap Plan", icon: Layers },
            ] as const).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-[4px] px-2.5 py-1.5 transition ${
                  view === id ? "bg-white text-[#111110] shadow-xs" : "text-[#5c5c57] hover:text-[#111110]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" onClick={exportMarkdown} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
              <FileText className="h-3.5 w-3.5" /> MD
            </button>
            <button type="button" onClick={exportJson} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
              <Download className="h-3.5 w-3.5" /> JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              <Upload className="h-3.5 w-3.5" /> Import
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                void importJson(e.target.files?.[0] ?? null);
                e.currentTarget.value = "";
              }}
            />
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
              <Printer className="h-3.5 w-3.5" /> Print
            </button>
            <button type="button" onClick={resetCurrentRole} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs text-[#5c5c57] hover:text-rose-700">
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>
      </section>

      {/* Filter & Resume/JD Gap Overlay bar (shown on Map & Curriculum views) */}
      {(view === "map" || view === "curriculum") && (
        <section className="grid gap-2.5 rounded-[10px] border border-[#e2e1dc] bg-white p-3.5 lg:grid-cols-12 print:hidden">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8c8c85]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topics, tools, or concepts (e.g. pgvector, TLS, OIDC)..."
              className={`${INPUT_CLS} pl-8`}
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | "remaining" | TopicStatus)}
            className={`${INPUT_CLS} lg:col-span-2`}
          >
            <option value="all">All statuses</option>
            <option value="remaining">Remaining only</option>
            <option value="not_started">Not started</option>
            <option value="learning">Learning</option>
            <option value="practiced">Practiced</option>
            <option value="mastered">Mastered</option>
            <option value="skipped">Skipped</option>
          </select>
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as "all" | TopicPriority)}
            className={`${INPUT_CLS} lg:col-span-2`}
          >
            <option value="all">All priorities</option>
            <option value="core">Core / Must-know</option>
            <option value="recommended">Recommended</option>
            <option value="optional">Optional</option>
          </select>
          <div className="flex items-center gap-2 lg:col-span-4">
            <input
              value={gapInput}
              onChange={(e) => setGapInput(e.target.value)}
              placeholder="Gap overlay skills (e.g. Redis, OIDC, k6)"
              className={INPUT_CLS}
            />
            {gapMatchCount > 0 && (
              <button
                type="button"
                onClick={() => setOnlyGaps((v) => !v)}
                className={`shrink-0 rounded-md border px-2.5 py-2 font-mono text-[10px] font-medium ${
                  onlyGaps
                    ? "border-amber-600 bg-amber-50 text-amber-900"
                    : "border-[#e2e1dc] bg-[#fafaf8] text-[#111110] hover:border-amber-600"
                }`}
              >
                {onlyGaps ? `Gaps (${gapMatchCount}) ✓` : `Gaps (${gapMatchCount})`}
              </button>
            )}
          </div>
        </section>
      )}

      {/* VIEW 1: INTERACTIVE VISUAL SKILL MAP */}
      {view === "map" && (
        <section className="relative space-y-6 py-2">
          {filteredPhases.length === 0 ? (
            <div className="panel p-8 text-center text-sm text-[#5c5c57]">
              No topics match your current filters. Clear search or status filters to see the full map.
            </div>
          ) : (
            filteredPhases.map((phase, pIdx) => {
              const pMastered = phase.topics.filter((t) => getTopicProgress(state, t.id).status === "mastered").length;
              const pDone = Boolean(state.projectsDone[phase.id]);
              return (
                <div key={phase.id} className="relative">
                  {/* Vertical connecting spine on desktop */}
                  {pIdx < filteredPhases.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-5 top-12 bottom-[-28px] hidden w-px bg-[#cfcec6] sm:block"
                    />
                  )}

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    {/* Phase spine node */}
                    <div className="flex shrink-0 items-center gap-3 sm:w-56 sm:flex-col sm:items-start sm:gap-1.5">
                      <div className="flex items-center gap-2.5">
                        <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#163a2e] bg-white font-mono text-xs font-semibold text-[#163a2e]">
                          {String(phase.number).padStart(2, "0")}
                        </span>
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                            Phase {phase.number} · {phase.estWeeks}
                          </div>
                          <h3 className="font-serif text-xl leading-tight text-[#111110]">
                            {phase.title}
                          </h3>
                        </div>
                      </div>
                      <p className="hidden text-xs leading-relaxed text-[#5c5c57] sm:block sm:pl-12">
                        {phase.subtitle}
                      </p>
                      <div className="hidden font-mono text-[10px] text-[#5c5c57] sm:block sm:pl-12 tabular-nums">
                        {pMastered}/{phase.topics.length} mastered
                      </div>
                    </div>

                    {/* Topic node grid */}
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className={`grid gap-2.5 sm:grid-cols-2 ${phase.topics.length === 4 || phase.topics.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
                        {phase.topics.map((topic) => {
                          const rec = getTopicProgress(state, topic.id);
                          const hits = gapMatches[topic.id] ?? [];
                          const subDone = topic.subtopics.filter((s) => rec.subtopicsDone.includes(s)).length;
                          const isMastered = rec.status === "mastered";
                          const isLearning = rec.status === "learning";
                          const isPracticed = rec.status === "practiced";
                          return (
                            <button
                              key={topic.id}
                              type="button"
                              onClick={() => setActiveTopicId(topic.id)}
                              className={`group flex min-w-0 flex-col justify-between rounded-[10px] border p-3.5 text-left transition ${
                                isMastered
                                  ? "border-[#163a2e] bg-[#eef3f0]/80"
                                  : isPracticed
                                    ? "border-[#163a2e]/40 bg-[#f6f9f7]"
                                    : isLearning
                                      ? "border-amber-600/45 bg-amber-50/50"
                                      : hits.length > 0
                                        ? "border-amber-500/60 bg-white hover:border-[#163a2e]"
                                        : "border-[#e2e1dc] bg-white hover:border-[#163a2e]"
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${PRIORITY_META[topic.priority]}`}>
                                    {topic.priority}
                                  </span>
                                  <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-medium ${STATUS_META[rec.status].pill}`}>
                                    {STATUS_META[rec.status].short}
                                  </span>
                                </div>
                                <div className="mt-2 text-[13px] font-semibold leading-snug text-[#111110] group-hover:text-[#163a2e]">
                                  {topic.title}
                                </div>
                                <div className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#5c5c57]">
                                  {topic.summary}
                                </div>
                                {hits.length > 0 && (
                                  <div className="mt-2 inline-flex rounded border border-amber-600/30 bg-amber-50 px-1.5 py-0.5 font-mono text-[9px] text-amber-900">
                                    Gap: {hits.slice(0, 2).join(", ")}
                                  </div>
                                )}
                              </div>
                              <div className="mt-3 flex items-center justify-between border-t border-[#e2e1dc]/80 pt-2 font-mono text-[10px] text-[#5c5c57] tabular-nums">
                                <span>~{topic.estHours}h · {subDone}/{topic.subtopics.length}</span>
                                <span>{topic.resources.length} res →</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Phase Milestone Capstone strip */}
                      <div className={`flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] border border-dashed px-4 py-2.5 text-xs ${
                        pDone ? "border-[#163a2e]/50 bg-[#eef3f0]/60" : "border-[#cfcec6] bg-[#fafaf8]"
                      }`}>
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#163a2e]">
                            Milestone Capstone:
                          </span>{" "}
                          <strong className="text-[#111110]">{phase.milestoneProject.title}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleProject(phase.id)}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium ${
                            pDone ? "bg-[#163a2e] text-white" : "border border-[#e2e1dc] bg-white text-[#111110] hover:bg-[#f2f2ee]"
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" /> {pDone ? "Built" : "Mark built"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* VIEW 2: DETAILED CURRICULUM LIST */}
      {view === "curriculum" && (
        <section className="space-y-4">
          {filteredPhases.map((phase) => {
            const collapsed = Boolean(collapsedPhases[phase.id]);
            const phaseHours = phase.topics.reduce((a, t) => a + t.estHours, 0);
            return (
              <div key={phase.id} className="panel overflow-hidden">
                <button
                  type="button"
                  onClick={() => setCollapsedPhases((prev) => ({ ...prev, [phase.id]: !prev[phase.id] }))}
                  className="flex w-full items-center justify-between gap-3 bg-[#fafaf8] px-5 py-3.5 text-left hover:bg-[#f2f2ee]/70"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#163a2e]">
                      Phase {phase.number} · {phase.estWeeks} · ~{phaseHours}h
                    </div>
                    <h3 className="font-serif text-xl text-[#111110]">{phase.title}</h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[#5c5c57]">
                    <span>{phase.topics.length} topics</span>
                    {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </button>

                {!collapsed && (
                  <div className="divide-y divide-[#e2e1dc]">
                    {phase.topics.map((topic) => {
                      const rec = getTopicProgress(state, topic.id);
                      const hits = gapMatches[topic.id] ?? [];
                      const subDone = topic.subtopics.filter((s) => rec.subtopicsDone.includes(s)).length;
                      return (
                        <div key={topic.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setActiveTopicId(topic.id)}
                                className="text-left text-[15px] font-semibold text-[#111110] hover:text-[#163a2e] hover:underline"
                              >
                                {topic.title}
                              </button>
                              <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${PRIORITY_META[topic.priority]}`}>
                                {topic.priority}
                              </span>
                              {hits.length > 0 && (
                                <span className="rounded border border-amber-600/30 bg-amber-50 px-1.5 py-0.5 font-mono text-[9px] text-amber-900">
                                  Gap: {hits.join(", ")}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#5c5c57]">{topic.summary}</p>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {topic.subtopics.slice(0, 4).map((sub) => (
                                <span key={sub} className="rounded bg-[#f2f2ee] px-2 py-0.5 text-[11px] text-[#3a3a36]">
                                  {sub}
                                </span>
                              ))}
                              {topic.subtopics.length > 4 && (
                                <span className="px-1 py-0.5 font-mono text-[10px] text-[#5c5c57]">
                                  +{topic.subtopics.length - 4} more
                                </span>
                              )}
                            </div>
                            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px]">
                              {topic.resources.slice(0, 2).map((res) => (
                                <a
                                  key={res.url}
                                  href={res.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-[#163a2e] hover:underline"
                                >
                                  {res.title} <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              ))}
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                            <select
                              aria-label={`Status for ${topic.title}`}
                              value={rec.status}
                              onChange={(e) => setTopicStatus(topic.id, e.target.value as TopicStatus)}
                              className={`rounded-md border px-2 py-1 font-mono text-[10px] font-medium outline-none ${STATUS_META[rec.status].pill}`}
                            >
                              {(["not_started", "learning", "practiced", "mastered", "skipped"] as const).map((s) => (
                                <option key={s} value={s} className="bg-white text-[#111110]">
                                  {STATUS_META[s].label}
                                </option>
                              ))}
                            </select>
                            <div className="font-mono text-[10px] text-[#5c5c57] tabular-nums">
                              ~{topic.estHours}h · {subDone}/{topic.subtopics.length} checks
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTopicId(topic.id)}
                              className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
                            >
                              Open details →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

      {/* VIEW 3: MILESTONE PROJECTS */}
      {view === "projects" && (
        <section className="grid gap-4 md:grid-cols-2">
          {activeRoadmap.phases.map((phase) => {
            const done = Boolean(state.projectsDone[phase.id]);
            return (
              <article
                key={phase.id}
                className={`flex flex-col justify-between rounded-[10px] border p-5 ${
                  done ? "border-[#163a2e]/40 bg-[#eef3f0]/50" : "border-[#e2e1dc] bg-white"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#163a2e]">
                      Phase {phase.number} Capstone · {phase.estWeeks}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleProject(phase.id)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                        done ? "bg-[#163a2e] text-white" : "border border-[#e2e1dc] bg-[#fafaf8] text-[#111110] hover:bg-[#f2f2ee]"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> {done ? "Completed" : "Mark built"}
                    </button>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl text-[#111110]">
                    {phase.milestoneProject.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#5c5c57]">
                    {phase.milestoneProject.description}
                  </p>
                  <div className="mt-3 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                      Deliverables to ship on GitHub
                    </div>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#111110]">
                      {phase.milestoneProject.deliverables.map((d) => (
                        <li key={d} className="flex items-start gap-2">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#163a2e]" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e1dc] pt-3 text-xs">
                  <span className="text-[#5c5c57]">Covers {phase.topics.length} topics in Phase {phase.number}</span>
                  <Link href="/resume" className="font-medium text-[#163a2e] hover:underline">
                    Feature in Resume Studio →
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* VIEW 4: STUDY LOG & STREAK */}
      {view === "log" && (
        <section className="grid gap-4 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addStudyLog({
                topicTitle: logTopicTitle,
                hours: Number(logHours) || 1,
                note: logNote,
              });
              setLogTopicTitle("");
              setLogNote("");
            }}
            className="panel space-y-3 p-5 lg:col-span-5"
          >
            <h3 className="font-serif text-2xl text-[#111110]">Log a study session</h3>
            <p className="text-xs text-[#5c5c57]">
              Track focused hours locally to build consistency and verify real progress against your weekly target.
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-2.5 text-center">
                <div className="font-serif text-xl text-[#111110] tabular-nums">{streak.totalHours}h</div>
                <div className="font-mono text-[9px] uppercase text-[#5c5c57]">Total logged</div>
              </div>
              <div className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-2.5 text-center">
                <div className="font-serif text-xl text-[#163a2e] tabular-nums">{streak.currentStreak}d</div>
                <div className="font-mono text-[9px] uppercase text-[#5c5c57]">Current streak</div>
              </div>
              <div className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-2.5 text-center">
                <div className="font-serif text-xl text-[#111110] tabular-nums">{streak.activeDays}</div>
                <div className="font-mono text-[9px] uppercase text-[#5c5c57]">Active days</div>
              </div>
            </div>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Topic or project</span>
              <input
                value={logTopicTitle}
                onChange={(e) => setLogTopicTitle(e.target.value)}
                placeholder="e.g. PostgreSQL EXPLAIN ANALYZE"
                className={INPUT_CLS}
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Hours</span>
              <input
                type="number"
                step="0.25"
                min="0.25"
                max="16"
                value={logHours}
                onChange={(e) => setLogHours(e.target.value)}
                className={`${INPUT_CLS} font-mono tabular-nums`}
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">What did you build or learn?</span>
              <textarea
                rows={3}
                value={logNote}
                onChange={(e) => setLogNote(e.target.value)}
                placeholder="Benchmarked composite index on 200k rows; reduced p95 from 410ms to 8ms."
                className={INPUT_CLS}
              />
            </label>
            <button type="submit" className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e]">
              <Plus className="h-4 w-4" /> Save session
            </button>
          </form>

          <div className="panel p-5 lg:col-span-7">
            <h3 className="font-serif text-2xl text-[#111110]">Session history</h3>
            {state.studyLogs.length === 0 ? (
              <p className="mt-3 text-sm text-[#5c5c57]">
                No sessions logged yet. Log your first focused block or click <strong>+ Log 1h</strong> inside any topic drawer.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#e2e1dc]">
                {state.studyLogs.map((entry) => (
                  <li key={entry.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] text-[#5c5c57] tabular-nums">{entry.date}</span>
                        <span className="text-[13px] font-semibold text-[#111110]">{entry.topicTitle}</span>
                        <span className="rounded border border-[#163a2e]/20 bg-[#eef3f0] px-1.5 py-0.5 font-mono text-[10px] text-[#163a2e] tabular-nums">
                          {entry.hours}h
                        </span>
                      </div>
                      {entry.note && <p className="mt-1 text-xs text-[#5c5c57]">{entry.note}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          studyLogs: prev.studyLogs.filter((l) => l.id !== entry.id),
                        }))
                      }
                      aria-label="Delete log entry"
                      className="shrink-0 rounded p-1 text-[#8c8c85] hover:bg-[#f2f2ee] hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* VIEW 5: CUSTOM SKILL-GAP PLAN (preserves /api/roadmap flow for arbitrary ATS missing keywords) */}
      {view === "custom" && (
        <section className="space-y-4">
          <form onSubmit={(e) => void buildCustomPlan(e)} className="panel grid gap-3 p-5 sm:grid-cols-12">
            <label className="block sm:col-span-4">
              <span className="mb-1 block font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Target role
              </span>
              <input value={customRole} onChange={(e) => setCustomRole(e.target.value)} className={INPUT_CLS} />
            </label>
            <label className="block sm:col-span-6">
              <span className="mb-1 block font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Missing or custom skills (comma-separated)
              </span>
              <input
                value={gapInput}
                onChange={(e) => setGapInput(e.target.value)}
                placeholder="GraphQL, Terraform, Redis, Kafka, gRPC"
                className={INPUT_CLS}
              />
            </label>
            <div className="flex items-end sm:col-span-2">
              <button
                type="submit"
                disabled={customLoading}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
              >
                <Wrench className="h-3.5 w-3.5" />
                {customLoading ? "Building..." : "Build plan"}
              </button>
            </div>
          </form>

          {customItems.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {customItems.map((item) => {
                const isDone = Boolean(customDone[item.id]);
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col justify-between rounded-[10px] border p-5 ${
                      isDone ? "border-[#163a2e]/30 bg-[#eef3f0]/60" : "border-[#e2e1dc] bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${LEVEL_BADGE[item.level]}`}>
                          {item.level}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomDone((prev) => {
                              const next = { ...prev, [item.id]: !prev[item.id] };
                              try { localStorage.setItem("cp_roadmap_done", JSON.stringify(next)); } catch { /* ignore */ }
                              return next;
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                            isDone ? "bg-[#163a2e] text-white" : "border border-[#e2e1dc] bg-[#fafaf8] text-[#111110]"
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> {isDone ? "Done" : "Mark done"}
                        </button>
                      </div>
                      <h3 className="mt-3 font-serif text-xl capitalize text-[#111110]">{item.skill}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5c5c57]">{item.goal}</p>
                      <div className="mt-3 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-xs text-[#3a3a36]">
                        <strong className="text-[#111110]">Project:</strong> {item.projectIdea}
                      </div>
                      <textarea
                        rows={2}
                        value={customNotes[item.id] ?? ""}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomNotes((prev) => {
                            const next = { ...prev, [item.id]: val };
                            try { localStorage.setItem("cp_roadmap_notes", JSON.stringify(next)); } catch { /* ignore */ }
                            return next;
                          });
                        }}
                        placeholder="Notes..."
                        className="mt-3 w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-[11px] text-[#111110] outline-none focus:border-[#163a2e]"
                      />
                    </div>
                    <div className="mt-4 space-y-1.5 border-t border-[#e2e1dc] pt-3">
                      {item.resources.map((res) => (
                        <a
                          key={res.url}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 text-xs font-medium text-[#163a2e] hover:underline"
                        >
                          <span className="truncate">{res.label}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Slide-over Topic Detail Drawer */}
      <RoadmapTopicDrawer
        role={activeRoadmap}
        topic={activeTopic}
        progress={activeTopic ? getTopicProgress(state, activeTopic.id) : { status: "not_started", subtopicsDone: [], note: "", proofUrl: "", updatedAt: "" }}
        gapHits={activeTopic ? gapMatches[activeTopic.id] ?? [] : []}
        onClose={() => setActiveTopicId(null)}
        onStatusChange={setTopicStatus}
        onToggleSubtopic={toggleSubtopic}
        onUpdateField={updateTopicField}
        onQuickLogHours={(topic, hours) =>
          addStudyLog({ topicId: topic.id, topicTitle: topic.title, hours, note: "Focused study block" })
        }
        onNavigate={(dir) => {
          const nextIdx = dir === "prev" ? activeTopicIndex - 1 : activeTopicIndex + 1;
          if (nextIdx >= 0 && nextIdx < allFlatTopics.length) {
            setActiveTopicId(allFlatTopics[nextIdx]!.id);
          }
        }}
        hasPrev={activeTopicIndex > 0}
        hasNext={activeTopicIndex >= 0 && activeTopicIndex < allFlatTopics.length - 1}
      />
    </div>
  );
}
