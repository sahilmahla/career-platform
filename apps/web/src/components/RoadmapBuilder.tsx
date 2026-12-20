"use client";

import {
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { RoadmapTopicDrawer } from "@/components/RoadmapTopicDrawer";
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
  TopicProgressRecord,
  TopicStatus,
} from "@/modules/roadmap/types";

type TabMode = "learn" | "projects" | "log" | "custom";

export function RoadmapBuilder() {
  const [state, setState] = useState<RoadmapStoreState>(DEFAULT_ROADMAP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<TabMode>("learn");
  const [search, setSearch] = useState("");
  const [onlyRemaining, setOnlyRemaining] = useState(false);
  const [gapInput, setGapInput] = useState("");
  const [onlyGaps, setOnlyGaps] = useState(false);
  const [showGapBar, setShowGapBar] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Study log
  const [logTitle, setLogTitle] = useState("");
  const [logHours, setLogHours] = useState("1");
  const [logNote, setLogNote] = useState("");

  // Custom gap list (/api/roadmap)
  const [customRole, setCustomRole] = useState("Backend Engineer");
  const [customItems, setCustomItems] = useState<RoadmapItem[]>([]);
  const [customDone, setCustomDone] = useState<Record<string, boolean>>({});
  const [customLoading, setCustomLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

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
        if (Array.isArray(gaps) && gaps.length > 0) {
          setGapInput(gaps.join(", "));
          setShowGapBar(true);
        }
      }
      const legacyDone = localStorage.getItem("cp_roadmap_done");
      if (legacyDone) setCustomDone(JSON.parse(legacyDone) as Record<string, boolean>);
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!showMenu) return;
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [showMenu]);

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

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2200);
  }

  const role = useMemo(() => getRoleRoadmap(state.activeRole), [state.activeRole]);
  const flatTopics = useMemo(() => flattenRoleTopics(role), [role]);
  const stats = useMemo(() => computeRoadmapStats(role, state), [role, state]);
  const streak = useMemo(() => computeStudyStreak(state.studyLogs), [state.studyLogs]);

  const gapSkills = useMemo(
    () => gapInput.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean),
    [gapInput]
  );
  const gapMatches = useMemo(() => matchGapSkillsToRoadmap(role, gapSkills), [role, gapSkills]);
  const gapMatchCount = Object.keys(gapMatches).length;

  const nextTopic = useMemo(
    () =>
      flatTopics.find((t) => getTopicProgress(state, t.id).status === "learning") ??
      flatTopics.find((t) => t.priority === "core" && getTopicProgress(state, t.id).status === "not_started") ??
      flatTopics.find((t) => getTopicProgress(state, t.id).status === "not_started") ??
      null,
    [flatTopics, state]
  );

  const visiblePhases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return role.phases
      .map((phase) => ({
        ...phase,
        topics: phase.topics.filter((topic) => {
          const rec = getTopicProgress(state, topic.id);
          if (onlyRemaining && (rec.status === "mastered" || rec.status === "skipped")) return false;
          if (onlyGaps && !gapMatches[topic.id]) return false;
          if (q) {
            const hay = `${topic.title} ${topic.summary} ${topic.subtopics.join(" ")}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        }),
      }))
      .filter((p) => p.topics.length > 0);
  }, [role, state, search, onlyRemaining, onlyGaps, gapMatches]);

  const activeIdx = activeTopicId ? flatTopics.findIndex((t) => t.id === activeTopicId) : -1;
  const activeTopic = activeIdx >= 0 ? flatTopics[activeIdx]! : null;

  function setTopicStatus(topicId: string, status: TopicStatus) {
    updateState((prev) => ({
      ...prev,
      topics: {
        ...prev.topics,
        [topicId]: { ...getTopicProgress(prev, topicId), status, updatedAt: new Date().toISOString() },
      },
    }));
  }

  function toggleQuickDone(topicId: string) {
    const cur = getTopicProgress(state, topicId).status;
    setTopicStatus(topicId, cur === "mastered" ? "not_started" : "mastered");
  }

  function toggleSubtopic(topicId: string, sub: string) {
    updateState((prev) => {
      const existing = getTopicProgress(prev, topicId);
      const has = existing.subtopicsDone.includes(sub);
      const subtopicsDone = has
        ? existing.subtopicsDone.filter((s) => s !== sub)
        : [...existing.subtopicsDone, sub];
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
    updateState((prev) => ({
      ...prev,
      topics: {
        ...prev.topics,
        [topicId]: { ...getTopicProgress(prev, topicId), ...patch, updatedAt: new Date().toISOString() },
      },
    }));
  }

  function addLog(entry: { topicId?: string; topicTitle: string; hours: number; note: string }) {
    const h = Math.max(0.25, Math.min(24, Number(entry.hours) || 1));
    const item: StudyLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString().slice(0, 10),
      roleSlug: role.slug,
      topicId: entry.topicId,
      topicTitle: entry.topicTitle.trim() || `${role.shortTitle} study`,
      hours: h,
      note: entry.note.trim(),
    };
    updateState((prev) => ({ ...prev, studyLogs: [item, ...prev.studyLogs].slice(0, 200) }));
    flash(`Logged ${h}h`);
  }

  function toggleProject(phaseId: string) {
    updateState((prev) => ({
      ...prev,
      projectsDone: { ...prev.projectsDone, [phaseId]: !prev.projectsDone[phaseId] },
    }));
  }

  function downloadFile(name: string, content: string, type: string) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetRole() {
    updateState((prev) => {
      const nextTopics = { ...prev.topics };
      const nextProjects = { ...prev.projectsDone };
      for (const p of role.phases) {
        delete nextProjects[p.id];
        for (const t of p.topics) delete nextTopics[t.id];
      }
      return { ...prev, topics: nextTopics, projectsDone: nextProjects };
    });
    setShowMenu(false);
    flash(`Reset ${role.title}`);
  }

  async function importJson(file: File | null) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as Partial<RoadmapStoreState>;
      if (!parsed || typeof parsed !== "object" || !parsed.topics) {
        flash("Invalid JSON backup");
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
      setShowMenu(false);
      flash("Progress restored");
    } catch {
      flash("Could not read file");
    }
  }

  async function buildCustom(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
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

  function selectRole(slug: string) {
    updateState((prev) => ({ ...prev, activeRole: slug }));
    if (tab === "custom") setTab("learn");
    setActiveTopicId(null);
    setSearch("");
    setOnlyGaps(false);
  }

  return (
    <div className="min-w-0">
      {toast && (
        <div className="fixed bottom-5 left-4 right-4 z-40 rounded-md bg-[#111110] px-3.5 py-2 text-center text-xs font-medium text-white shadow-lg sm:left-auto sm:right-5 sm:text-left">
          {toast}
        </div>
      )}

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        {/* Left Role Rail (desktop) */}
        <aside className="hidden w-56 shrink-0 lg:sticky lg:top-20 lg:block">
          <p className="mb-2 px-2.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
            SkillMap Tracks
          </p>
          <nav className="space-y-0.5" aria-label="Choose role">
            {ROLE_ROADMAPS.map((r) => {
              const active = r.slug === role.slug && tab !== "custom";
              const rStats = computeRoadmapStats(r, state);
              return (
                <button
                  key={r.slug}
                  type="button"
                  onClick={() => selectRole(r.slug)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition ${
                    active
                      ? "bg-[#eef3f0] font-semibold text-[#163a2e]"
                      : "text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#111110]"
                  }`}
                >
                  <span className="truncate">{r.shortTitle}</span>
                  <span className="font-mono text-[10px] tabular-nums opacity-75">
                    {hydrated && rStats.counts.mastered > 0 ? `${rStats.completionPct}%` : rStats.totalTopics}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-[#e2e1dc] pt-3">
            <button
              type="button"
              onClick={() => setTab("custom")}
              className={`flex w-full items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                tab === "custom"
                  ? "bg-[#eef3f0] text-[#163a2e]"
                  : "text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#111110]"
              }`}
            >
              <Plus className="h-3.5 w-3.5" /> Custom skill list
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="min-w-0 flex-1 space-y-6">
          {/* Mobile role picker */}
          <div className="flex items-center gap-2 lg:hidden">
            <select
              aria-label="Choose role"
              value={tab === "custom" ? "__custom__" : role.slug}
              onChange={(e) => {
                if (e.target.value === "__custom__") setTab("custom");
                else selectRole(e.target.value);
              }}
              className="w-full rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-sm font-medium text-[#111110] outline-none focus:border-[#163a2e]"
            >
              {ROLE_ROADMAPS.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.title}
                </option>
              ))}
              <option value="__custom__">Custom skill list…</option>
            </select>
          </div>

          {tab === "custom" ? (
            <section className="space-y-5">
              <div>
                <h1 className="font-serif text-4xl leading-tight text-[#111110]">Custom skill list</h1>
                <p className="mt-1 text-sm text-[#5c5c57]">
                  Paste missing skills from any job description to generate a quick checklist.
                </p>
              </div>
              <form onSubmit={(e) => void buildCustom(e)} className="grid gap-2.5 sm:grid-cols-12">
                <input
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  placeholder="Target role"
                  className="rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-sm outline-none focus:border-[#163a2e] sm:col-span-4"
                />
                <input
                  value={gapInput}
                  onChange={(e) => setGapInput(e.target.value)}
                  placeholder="Redis, Docker, Kubernetes, System Design"
                  className="rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-sm outline-none focus:border-[#163a2e] sm:col-span-6"
                />
                <button
                  type="submit"
                  disabled={customLoading}
                  className="rounded-md bg-[#163a2e] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60 sm:col-span-2"
                >
                  {customLoading ? "…" : "Build"}
                </button>
              </form>
              {customItems.length > 0 && (
                <div className="divide-y divide-[#e2e1dc] overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white">
                  {customItems.map((item) => {
                    const done = Boolean(customDone[item.id]);
                    return (
                      <div key={item.id} className="flex items-start gap-3 px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCustomDone((prev) => {
                              const next = { ...prev, [item.id]: !prev[item.id] };
                              try { localStorage.setItem("cp_roadmap_done", JSON.stringify(next)); } catch { /* ignore */ }
                              return next;
                            })
                          }
                          aria-label={`Toggle ${item.skill}`}
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                            done ? "border-[#163a2e] bg-[#163a2e] text-white" : "border-[#cfcec6] bg-white"
                          }`}
                        >
                          {done && <Check className="h-3 w-3" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-[15px] font-medium capitalize ${done ? "text-[#8c8c85] line-through" : "text-[#111110]"}`}>
                              {item.skill}
                            </span>
                            <span className="font-mono text-[10px] uppercase text-[#5c5c57]">{item.level}</span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#5c5c57]">{item.projectIdea}</p>
                          <div className="mt-1.5 flex flex-wrap gap-3 text-xs">
                            {item.resources.map((r) => (
                              <a
                                key={r.url}
                                href={r.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-[#163a2e] hover:underline"
                              >
                                {r.label} <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Simple Role Header */}
              <header className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-2xl">
                    <h1 className="font-serif text-4xl leading-tight text-[#111110] sm:text-[44px]">
                      {role.title}
                    </h1>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[#5c5c57]">
                      {role.tagline}
                    </p>
                  </div>

                  {nextTopic && (
                    <button
                      type="button"
                      onClick={() => setActiveTopicId(nextTopic.id)}
                      className="shrink-0 rounded-md bg-[#163a2e] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e]"
                    >
                      {getTopicProgress(state, nextTopic.id).status === "learning"
                        ? "Continue"
                        : "Start"}: {nextTopic.title} →
                    </button>
                  )}
                </div>

                {/* Calm inline progress bar */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs text-[#5c5c57]">
                  <div className="flex items-center gap-2.5">
                    <div className="h-1.5 w-32 overflow-hidden rounded-full bg-[#e2e1dc] sm:w-44">
                      <div
                        className="h-full rounded-full bg-[#163a2e] transition-all duration-300"
                        style={{ width: `${hydrated ? stats.completionPct : 0}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-medium text-[#111110] tabular-nums">
                      {hydrated ? stats.counts.mastered : 0}/{stats.activeTopics} done
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums">
                    ~{stats.remainingHours}h left · {stats.estimatedWeeks} wks at{" "}
                    <input
                      type="number"
                      min={1}
                      max={60}
                      aria-label="Weekly study hours"
                      value={state.weeklyHours}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          weeklyHours: Math.max(1, Math.min(60, Number(e.target.value) || 8)),
                        }))
                      }
                      className="w-8 rounded border border-transparent bg-transparent text-center font-mono text-[11px] text-[#111110] underline decoration-[#cfcec6] outline-none focus:border-[#163a2e] focus:bg-white focus:no-underline"
                    />
                    h/wk
                  </span>
                  {hydrated && streak.totalHours > 0 && (
                    <span className="font-mono text-[11px] tabular-nums">
                      {streak.totalHours}h logged · {streak.currentStreak}d streak
                    </span>
                  )}
                </div>
              </header>

              {/* Minimal underline tabs + quiet actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e1dc]">
                <div className="flex items-center gap-5 text-[13px] font-medium">
                  {([
                    { id: "learn", label: "Checklist" },
                    { id: "projects", label: `Projects (${stats.projectsDone}/${stats.projectsTotal})` },
                    { id: "log", label: "Study Log" },
                  ] as const).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`-mb-px border-b-2 pb-2.5 transition ${
                        tab === t.id
                          ? "border-[#163a2e] text-[#111110]"
                          : "border-transparent text-[#5c5c57] hover:text-[#111110]"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 pb-2">
                  {tab === "learn" && (
                    <>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c8c85]" />
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search…"
                          className="w-36 rounded-md border border-[#e2e1dc] bg-white py-1 pl-7 pr-2 text-xs outline-none focus:w-48 focus:border-[#163a2e] sm:w-44"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setOnlyRemaining((v) => !v)}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                          onlyRemaining
                            ? "border-[#163a2e] bg-[#eef3f0] text-[#163a2e]"
                            : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
                        }`}
                      >
                        Todo only
                      </button>
                    </>
                  )}

                  <div className="relative" ref={menuRef}>
                    <button
                      type="button"
                      onClick={() => setShowMenu((v) => !v)}
                      aria-label="More actions"
                      className="rounded-md border border-[#e2e1dc] bg-white p-1.5 text-[#5c5c57] hover:text-[#111110]"
                    >
                      <MoreHorizontal className="h-3.5 w-3.5" />
                    </button>
                    {showMenu && (
                      <div className="absolute right-0 z-30 mt-1.5 w-48 overflow-hidden rounded-md border border-[#e2e1dc] bg-white py-1 text-xs shadow-lg">
                        <button
                          type="button"
                          onClick={() => {
                            setShowGapBar((v) => !v);
                            setShowMenu(false);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#111110] hover:bg-[#fafaf8]"
                        >
                          <Search className="h-3.5 w-3.5 text-[#5c5c57]" /> Highlight skill gaps
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadFile(`skillmap-${role.slug}.md`, exportRoadmapMarkdown(role, state), "text/markdown;charset=utf-8");
                            setShowMenu(false);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#111110] hover:bg-[#fafaf8]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#5c5c57]" /> Export Markdown
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            downloadFile(`skillmap-backup.json`, JSON.stringify(state, null, 2), "application/json");
                            setShowMenu(false);
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#111110] hover:bg-[#fafaf8]"
                        >
                          <Download className="h-3.5 w-3.5 text-[#5c5c57]" /> Export JSON backup
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#111110] hover:bg-[#fafaf8]"
                        >
                          <Upload className="h-3.5 w-3.5 text-[#5c5c57]" /> Import JSON backup
                        </button>
                        <div className="my-1 border-t border-[#e2e1dc]" />
                        <button
                          type="button"
                          onClick={resetRole}
                          className="flex w-full items-center gap-2 px-3 py-2 text-left text-rose-700 hover:bg-rose-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Reset {role.shortTitle}
                        </button>
                      </div>
                    )}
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
                  </div>
                </div>
              </div>

              {/* Optional Resume Gap Overlay */}
              {tab === "learn" && showGapBar && (
                <div className="flex flex-wrap items-center gap-2 rounded-md border border-[#e2e1dc] bg-white px-3.5 py-2.5 text-xs">
                  <input
                    value={gapInput}
                    onChange={(e) => setGapInput(e.target.value)}
                    placeholder="Paste missing skills (e.g. Redis, OIDC, k6) to highlight matching topics…"
                    className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-[#8c8c85]"
                  />
                  {gapMatchCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setOnlyGaps((v) => !v)}
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                        onlyGaps
                          ? "border-amber-600 bg-amber-50 text-amber-900"
                          : "border-[#e2e1dc] text-[#111110]"
                      }`}
                    >
                      {gapMatchCount} match{gapMatchCount === 1 ? "" : "es"} {onlyGaps ? "only ✓" : ""}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowGapBar(false);
                      setOnlyGaps(false);
                    }}
                    className="text-[#8c8c85] hover:text-[#111110]"
                  >
                    Hide
                  </button>
                </div>
              )}

              {/* TAB 1: CLEAN CHECKLIST */}
              {tab === "learn" && (
                <div className="space-y-8">
                  {visiblePhases.length === 0 ? (
                    <p className="rounded-[10px] border border-[#e2e1dc] bg-white p-8 text-center text-sm text-[#5c5c57]">
                      No topics match your filter.
                    </p>
                  ) : (
                    visiblePhases.map((phase) => {
                      const phaseDone = phase.topics.filter(
                        (t) => getTopicProgress(state, t.id).status === "mastered"
                      ).length;
                      const capDone = Boolean(state.projectsDone[phase.id]);
                      return (
                        <section key={phase.id} className="space-y-2">
                          <div className="flex items-baseline justify-between gap-2 px-1">
                            <h2 className="flex items-baseline gap-2.5 text-[16px] font-semibold text-[#111110]">
                              <span className="font-mono text-xs font-medium text-[#163a2e]">
                                {String(phase.number).padStart(2, "0")}
                              </span>
                              <span>{phase.title}</span>
                            </h2>
                            <span className="shrink-0 font-mono text-[11px] text-[#5c5c57] tabular-nums">
                              {phaseDone}/{phase.topics.length} · {phase.estWeeks}
                            </span>
                          </div>

                          <div className="divide-y divide-[#e2e1dc] overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white">
                            {phase.topics.map((topic) => {
                              const rec = getTopicProgress(state, topic.id);
                              const isDone = rec.status === "mastered";
                              const isLearning = rec.status === "learning";
                              const isSkipped = rec.status === "skipped";
                              const hits = gapMatches[topic.id] ?? [];
                              return (
                                <div
                                  key={topic.id}
                                  className={`group flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-[#fafaf8] ${
                                    isSkipped ? "opacity-55" : ""
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleQuickDone(topic.id)}
                                    aria-label={isDone ? `Mark ${topic.title} not done` : `Mark ${topic.title} done`}
                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                      isDone
                                        ? "border-[#163a2e] bg-[#163a2e] text-white"
                                        : isLearning
                                          ? "border-amber-600 bg-amber-50"
                                          : "border-[#cfcec6] bg-white hover:border-[#163a2e]"
                                    }`}
                                  >
                                    {isDone && <Check className="h-3 w-3" />}
                                    {isLearning && <span className="h-2 w-2 rounded-full bg-amber-600" />}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setActiveTopicId(topic.id)}
                                    className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
                                  >
                                    <div className="min-w-0">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span
                                          className={`text-[14px] font-medium leading-snug ${
                                            isDone
                                              ? "text-[#8c8c85] line-through"
                                              : "text-[#111110] group-hover:text-[#163a2e]"
                                          }`}
                                        >
                                          {topic.title}
                                        </span>
                                        {hits.length > 0 && (
                                          <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] text-amber-900">
                                            gap
                                          </span>
                                        )}
                                      </div>
                                      <p className="mt-0.5 truncate text-[12px] text-[#5c5c57]">
                                        {topic.summary}
                                      </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] text-[#8c8c85] tabular-nums">
                                      <span className="hidden sm:inline">{topic.estHours}h</span>
                                      <ChevronRight className="h-4 w-4 text-[#cfcec6] transition group-hover:translate-x-0.5 group-hover:text-[#163a2e]" />
                                    </div>
                                  </button>
                                </div>
                              );
                            })}

                            {/* Quiet Capstone Footer Row */}
                            <div className="flex items-center justify-between gap-3 bg-[#fafaf8] px-4 py-2.5 text-xs">
                              <button
                                type="button"
                                onClick={() => toggleProject(phase.id)}
                                className="flex min-w-0 items-center gap-2.5 text-left"
                              >
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                    capDone
                                      ? "border-[#163a2e] bg-[#163a2e] text-white"
                                      : "border-[#cfcec6] bg-white"
                                  }`}
                                >
                                  {capDone && <Check className="h-2.5 w-2.5" />}
                                </span>
                                <span className={`truncate ${capDone ? "text-[#8c8c85] line-through" : "text-[#3a3a36]"}`}>
                                  <strong className="font-medium text-[#111110]">Project:</strong>{" "}
                                  {phase.milestoneProject.title}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setTab("projects")}
                                className="shrink-0 font-mono text-[10px] text-[#163a2e] hover:underline"
                              >
                                Details
                              </button>
                            </div>
                          </div>
                        </section>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB 2: PROJECTS */}
              {tab === "projects" && (
                <div className="divide-y divide-[#e2e1dc] overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white">
                  {role.phases.map((phase) => {
                    const done = Boolean(state.projectsDone[phase.id]);
                    return (
                      <div key={phase.id} className="flex items-start gap-3.5 p-5">
                        <button
                          type="button"
                          onClick={() => toggleProject(phase.id)}
                          aria-label={`Mark ${phase.milestoneProject.title} built`}
                          className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                            done ? "border-[#163a2e] bg-[#163a2e] text-white" : "border-[#cfcec6] bg-white"
                          }`}
                        >
                          {done && <Check className="h-3 w-3" />}
                        </button>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                            Phase {phase.number} · {phase.estWeeks}
                          </div>
                          <h3 className={`font-serif text-2xl ${done ? "text-[#8c8c85] line-through" : "text-[#111110]"}`}>
                            {phase.milestoneProject.title}
                          </h3>
                          <p className="text-[13px] leading-relaxed text-[#5c5c57]">
                            {phase.milestoneProject.description}
                          </p>
                          <ul className="space-y-1 pt-1 text-xs text-[#3a3a36]">
                            {phase.milestoneProject.deliverables.map((d) => (
                              <li key={d} className="flex items-center gap-2">
                                <span className="h-1 w-1 rounded-full bg-[#163a2e]" />
                                {d}
                              </li>
                            ))}
                          </ul>
                          <div className="pt-1">
                            <Link href="/resume" className="text-xs font-medium text-[#163a2e] hover:underline">
                              Add to Resume Studio →
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TAB 3: STUDY LOG */}
              {tab === "log" && (
                <div className="space-y-5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addLog({ topicTitle: logTitle, hours: Number(logHours) || 1, note: logNote });
                      setLogTitle("");
                      setLogNote("");
                    }}
                    className="grid gap-2.5 rounded-[10px] border border-[#e2e1dc] bg-white p-4 sm:grid-cols-12"
                  >
                    <input
                      value={logTitle}
                      onChange={(e) => setLogTitle(e.target.value)}
                      placeholder="What did you study?"
                      className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-sm outline-none focus:border-[#163a2e] sm:col-span-5"
                    />
                    <input
                      value={logNote}
                      onChange={(e) => setLogNote(e.target.value)}
                      placeholder="Quick note (optional)"
                      className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-sm outline-none focus:border-[#163a2e] sm:col-span-4"
                    />
                    <input
                      type="number"
                      step="0.25"
                      min="0.25"
                      max="16"
                      value={logHours}
                      onChange={(e) => setLogHours(e.target.value)}
                      className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-2 font-mono text-sm tabular-nums outline-none focus:border-[#163a2e] sm:col-span-1"
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-[#163a2e] px-3 py-2 text-sm font-medium text-white hover:bg-[#1e4d3e] sm:col-span-2"
                    >
                      Log
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-6 px-1 text-xs text-[#5c5c57]">
                    <span><strong className="font-mono text-[#111110]">{streak.totalHours}h</strong> logged</span>
                    <span><strong className="font-mono text-[#163a2e]">{streak.currentStreak}d</strong> streak</span>
                    <span><strong className="font-mono text-[#111110]">{streak.activeDays}</strong> active days</span>
                  </div>

                  {state.studyLogs.length === 0 ? (
                    <p className="rounded-[10px] border border-[#e2e1dc] bg-white p-8 text-center text-sm text-[#5c5c57]">
                      No sessions logged yet.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#e2e1dc] overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white">
                      {state.studyLogs.map((entry) => (
                        <li key={entry.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                          <div className="min-w-0">
                            <span className="mr-2 font-mono text-[11px] text-[#8c8c85] tabular-nums">{entry.date}</span>
                            <span className="font-medium text-[#111110]">{entry.topicTitle}</span>
                            {entry.note && <p className="mt-0.5 text-xs text-[#5c5c57]">{entry.note}</p>}
                          </div>
                          <div className="flex shrink-0 items-center gap-3">
                            <span className="font-mono text-xs text-[#163a2e] tabular-nums">{entry.hours}h</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateState((prev) => ({
                                  ...prev,
                                  studyLogs: prev.studyLogs.filter((l) => l.id !== entry.id),
                                }))
                              }
                              aria-label="Delete"
                              className="text-[#8c8c85] hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Topic Detail Sheet */}
      <RoadmapTopicDrawer
        role={role}
        topic={activeTopic}
        progress={
          activeTopic
            ? getTopicProgress(state, activeTopic.id)
            : { status: "not_started", subtopicsDone: [], note: "", proofUrl: "", updatedAt: "" }
        }
        gapHits={activeTopic ? gapMatches[activeTopic.id] ?? [] : []}
        onClose={() => setActiveTopicId(null)}
        onStatusChange={setTopicStatus}
        onToggleSubtopic={toggleSubtopic}
        onUpdateField={updateTopicField}
        onQuickLogHours={(topic, hours) =>
          addLog({ topicId: topic.id, topicTitle: topic.title, hours, note: "" })
        }
        onNavigate={(dir) => {
          const next = dir === "prev" ? activeIdx - 1 : activeIdx + 1;
          if (next >= 0 && next < flatTopics.length) setActiveTopicId(flatTopics[next]!.id);
        }}
        hasPrev={activeIdx > 0}
        hasNext={activeIdx >= 0 && activeIdx < flatTopics.length - 1}
      />
    </div>
  );
}
