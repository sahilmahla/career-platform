"use client";

import { Plus, RefreshCw, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import type { CoachConfig, LearnerLevel } from "@/modules/coach/engine";
import type {
  LearningStyle,
  ResourceCostPref,
  ResourceFormat,
} from "@/modules/coach/resources";

interface Props {
  config: CoachConfig;
  weeklyHours: number;
  targetWeeks: number | null;
  onClose: () => void;
  onSaveOnly: (cfg: CoachConfig, weeklyHours: number, targetWeeks: number | null) => void;
  onRebuild: (cfg: CoachConfig, weeklyHours: number, targetWeeks: number | null) => void;
}

const ROLE_CHIPS = [
  "Backend Engineer",
  "Frontend Engineer",
  "Full-Stack Engineer",
  "AI / LLM Engineer",
  "Platform / DevOps",
  "Cloud Architect",
  "Data Engineer",
  "Security Engineer",
  "QA / SDET",
  "System Design",
];

const LEVELS: Array<{ id: LearnerLevel; label: string }> = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Intermediate" },
  { id: "experienced", label: "Experienced" },
  { id: "switcher", label: "Career switcher" },
];

const STYLES: Array<{ id: LearningStyle; label: string }> = [
  { id: "balanced", label: "Balanced" },
  { id: "hands_on", label: "Hands-on" },
  { id: "reading", label: "Docs & books" },
  { id: "video", label: "Video courses" },
  { id: "interview", label: "Interview prep" },
];

const COST_PREFS: Array<{ id: ResourceCostPref; label: string }> = [
  { id: "free_only", label: "Free only" },
  { id: "free_first", label: "Free first" },
  { id: "all", label: "Include paid" },
];

const FORMATS: ResourceFormat[] = ["docs", "course", "lab", "book", "guide", "video", "spec"];

