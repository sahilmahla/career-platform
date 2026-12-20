"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarRange,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns3,
  Download,
  ExternalLink,
  FileText,
  GripVertical,
  Loader2,
  Plus,
  Send,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { CoachCardDrawer } from "@/components/CoachCardDrawer";
import { CoachConfigDrawer } from "@/components/CoachConfigDrawer";
import { CoachResourceExplorer } from "@/components/CoachResourceExplorer";
import {
  COACH_STORAGE_KEY,
  applyCoachOperations,
  applyCoachPrompt,
  autoScheduleWeeks,
  createBlankBoard,
  exportBoardMarkdown,
  getBoardStats,
  normalizeBoard,
  rebuildBoardFromConfig,
  type CardColumn,
  type CoachBoard,
  type CoachCard,
  type CoachConfig,
  type CoachOperation,
  type SavedResource,
} from "@/modules/coach/engine";

const AI_SETTINGS_KEY = "cp_coach_ai_settings_v1";

interface ByoSettings {
  provider: "gemini" | "groq" | "openrouter";
  apiKey: string;
  model: string;
}

const PROVIDER_META: Record<ByoSettings["provider"], { label: string; defaultModel: string; hint: string }> = {
  gemini: {
    label: "Google Gemini",
    defaultModel: "gemini-2.5-flash",
    hint: "Supports Google AI Studio free-tier keys.",
  },
  groq: {
    label: "Groq",
    defaultModel: "llama-3.3-70b-versatile",
    hint: "Fast open-model inference with free tier.",
  },
  openrouter: {
    label: "OpenRouter",
    defaultModel: "google/gemini-2.0-flash-exp:free",
    hint: "Use any :free model ID from OpenRouter.",
  },
};

const STARTER_PROMPTS = [
  "I want to become a backend engineer in 10 weeks, 8h/week, I already know Python",
  "Best resources for PostgreSQL and system design",
  "Build me a 4 week plan for Rust async, 6h/week",
];

const COLUMNS: Array<{ id: CardColumn; label: string }> = [
  { id: "todo", label: "Up Next" },
  { id: "learning", label: "Learning" },
  { id: "done", label: "Done" },
];

type PlanView = "timeline" | "board" | "resources";
type MobileTab = "plan" | "chat";