export function CoachConfigDrawer({
  config,
  weeklyHours: initialHours,
  targetWeeks: initialWeeks,
  onClose,
  onSaveOnly,
  onRebuild,
}: Props) {
  const [draft, setDraft] = useState<CoachConfig>({
    ...config,
    knownSkills: [...config.knownSkills],
    focusTopics: [...config.focusTopics],
    preferredFormats: [...config.preferredFormats],
  });
  const [weeklyHours, setWeeklyHours] = useState(initialHours);
  const [targetWeeks, setTargetWeeks] = useState<string>(initialWeeks ? String(initialWeeks) : "");
  const [knownInput, setKnownInput] = useState("");
  const [focusInput, setFocusInput] = useState("");

  function toggleFormat(fmt: ResourceFormat) {
    setDraft((prev) => ({
      ...prev,
      preferredFormats: prev.preferredFormats.includes(fmt)
        ? prev.preferredFormats.filter((x) => x !== fmt)
        : [...prev.preferredFormats, fmt],
    }));
  }

  function addTag(kind: "knownSkills" | "focusTopics", value: string) {
    const clean = value.trim();
    if (!clean) return;
    setDraft((prev) => {
      if (prev[kind].some((t) => t.toLowerCase() === clean.toLowerCase())) return prev;
      return { ...prev, [kind]: [...prev[kind], clean] };
    });
    if (kind === "knownSkills") setKnownInput("");
    else setFocusInput("");
  }

  const parsedWeeks = targetWeeks.trim() ? Math.max(1, Math.min(104, Number(targetWeeks) || 1)) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111110]/25 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Configure Coach plan"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col border-l border-[#e2e1dc] bg-[#fafaf8] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[#e2e1dc] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#163a2e]" />
            <h2 className="font-serif text-2xl leading-none text-[#111110]">Configure plan</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close configuration"
            className="rounded-md p-1.5 text-[#5c5c57] hover:bg-[#f2f2ee]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 text-xs">
          {/* Target role / topic */}
          <div className="space-y-2">
            <label className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Target role or custom topic
            </label>
            <input
              value={draft.targetRole}
              onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
              placeholder="e.g. Backend Engineer, Rust async, AI / LLM Engineer…"
              className="w-full rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-sm text-[#111110] outline-none focus:border-[#163a2e]"
            />
            <div className="flex flex-wrap gap-1.5">
              {ROLE_CHIPS.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setDraft({ ...draft, targetRole: role })}
                  className={`rounded border px-2 py-0.5 text-[11px] transition ${
                    draft.targetRole.toLowerCase() === role.toLowerCase()
                      ? "border-[#163a2e] bg-[#163a2e] text-white"
                      : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:border-[#163a2e]/50 hover:text-[#111110]"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                Hours / wk
              </span>
              <input
                type="number"
                min={1}
                max={60}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Math.max(1, Math.min(60, Number(e.target.value) || 1)))}
                className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 tabular-nums outline-none focus:border-[#163a2e]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                Target wks
              </span>
              <input
                type="number"
                min={1}
                max={104}
                placeholder="Open"
                value={targetWeeks}
                onChange={(e) => setTargetWeeks(e.target.value)}
                className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 tabular-nums outline-none focus:border-[#163a2e]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                Days / wk
              </span>
              <input
                type="number"
                min={1}
                max={7}
                value={draft.studyDaysPerWeek}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    studyDaysPerWeek: Math.max(1, Math.min(7, Number(e.target.value) || 5)),
                  })
                }
                className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 tabular-nums outline-none focus:border-[#163a2e]"
              />
            </label>
          </div>

          {/* Level */}
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Current level
            </span>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {LEVELS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, level: l.id })}
                  className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition ${
                    draft.level === l.id
                      ? "border-[#163a2e] bg-[#163a2e] text-white"
                      : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Learning style */}
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Learning style
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, learningStyle: s.id })}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                    draft.learningStyle === s.id
                      ? "border-[#163a2e] bg-[#eef3f0] text-[#163a2e]"
                      : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Resource preferences */}
          <div className="space-y-2 rounded-[8px] border border-[#e2e1dc] bg-white p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Resource preferences
            </span>
            <div className="flex flex-wrap gap-1.5">
              {COST_PREFS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setDraft({ ...draft, costPref: c.id })}
                  className={`rounded border px-2.5 py-1 text-[11px] font-medium ${
                    draft.costPref === c.id
                      ? "border-[#163a2e] bg-[#163a2e] text-white"
                      : "border-[#e2e1dc] bg-[#fafaf8] text-[#5c5c57]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="pt-1">
              <p className="mb-1.5 text-[11px] text-[#5c5c57]">Preferred formats (leave empty for any):</p>
              <div className="flex flex-wrap gap-1.5">
                {FORMATS.map((fmt) => {
                  const active = draft.preferredFormats.includes(fmt);
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => toggleFormat(fmt)}
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${
                        active
                          ? "border-[#163a2e] bg-[#eef3f0] text-[#163a2e]"
                          : "border-[#e2e1dc] bg-white text-[#5c5c57]"
                      }`}
                    >
                      {fmt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Known skills */}
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Skills you already know (auto-marked Done)
            </span>
            <div className="flex gap-1.5">
              <input
                value={knownInput}
                onChange={(e) => setKnownInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag("knownSkills", knownInput);
                  }
                }}
                placeholder="Add skill (e.g. Python, Git, Docker)…"
                className="min-w-0 flex-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 outline-none focus:border-[#163a2e]"
              />
              <button
                type="button"
                onClick={() => addTag("knownSkills", knownInput)}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {draft.knownSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {draft.knownSkills.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded bg-[#eef3f0] px-2 py-0.5 text-[11px] text-[#163a2e]"
                  >
                    {t}
                    <button
                      type="button"
                      aria-label={`Remove ${t}`}
                      onClick={() =>
                        setDraft({ ...draft, knownSkills: draft.knownSkills.filter((x) => x !== t) })
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Focus topics */}
          <div className="space-y-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Must-include focus topics
            </span>
            <div className="flex gap-1.5">
              <input
                value={focusInput}
                onChange={(e) => setFocusInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag("focusTopics", focusInput);
                  }
                }}
                placeholder="Add topic (e.g. Kafka, Redis, OpenTofu)…"
                className="min-w-0 flex-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 outline-none focus:border-[#163a2e]"
              />
              <button
                type="button"
                onClick={() => addTag("focusTopics", focusInput)}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            {draft.focusTopics.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {draft.focusTopics.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-white px-2 py-0.5 text-[11px] text-[#111110]"
                  >
                    {t}
                    <button
                      type="button"
                      aria-label={`Remove ${t}`}
                      onClick={() =>
                        setDraft({ ...draft, focusTopics: draft.focusTopics.filter((x) => x !== t) })
                      }
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Toggles */}
          <div className="space-y-2 border-t border-[#e2e1dc] pt-3">
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="text-[#111110]">Include hands-on capstone project</span>
              <input
                type="checkbox"
                checked={draft.includeCapstone}
                onChange={(e) => setDraft({ ...draft, includeCapstone: e.target.checked })}
                className="h-4 w-4 accent-[#163a2e]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="text-[#111110]">Split long topics to stay within weekly hours</span>
              <input
                type="checkbox"
                checked={draft.splitLongTopics}
                onChange={(e) => setDraft({ ...draft, splitLongTopics: e.target.checked })}
                className="h-4 w-4 accent-[#163a2e]"
              />
            </label>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e1dc] bg-white px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onSaveOnly(draft, weeklyHours, parsedWeeks);
              onClose();
            }}
            className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Save prefs only
          </button>
          <button
            type="button"
            onClick={() => {
              onRebuild(draft, weeklyHours, parsedWeeks);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Rebuild plan
          </button>
        </footer>
      </aside>
    </div>
  );
}