export function CoachWorkspace() {
  const { entitlements, openUpgradeModal } = useAuth();
  const [boards, setBoards] = useState<CoachBoard[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [undoStack, setUndoStack] = useState<CoachBoard[]>([]);
  const [view, setView] = useState<PlanView>("timeline");
  const [mobileTab, setMobileTab] = useState<MobileTab>("chat");

  const [input, setInput] = useState("");
  const [quickCard, setQuickCard] = useState("");
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [renamingBoard, setRenamingBoard] = useState(false);
  const [boardNameDraft, setBoardNameDraft] = useState("");
  const [showPaceMenu, setShowPaceMenu] = useState(false);
  const [showConfigDrawer, setShowConfigDrawer] = useState(false);
  const [showAiSettings, setShowAiSettings] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);

  const [sending, setSending] = useState(false);
  const [serverAiEnabled, setServerAiEnabled] = useState(false);
  const [byo, setByo] = useState<ByoSettings>({
    provider: "gemini",
    apiKey: "",
    model: PROVIDER_META.gemini.defaultModel,
  });
  const [aiError, setAiError] = useState<string | null>(null);

  const [dragCardId, setDragCardId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<CardColumn | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COACH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Array<Partial<CoachBoard>>;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = parsed.map((b) => normalizeBoard(b));
          setBoards(normalized);
          setActiveId(normalized[0]!.id);
          if (normalized[0]!.cards.length > 0) setMobileTab("plan");
          setHydrated(true);
        }
      }
    } catch {
      // ignore corrupted storage
    }

    try {
      const rawAi = localStorage.getItem(AI_SETTINGS_KEY);
      if (rawAi) {
        const parsedAi = JSON.parse(rawAi) as Partial<ByoSettings>;
        if (parsedAi.provider && parsedAi.provider in PROVIDER_META) {
          setByo({
            provider: parsedAi.provider,
            apiKey: typeof parsedAi.apiKey === "string" ? parsedAi.apiKey : "",
            model:
              typeof parsedAi.model === "string" && parsedAi.model.trim()
                ? parsedAi.model.trim()
                : PROVIDER_META[parsedAi.provider].defaultModel,
          });
        }
      }
    } catch {
      // ignore
    }

    setBoards((prev) => {
      if (prev.length > 0) return prev;
      const blank = createBlankBoard("My Plan");
      setActiveId(blank.id);
      return [blank];
    });
    setHydrated(true);

    fetch("/api/coach")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { serverAiEnabled?: boolean } | null) => {
        if (data?.serverAiEnabled) setServerAiEnabled(true);
      })
      .catch(() => {});
  }, []);

  const board = boards.find((b) => b.id === activeId) ?? boards[0] ?? null;

  useEffect(() => {
    if (!hydrated || !board) return;
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [board?.messages.length, hydrated, board]);

  function persist(next: CoachBoard[]) {
    setBoards(next);
    try {
      localStorage.setItem(COACH_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function saveByo(next: ByoSettings) {
    setByo(next);
    setAiError(null);
    try {
      if (next.apiKey.trim()) {
        localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(AI_SETTINGS_KEY);
      }
    } catch {
      // ignore
    }
  }

  function replaceActive(updated: CoachBoard, saveUndo = true) {
    if (saveUndo && board) {
      setUndoStack((prev) => [board, ...prev].slice(0, 20));
    }
    persist(boards.map((b) => (b.id === updated.id ? updated : b)));
  }

  const aiConnected = serverAiEnabled || byo.apiKey.trim().length >= 10;

  async function sendPrompt(text?: string) {
    if (!board || sending) return;
    const msg = (text ?? input).trim();
    if (!msg) return;
    setInput("");
    setAiError(null);

    if (aiConnected) {
      setSending(true);
      try {
        const res = await fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: msg,
            board: {
              name: board.name,
              goal: board.goal,
              weeklyHours: board.weeklyHours,
              targetWeeks: board.targetWeeks,
              cards: board.cards.slice(0, 60).map((c) => ({
                id: c.id,
                title: c.title,
                kind: c.kind,
                column: c.column,
                priority: c.priority,
                week: c.week,
                hours: c.hours,
                note: c.note.slice(0, 400),
              })),
            },
            history: board.messages.slice(-6).map((m) => ({
              role: m.role,
              text: m.text.slice(0, 1000),
            })),
            byo: byo.apiKey.trim()
              ? {
                  provider: byo.provider,
                  apiKey: byo.apiKey.trim(),
                  model: byo.model.trim() || PROVIDER_META[byo.provider].defaultModel,
                }
              : undefined,
          }),
        });

        const data = (await res.json()) as {
          available?: boolean;
          reply?: string;
          operations?: CoachOperation[];
          error?: string;
        };

        if (res.ok && data.available && data.reply) {
          const { board: updated } = applyCoachOperations(
            board,
            data.operations ?? [],
            msg,
            data.reply,
          );
          replaceActive(updated, true);
          setSending(false);
          if (updated.cards.length > 0 && board.cards.length === 0) setMobileTab("plan");
          return;
        }

        if (res.status === 402 && data.error) {
          openUpgradeModal(data.error);
          setSending(false);
          return;
        }
        if (!res.ok && data.error) {
          setAiError(`${data.error} Used the built-in planner for this message.`);
        }
      } catch {
        setAiError("Could not reach the AI provider. Used the built-in planner instead.");
      } finally {
        setSending(false);
      }
    }

    const { board: next } = applyCoachPrompt(board, msg);
    replaceActive(next, true);
    if (next.cards.length > 0 && board.cards.length === 0) setMobileTab("plan");
  }

  function undo() {
    const prev = undoStack[0];
    if (!prev) return;
    setUndoStack((s) => s.slice(1));
    persist(boards.map((b) => (b.id === prev.id ? prev : b)));
  }

  function newBoard() {
    if (entitlements.coachBoards !== null && boards.length >= entitlements.coachBoards) {
      openUpgradeModal(
        `Free plan includes ${entitlements.coachBoards} active Coach board. Upgrade for unlimited boards.`,
      );
      return;
    }
    const fresh = createBlankBoard(`Plan ${boards.length + 1}`);
    persist([fresh, ...boards]);
    setActiveId(fresh.id);
    setUndoStack([]);
    setEditingCardId(null);
    setMobileTab("chat");
  }

  function deleteCurrentBoard() {
    if (!board) return;
    const rest = boards.filter((b) => b.id !== board.id);
    if (rest.length === 0) {
      const fresh = createBlankBoard("My Plan");
      persist([fresh]);
      setActiveId(fresh.id);
    } else {
      persist(rest);
      setActiveId(rest[0]!.id);
    }
    setUndoStack([]);
    setEditingCardId(null);
  }

  function commitBoardRename() {
    if (!board) return;
    const nextName = boardNameDraft.trim();
    if (nextName && nextName !== board.name) {
      replaceActive({ ...board, name: nextName, updatedAt: new Date().toISOString() }, true);
    }
    setRenamingBoard(false);
  }

  function updatePace(weeklyHours: number, targetWeeks: number | null) {
    if (!board) return;
    const safeHours = Math.max(1, Math.min(60, weeklyHours));
    const rescheduled = autoScheduleWeeks(board.cards, safeHours);
    replaceActive(
      {
        ...board,
        weeklyHours: safeHours,
        targetWeeks,
        cards: rescheduled,
        updatedAt: new Date().toISOString(),
      },
      true,
    );
  }

  function saveConfigOnly(cfg: CoachConfig, weeklyHours: number, targetWeeks: number | null) {
    if (!board) return;
    const rescheduled = autoScheduleWeeks(board.cards, weeklyHours);
    replaceActive(
      {
        ...board,
        config: cfg,
        weeklyHours,
        targetWeeks,
        cards: rescheduled,
        updatedAt: new Date().toISOString(),
      },
      true,
    );
  }

  function rebuildFromConfig(cfg: CoachConfig, weeklyHours: number, targetWeeks: number | null) {
    if (!board) return;
    const { board: rebuilt } = rebuildBoardFromConfig(board, cfg, weeklyHours, targetWeeks);
    replaceActive(rebuilt, true);
    setView("timeline");
    setMobileTab("plan");
  }

  function saveResourceToBoard(res: Omit<SavedResource, "id" | "done">) {
    if (!board) return;
    if (board.savedResources.some((s) => s.url.toLowerCase() === res.url.toLowerCase())) return;
    const next: SavedResource = {
      ...res,
      id: `sres-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      done: false,
    };
    replaceActive(
      {
        ...board,
        savedResources: [next, ...board.savedResources],
        updatedAt: new Date().toISOString(),
      },
      false,
    );
  }

  function toggleSavedResourceDone(id: string) {
    if (!board) return;
    replaceActive(
      {
        ...board,
        savedResources: board.savedResources.map((s) =>
          s.id === id ? { ...s, done: !s.done } : s,
        ),
        updatedAt: new Date().toISOString(),
      },
      false,
    );
  }

  function removeSavedResource(id: string) {
    if (!board) return;
    replaceActive(
      {
        ...board,
        savedResources: board.savedResources.filter((s) => s.id !== id),
        updatedAt: new Date().toISOString(),
      },
      false,
    );
  }

  function attachResourceToCard(cardId: string, res: { title: string; url: string }) {
    if (!board) return;
    replaceActive(
      {
        ...board,
        cards: board.cards.map((c) => {
          if (c.id !== cardId) return c;
          if (c.resources.some((r) => r.url.toLowerCase() === res.url.toLowerCase())) return c;
          return { ...c, resources: [...c.resources, res] };
        }),
        updatedAt: new Date().toISOString(),
      },
      true,
    );
  }

  function createCardFromResource(res: { title: string; url: string; note: string }) {
    if (!board) return;
    if (
      entitlements.coachCardsPerBoard !== null &&
      board.cards.length >= entitlements.coachCardsPerBoard
    ) {
      openUpgradeModal(
        `Free plan allows up to ${entitlements.coachCardsPerBoard} cards per board. Upgrade for unlimited cards.`,
      );
      return;
    }
    const card: CoachCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: res.title,
      kind: "skill",
      column: "todo",
      priority: "core",
      week: 1,
      hours: Math.min(6, board.weeklyHours),
      note: res.note,
      resources: [{ title: res.title, url: res.url }],
      subtasks: [
        { id: `st-${Date.now()}-0`, text: "Work through the resource and take notes", done: false },
        { id: `st-${Date.now()}-1`, text: "Build one small hands-on example", done: false },
      ],
      tags: ["resource"],
    };
    const nextCards = autoScheduleWeeks([card, ...board.cards], board.weeklyHours);
    replaceActive({ ...board, cards: nextCards, updatedAt: new Date().toISOString() }, true);
    setView("timeline");
    setMobileTab("plan");
  }

  function setCardColumn(cardId: string, col: CardColumn) {
    if (!board) return;
    const nextCards = board.cards.map((c) => (c.id === cardId ? { ...c, column: col } : c));
    replaceActive({ ...board, cards: nextCards, updatedAt: new Date().toISOString() }, true);
  }

  function cycleCardDone(card: CoachCard) {
    setCardColumn(card.id, card.column === "done" ? "todo" : "done");
  }

  function moveCardDir(cardId: string, dir: -1 | 1) {
    if (!board) return;
    const order: CardColumn[] = ["todo", "learning", "done"];
    const target = board.cards.find((c) => c.id === cardId);
    if (!target) return;
    const nextIdx = Math.max(0, Math.min(2, order.indexOf(target.column) + dir));
    setCardColumn(cardId, order[nextIdx]!);
  }

  function removeCard(cardId: string) {
    if (!board) return;
    const remaining = autoScheduleWeeks(
      board.cards.filter((c) => c.id !== cardId),
      board.weeklyHours,
    );
    replaceActive({ ...board, cards: remaining, updatedAt: new Date().toISOString() }, true);
  }

  function updateCard(cardId: string, patch: Partial<CoachCard>) {
    if (!board) return;
    replaceActive(
      {
        ...board,
        cards: board.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
        updatedAt: new Date().toISOString(),
      },
      false,
    );
  }

  function addQuickCard(e?: React.FormEvent, defaultTitle = "") {
    e?.preventDefault();
    if (!board) return;
    if (
      entitlements.coachCardsPerBoard !== null &&
      board.cards.length >= entitlements.coachCardsPerBoard
    ) {
      openUpgradeModal(
        `Free plan allows up to ${entitlements.coachCardsPerBoard} cards per board. Upgrade for unlimited cards.`,
      );
      return;
    }
    const title = (quickCard || defaultTitle).trim();
    if (!title) return;
    const card: CoachCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      kind: "skill",
      column: "todo",
      priority: "core",
      week: 1,
      hours: 4,
      note: "",
      resources: [],
      subtasks: [],
      tags: [],
    };
    const nextCards = autoScheduleWeeks([card, ...board.cards], board.weeklyHours);
    replaceActive({ ...board, cards: nextCards, updatedAt: new Date().toISOString() }, true);
    setQuickCard("");
    setEditingCardId(card.id);
  }

  function exportMd() {
    if (!board) return;
    const blob = new Blob([exportBoardMarkdown(board)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${board.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "coach-plan"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!board) return null;

  const stats = getBoardStats(board);
  const editingCard = editingCardId ? board.cards.find((c) => c.id === editingCardId) ?? null : null;
  const activeCards = board.cards.filter((c) => c.column !== "done");
  const doneCards = board.cards.filter((c) => c.column === "done");
  const weekNumbers = [...new Set(activeCards.map((c) => c.week))].sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="space-y-2.5 border-b border-[#e2e1dc] pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {renamingBoard ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitBoardRename();
                }}
                className="flex items-center gap-1"
              >
                <input
                  autoFocus
                  value={boardNameDraft}
                  onChange={(e) => setBoardNameDraft(e.target.value)}
                  onBlur={commitBoardRename}
                  className="rounded-md border border-[#163a2e] bg-white px-2.5 py-1 text-sm font-semibold text-[#111110] outline-none"
                />
              </form>
            ) : (
              <select
                aria-label="Select learning board"
                value={board.id}
                onChange={(e) => {
                  setActiveId(e.target.value);
                  setUndoStack([]);
                  setEditingCardId(null);
                }}
                className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#111110] outline-none focus:border-[#163a2e]"
              >
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.cards.length})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                setBoardNameDraft(board.name);
                setRenamingBoard(true);
              }}
              className="rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-[#5c5c57] hover:border-[#e2e1dc] hover:bg-white hover:text-[#111110]"
            >
              Rename
            </button>

            <button
              type="button"
              onClick={newBoard}
              className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>

            {/* Pace / Target popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowPaceMenu((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 font-mono text-[11px] text-[#3a3a36] tabular-nums hover:border-[#163a2e]/50"
              >
                <Clock className="h-3 w-3 text-[#5c5c57]" />
                {board.weeklyHours}h/wk{board.targetWeeks ? ` · ${board.targetWeeks}w target` : ""}
              </button>
              {showPaceMenu && (
                <div className="absolute left-0 top-full z-30 mt-1.5 w-60 rounded-[10px] border border-[#e2e1dc] bg-white p-3 shadow-lg">
                  <div className="space-y-2.5 text-xs">
                    <label className="block space-y-1">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
                        Hours per week
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={board.weeklyHours}
                        onChange={(e) =>
                          updatePace(Number(e.target.value) || 1, board.targetWeeks)
                        }
                        className="w-full rounded border border-[#e2e1dc] px-2 py-1 tabular-nums outline-none focus:border-[#163a2e]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
                        Target weeks (optional)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={104}
                        placeholder="No limit"
                        value={board.targetWeeks ?? ""}
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          updatePace(board.weeklyHours, v ? Math.max(1, Number(v) || 1) : null);
                        }}
                        className="w-full rounded border border-[#e2e1dc] px-2 py-1 tabular-nums outline-none focus:border-[#163a2e]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPaceMenu(false)}
                      className="w-full rounded bg-[#163a2e] py-1.5 text-[11px] font-medium text-white hover:bg-[#1e4d3e]"
                    >
                      Apply &amp; reschedule
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* View toggle */}
            <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5">
              <button
                type="button"
                onClick={() => setView("timeline")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
                  view === "timeline"
                    ? "bg-white text-[#111110] shadow-xs"
                    : "text-[#5c5c57] hover:text-[#111110]"
                }`}
              >
                <CalendarRange className="h-3.5 w-3.5" /> Timeline
              </button>
              <button
                type="button"
                onClick={() => setView("board")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
                  view === "board"
                    ? "bg-white text-[#111110] shadow-xs"
                    : "text-[#5c5c57] hover:text-[#111110]"
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" /> Board
              </button>
              <button
                type="button"
                onClick={() => setView("resources")}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition ${
                  view === "resources"
                    ? "bg-white text-[#111110] shadow-xs"
                    : "text-[#5c5c57] hover:text-[#111110]"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" /> Resources
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowConfigDrawer(true)}
              className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
              title="Configure level, style, resources, known skills, and focus topics"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Configure
            </button>

            <button
              type="button"
              onClick={() => setShowAiSettings(true)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
                aiConnected
                  ? "border-[#163a2e]/30 bg-[#eef3f0] text-[#163a2e]"
                  : "border-[#e2e1dc] bg-white text-[#5c5c57] hover:text-[#111110]"
              }`}
              title="Connect optional free-tier AI key"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {aiConnected ? "AI on" : "Model"}
            </button>

            {undoStack.length > 0 && (
              <button
                type="button"
                onClick={undo}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Undo2 className="h-3.5 w-3.5" /> Undo
              </button>
            )}
            {board.cards.length > 0 && (
              <button
                type="button"
                onClick={exportMd}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Download className="h-3.5 w-3.5" /> Export
              </button>
            )}
            <button
              type="button"
              onClick={deleteCurrentBoard}
              className="rounded-md border border-[#e2e1dc] bg-white p-1.5 text-[#8c8c85] hover:text-rose-700"
              title="Delete board"
              aria-label="Delete board"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Thin progress summary bar */}
        {board.cards.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="h-1.5 w-36 overflow-hidden rounded-full bg-[#e2e1dc]">
              <div
                className="h-full rounded-full bg-[#163a2e] transition-all"
                style={{ width: `${stats.progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-[#5c5c57] tabular-nums">
              {stats.done}/{stats.total} done ({stats.progressPct}%) · {stats.remainingHours}h left · ~{stats.estimatedWeeks}w
            </span>
            {!entitlements.isPaid && entitlements.coachCardsPerBoard !== null && (
              <button
                type="button"
                onClick={() => openUpgradeModal("Upgrade for unlimited Coach boards, cards, and built-in AI coaching.")}
                className="rounded border border-[#e2e1dc] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5c5c57] hover:border-[#163a2e] hover:text-[#163a2e]"
              >
                Free · {boards.length}/{entitlements.coachBoards} board · {board.cards.length}/{entitlements.coachCardsPerBoard} cards
              </button>
            )}
            {stats.budgetHours !== null && (
              stats.overBudgetHours > 0 ? (
                <button
                  type="button"
                  onClick={() => sendPrompt(`Make it fit in ${board.targetWeeks} weeks`)}
                  className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-800 hover:bg-amber-100"
                >
                  {stats.overBudgetHours}h over {board.targetWeeks}w target · Trim to fit
                </button>
              ) : (
                <span className="rounded border border-[#163a2e]/20 bg-[#eef3f0] px-2 py-0.5 font-mono text-[10px] text-[#163a2e]">
                  Fits {board.targetWeeks}w budget ({stats.remainingHours}/{stats.budgetHours}h)
                </span>
              )
            )}
          </div>
        )}
      </div>

      {/* Mobile Tab Switcher */}
      <div className="flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className={`flex-1 rounded py-1.5 text-xs font-medium ${
            mobileTab === "chat" ? "bg-white text-[#111110] shadow-xs" : "text-[#5c5c57]"
          }`}
        >
          Coach Chat
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("plan")}
          className={`flex-1 rounded py-1.5 text-xs font-medium ${
            mobileTab === "plan" ? "bg-white text-[#111110] shadow-xs" : "text-[#5c5c57]"
          }`}
        >
          Plan ({board.cards.length})
        </button>
      </div>

      {/* Split Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT: Coach Chat */}
        <section
          className={`${
            mobileTab === "chat" ? "flex" : "hidden"
          } min-w-0 flex-col overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white lg:sticky lg:top-20 lg:col-span-4 lg:flex lg:h-[calc(100vh-10.5rem)] lg:min-h-[540px]`}
        >
          <div className="flex items-center justify-between border-b border-[#e2e1dc] px-4 py-3">
            <div>
              <h1 className="font-serif text-2xl leading-none text-[#111110]">Coach</h1>
              <p className="mt-1 text-xs text-[#5c5c57]">
                Describe a goal, paste a JD, or ask to reshape your weeks.
              </p>
            </div>
            {aiConnected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#eef3f0] px-2 py-0.5 font-mono text-[10px] text-[#163a2e]">
                <Sparkles className="h-2.5 w-2.5" /> Live AI
              </span>
            )}
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {board.messages.length === 0 ? (
              <div className="space-y-4 pt-2">
                <p className="text-[13px] leading-relaxed text-[#3a3a36]">
                  Start from a blank slate. Tell me what you want to learn, how many hours you have, and what you already know — I&apos;ll schedule a realistic week-by-week plan.
                </p>
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
                    Starter prompts
                  </p>
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendPrompt(p)}
                      className="block w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-left text-xs leading-snug text-[#111110] transition hover:border-[#163a2e] hover:bg-[#eef3f0]/60"
                    >
                      &ldquo;{p}&rdquo;
                    </button>
                  ))}
                </div>
                <p className="text-[11px] leading-relaxed text-[#8c8c85]">
                  Try later: <span className="text-[#5c5c57]">&ldquo;Make it fit in 6 weeks&rdquo;</span>,{" "}
                  <span className="text-[#5c5c57]">&ldquo;I already know Docker and Git&rdquo;</span>,{" "}
                  <span className="text-[#5c5c57]">&ldquo;Move SQL to Week 1&rdquo;</span>, or paste a full job description.
                </p>
              </div>
            ) : (
              board.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[92%] whitespace-pre-line rounded-[10px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      m.role === "user"
                        ? "bg-[#163a2e] text-white"
                        : "border border-[#e2e1dc] bg-[#fafaf8] text-[#111110]"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.changes && m.changes.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {m.changes.map((ch) => (
                        <span
                          key={ch}
                          className="rounded border border-[#163a2e]/20 bg-[#eef3f0] px-1.5 py-0.5 font-mono text-[10px] text-[#163a2e]"
                        >
                          {ch}
                        </span>
                      ))}
                    </div>
                  )}
                  {m.recommendedResources && m.recommendedResources.length > 0 && (
                    <div className="mt-1.5 w-full max-w-[95%] space-y-1.5">
                      {m.recommendedResources.map((r) => (
                        <div
                          key={r.url}
                          className="rounded-md border border-[#e2e1dc] bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#163a2e] hover:underline"
                            >
                              <span>{r.title}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                            <span className="shrink-0 rounded bg-[#eef3f0] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#163a2e]">
                              {r.format} · {r.cost}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-snug text-[#5c5c57]">{r.whyBest}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {m.actions && m.actions.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.actions.map((act) => (
                        <button
                          key={act.label}
                          type="button"
                          onClick={() => sendPrompt(act.prompt)}
                          className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111110] transition hover:border-[#163a2e] hover:text-[#163a2e]"
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {sending && (
              <div className="inline-flex items-center gap-2 rounded-[10px] border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-xs text-[#5c5c57]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#163a2e]" /> Updating your plan…
              </div>
            )}
            {aiError && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                {aiError}
              </p>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt();
            }}
            className="border-t border-[#e2e1dc] bg-[#fafaf8] p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={composerRef}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendPrompt();
                  }
                }}
                placeholder='Ask Coach to build, trim, explain, or paste a JD…'
                className="min-w-0 flex-1 resize-none rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#163a2e] text-white transition hover:bg-[#1e4d3e] disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#8c8c85]">
              <span>Saved locally in your browser</span>
              <button
                type="button"
                onClick={() => setShowAiSettings(true)}
                className="font-mono hover:text-[#163a2e] hover:underline"
              >
                {serverAiEnabled
                  ? "Server AI connected"
                  : byo.apiKey.trim()
                    ? `${PROVIDER_META[byo.provider].label} connected`
                    : "Built-in planner · Connect AI key"}
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT: Interactive Timeline / Kanban Board */}
        <section
          className={`${
            mobileTab === "plan" ? "block" : "hidden"
          } min-w-0 space-y-3 lg:col-span-8 lg:block`}
        >
          <form onSubmit={(e) => addQuickCard(e)} className="flex gap-2">
            <input
              value={quickCard}
              onChange={(e) => setQuickCard(e.target.value)}
              placeholder="Add a skill, topic, or project directly to your plan…"
              className="min-w-0 flex-1 rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add card
            </button>
          </form>

          {view === "resources" ? (
            <CoachResourceExplorer
              cards={board.cards}
              savedResources={board.savedResources}
              defaultCostPref={board.config.costPref}
              onSaveResource={saveResourceToBoard}
              onToggleSavedDone={toggleSavedResourceDone}
              onRemoveSaved={removeSavedResource}
              onAttachToCard={attachResourceToCard}
              onCreateCardFromResource={createCardFromResource}
            />
          ) : board.cards.length === 0 ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center rounded-[10px] border border-dashed border-[#cfcec6] bg-[#fafaf8] px-6 py-12 text-center">
              <p className="font-serif text-3xl text-[#111110]">Your board starts empty</p>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#5c5c57]">
                Configure your goal, level, learning style, and resource preferences — or browse 200+ curated links directly.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfigDrawer(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Configure plan
                </button>
                <button
                  type="button"
                  onClick={() => setView("resources")}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-3.5 py-2 text-xs font-medium text-[#111110] hover:border-[#163a2e]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#163a2e]" /> Browse resources
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileTab("chat");
                    setInput("Job Description:\n");
                    setTimeout(() => composerRef.current?.focus(), 40);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-3.5 py-2 text-xs font-medium text-[#111110] hover:border-[#163a2e]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#163a2e]" /> Paste JD
                </button>
              </div>
            </div>
          ) : view === "timeline" ? (
            /* WEEK-BY-WEEK TIMELINE VIEW */
            <div className="space-y-4">
              {weekNumbers.map((wk) => {
                const wkCards = activeCards.filter((c) => c.week === wk);
                const wkHours = wkCards.reduce((a, c) => a + c.hours, 0);
                const overloaded = wkHours > board.weeklyHours * 1.25;
                const fillPct = Math.min(100, Math.round((wkHours / Math.max(1, board.weeklyHours)) * 100));

                return (
                  <div
                    key={wk}
                    className="overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f2f2ee] bg-[#fafaf8] px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#111110]">
                          Week {wk}
                        </span>
                        <span className="text-[11px] text-[#8c8c85]">
                          {wkCards.length} {wkCards.length === 1 ? "item" : "items"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#e2e1dc]">
                          <div
                            className={`h-full rounded-full ${overloaded ? "bg-amber-500" : "bg-[#163a2e]"}`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            overloaded ? "font-semibold text-amber-700" : "text-[#5c5c57]"
                          }`}
                        >
                          {wkHours}h / {board.weeklyHours}h
                        </span>
                      </div>
                    </div>

                    <div className="divide-y divide-[#f2f2ee]">
                      {wkCards.map((card) => {
                        const subDone = card.subtasks.filter((s) => s.done).length;
                        return (
                          <article
                            key={card.id}
                            className="group flex items-start gap-3 px-4 py-3 transition hover:bg-[#fafaf8]"
                          >
                            <button
                              type="button"
                              aria-label={`Mark ${card.title} done`}
                              onClick={() => cycleCardDone(card)}
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                card.column === "learning"
                                  ? "border-[#163a2e] bg-[#eef3f0] text-[#163a2e]"
                                  : "border-[#cfcec6] bg-white hover:border-[#163a2e]"
                              }`}
                            >
                              {card.column === "learning" && (
                                <span className="h-2 w-2 rounded-full bg-[#163a2e]" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingCardId(card.id)}
                                  className="text-left text-sm font-semibold text-[#111110] hover:text-[#163a2e]"
                                >
                                  {card.title}
                                </button>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {card.kind === "project" && (
                                    <span className="rounded bg-[#eef3f0] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#163a2e]">
                                      Project
                                    </span>
                                  )}
                                  {card.priority === "optional" && (
                                    <span className="rounded bg-[#f2f2ee] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#5c5c57]">
                                      Optional
                                    </span>
                                  )}
                                  {card.column === "learning" && (
                                    <span className="rounded border border-[#163a2e]/25 bg-[#eef3f0] px-1.5 py-0.5 font-mono text-[9px] text-[#163a2e]">
                                      In progress
                                    </span>
                                  )}
                                  <span className="font-mono text-[11px] text-[#8c8c85] tabular-nums">
                                    {card.hours}h
                                  </span>
                                </div>
                              </div>

                              {card.note && (
                                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5c5c57]">
                                  {card.note}
                                </p>
                              )}

                              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
                                {card.resources[0] && (
                                  <a
                                    href={card.resources[0].url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[#163a2e] hover:underline"
                                  >
                                    {card.resources[0].title}
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                )}
                                {card.subtasks.length > 0 && (
                                  <span className="font-mono text-[10px] text-[#8c8c85] tabular-nums">
                                    {subDone}/{card.subtasks.length} steps
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCardColumn(card.id, card.column === "learning" ? "todo" : "learning")
                                  }
                                  className="text-[#8c8c85] hover:text-[#163a2e]"
                                >
                                  {card.column === "learning" ? "Move to Up Next" : "Start learning"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCardId(card.id)}
                                  className="text-[#8c8c85] hover:text-[#111110]"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeCard(card.id)}
                                  aria-label={`Delete ${card.title}`}
                                  className="ml-auto text-[#cfcec6] transition hover:text-rose-700 group-hover:text-[#8c8c85]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Collapsible Completed Section */}
              {doneCards.length > 0 && (
                <div className="overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-[#fafaf8]">
                  <button
                    type="button"
                    onClick={() => setShowCompleted((v) => !v)}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-medium text-[#5c5c57] hover:text-[#111110]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {showCompleted ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                      Completed ({doneCards.length})
                    </span>
                    <span className="font-mono text-[10px] text-[#8c8c85]">Click to {showCompleted ? "hide" : "show"}</span>
                  </button>
                  {showCompleted && (
                    <div className="divide-y divide-[#e2e1dc] border-t border-[#e2e1dc] bg-white">
                      {doneCards.map((card) => (
                        <div key={card.id} className="flex items-center gap-3 px-4 py-2.5">
                          <button
                            type="button"
                            aria-label={`Mark ${card.title} not done`}
                            onClick={() => cycleCardDone(card)}
                            className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-[#163a2e] text-white"
                          >
                            <Check className="h-2.5 w-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCardId(card.id)}
                            className="min-w-0 flex-1 truncate text-left text-xs text-[#8c8c85] line-through hover:text-[#111110]"
                          >
                            {card.title}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeCard(card.id)}
                            aria-label={`Delete ${card.title}`}
                            className="text-[#8c8c85] hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* DRAG-AND-DROP KANBAN BOARD VIEW */
            <div className="grid items-start gap-3 md:grid-cols-3">
              {COLUMNS.map((col, colIdx) => {
                const colCards = board.cards
                  .filter((c) => c.column === col.id)
                  .sort((a, b) => a.week - b.week);
                const colHours = colCards.reduce((a, c) => a + c.hours, 0);
                const isOver = dragOverCol === col.id;

                return (
                  <div
                    key={col.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverCol !== col.id) setDragOverCol(col.id);
                    }}
                    onDragLeave={() => setDragOverCol((curr) => (curr === col.id ? null : curr))}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = e.dataTransfer.getData("text/plain") || dragCardId;
                      if (id) setCardColumn(id, col.id);
                      setDragCardId(null);
                      setDragOverCol(null);
                    }}
                    className={`min-w-0 rounded-[10px] border transition ${
                      isOver
                        ? "border-[#163a2e] bg-[#eef3f0]/50"
                        : "border-[#e2e1dc] bg-[#fafaf8]"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-[#e2e1dc] px-3 py-2.5">
                      <span className="text-xs font-semibold text-[#111110]">{col.label}</span>
                      <span className="font-mono text-[10px] text-[#5c5c57] tabular-nums">
                        {colCards.length} · {colHours}h
                      </span>
                    </div>

                    <div className="space-y-2 p-2.5">
                      {colCards.length === 0 ? (
                        <p className="rounded border border-dashed border-[#dcdbd4] px-2 py-5 text-center text-[11px] text-[#8c8c85]">
                          Drop a card here
                        </p>
                      ) : (
                        colCards.map((card) => (
                          <article
                            key={card.id}
                            draggable
                            onDragStart={(e) => {
                              setDragCardId(card.id);
                              e.dataTransfer.setData("text/plain", card.id);
                            }}
                            onDragEnd={() => {
                              setDragCardId(null);
                              setDragOverCol(null);
                            }}
                            className={`rounded-md border border-[#e2e1dc] bg-white p-3 transition hover:border-[#163a2e]/40 ${
                              dragCardId === card.id ? "opacity-50" : ""
                            }`}
                          >
                            <div className="flex items-start gap-1.5">
                              <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 cursor-grab text-[#cfcec6]" />
                              <button
                                type="button"
                                onClick={() => setEditingCardId(card.id)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <span
                                  className={`block text-[13px] font-medium leading-snug ${
                                    col.id === "done"
                                      ? "text-[#8c8c85] line-through"
                                      : "text-[#111110]"
                                  }`}
                                >
                                  {card.title}
                                </span>
                                <span className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-[#8c8c85] tabular-nums">
                                  <span>Wk {card.week}</span>
                                  <span>·</span>
                                  <span>{card.hours}h</span>
                                  {card.kind === "project" && (
                                    <span className="rounded bg-[#eef3f0] px-1 text-[#163a2e]">
                                      proj
                                    </span>
                                  )}
                                  {card.resources.length > 0 && (
                                    <span>· {card.resources.length} link{card.resources.length > 1 ? "s" : ""}</span>
                                  )}
                                </span>
                              </button>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between border-t border-[#f2f2ee] pt-2">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={colIdx === 0}
                                  onClick={() => moveCardDir(card.id, -1)}
                                  aria-label="Move left"
                                  className="rounded border border-[#e2e1dc] p-1 text-[#5c5c57] hover:bg-[#f2f2ee] disabled:opacity-30"
                                >
                                  <ArrowLeft className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={colIdx === 2}
                                  onClick={() => moveCardDir(card.id, 1)}
                                  aria-label="Move right"
                                  className="rounded border border-[#e2e1dc] p-1 text-[#5c5c57] hover:bg-[#f2f2ee] disabled:opacity-30"
                                >
                                  <ArrowRight className="h-3 w-3" />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeCard(card.id)}
                                aria-label={`Delete ${card.title}`}
                                className="rounded p-1 text-[#8c8c85] hover:text-rose-700"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Plan Configuration Drawer */}
      {showConfigDrawer && (
        <CoachConfigDrawer
          config={board.config}
          weeklyHours={board.weeklyHours}
          targetWeeks={board.targetWeeks}
          onClose={() => setShowConfigDrawer(false)}
          onSaveOnly={saveConfigOnly}
          onRebuild={rebuildFromConfig}
        />
      )}

      {/* Card Detail Slide-Over Drawer */}
      {editingCard && (
        <CoachCardDrawer
          card={editingCard}
          maxWeek={stats.maxWeek}
          onClose={() => setEditingCardId(null)}
          onUpdate={updateCard}
          onDelete={removeCard}
        />
      )}

      {/* Optional AI Model Settings Modal */}
      {showAiSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/25 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Coach AI model settings"
          onClick={() => setShowAiSettings(false)}
        >
          <div
            className="w-full max-w-md space-y-4 rounded-[12px] border border-[#e2e1dc] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-serif text-2xl leading-none text-[#111110]">Model settings</h2>
                <p className="mt-1 text-xs text-[#5c5c57]">
                  Optional. Coach works locally out of the box, or connect a free-tier key for full open-ended conversation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAiSettings(false)}
                aria-label="Close settings"
                className="rounded p-1 text-[#5c5c57] hover:bg-[#f2f2ee]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {serverAiEnabled && (
              <p className="rounded-md border border-[#163a2e]/20 bg-[#eef3f0] px-3 py-2 text-xs text-[#163a2e]">
                This server already has a default AI model enabled. Leaving the key below blank uses it automatically.
              </p>
            )}

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Provider</span>
                <select
                  value={byo.provider}
                  onChange={(e) => {
                    const p = e.target.value as ByoSettings["provider"];
                    saveByo({
                      ...byo,
                      provider: p,
                      model: PROVIDER_META[p].defaultModel,
                    });
                  }}
                  className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-2 outline-none focus:border-[#163a2e]"
                >
                  {(Object.keys(PROVIDER_META) as ByoSettings["provider"][]).map((id) => (
                    <option key={id} value={id}>
                      {PROVIDER_META[id].label}
                    </option>
                  ))}
                </select>
                <span className="block text-[11px] text-[#8c8c85]">
                  {PROVIDER_META[byo.provider].hint}
                </span>
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Model ID</span>
                <input
                  value={byo.model}
                  onChange={(e) => saveByo({ ...byo, model: e.target.value })}
                  className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-2 font-mono text-[11px] outline-none focus:border-[#163a2e]"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
                  API key (stored only in this browser)
                </span>
                <input
                  type="password"
                  value={byo.apiKey}
                  onChange={(e) => saveByo({ ...byo, apiKey: e.target.value })}
                  placeholder="Paste key or leave blank for built-in planner"
                  className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-2 font-mono text-[11px] outline-none focus:border-[#163a2e]"
                />
              </label>
            </div>

            <div className="flex items-center justify-between border-t border-[#f2f2ee] pt-3">
              {byo.apiKey ? (
                <button
                  type="button"
                  onClick={() => saveByo({ ...byo, apiKey: "" })}
                  className="text-xs text-rose-700 hover:underline"
                >
                  Clear key
                </button>
              ) : (
                <span className="text-[11px] text-[#8c8c85]">Never stored on our server.</span>
              )}
              <button
                type="button"
                onClick={() => setShowAiSettings(false)}
                className="rounded-md bg-[#163a2e] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
