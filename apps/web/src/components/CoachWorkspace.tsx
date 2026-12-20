"use client";

import {
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  Plus,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  COACH_STORAGE_KEY,
  applyCoachPrompt,
  createBlankBoard,
  exportBoardMarkdown,
  type CardColumn,
  type CoachBoard,
  type CoachCard,
} from "@/modules/coach/engine";

const STARTER_PROMPTS = [
  "I want to become a backend engineer in 10 weeks, 8h/week, I already know Python",
  "Build me a plan for AI engineer, 6h/week",
  "Add Docker, PostgreSQL, and System Design",
];

const COLUMNS: Array<{ id: CardColumn; label: string }> = [
  { id: "todo", label: "Up Next" },
  { id: "learning", label: "Learning" },
  { id: "done", label: "Done" },
];

export function CoachWorkspace() {
  const [boards, setBoards] = useState<CoachBoard[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [undoStack, setUndoStack] = useState<CoachBoard[]>([]);
  const [input, setInput] = useState("");
  const [quickCard, setQuickCard] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(COACH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CoachBoard[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setBoards(parsed);
          setActiveId(parsed[0]!.id);
          setHydrated(true);
          return;
        }
      }
    } catch {
      // ignore
    }
    const blank = createBlankBoard("My Plan");
    setBoards([blank]);
    setActiveId(blank.id);
    setHydrated(true);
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

  function replaceActive(updated: CoachBoard, saveUndo = true) {
    if (saveUndo && board) {
      setUndoStack((prev) => [board, ...prev].slice(0, 15));
    }
    persist(boards.map((b) => (b.id === updated.id ? updated : b)));
  }

  function sendPrompt(text?: string) {
    if (!board) return;
    const msg = (text ?? input).trim();
    if (!msg) return;
    const { board: next } = applyCoachPrompt(board, msg);
    replaceActive(next, true);
    setInput("");
  }

  function undo() {
    const prev = undoStack[0];
    if (!prev) return;
    setUndoStack((s) => s.slice(1));
    persist(boards.map((b) => (b.id === prev.id ? prev : b)));
  }

  function newBoard() {
    const fresh = createBlankBoard(`Plan ${boards.length + 1}`);
    persist([fresh, ...boards]);
    setActiveId(fresh.id);
    setUndoStack([]);
    setExpandedId(null);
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
    setExpandedId(null);
  }

  function moveCard(cardId: string, dir: -1 | 1) {
    if (!board) return;
    const order: CardColumn[] = ["todo", "learning", "done"];
    const nextCards = board.cards.map((c) => {
      if (c.id !== cardId) return c;
      const idx = order.indexOf(c.column);
      const nextCol = order[Math.max(0, Math.min(2, idx + dir))]!;
      return { ...c, column: nextCol };
    });
    replaceActive({ ...board, cards: nextCards, updatedAt: new Date().toISOString() }, true);
  }

  function removeCard(cardId: string) {
    if (!board) return;
    replaceActive(
      { ...board, cards: board.cards.filter((c) => c.id !== cardId), updatedAt: new Date().toISOString() },
      true,
    );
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

  function addQuickCard(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!board || !quickCard.trim()) return;
    const card: CoachCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: quickCard.trim(),
      kind: "skill",
      column: "todo",
      hours: 6,
      note: "",
      resources: [],
    };
    replaceActive({ ...board, cards: [card, ...board.cards], updatedAt: new Date().toISOString() }, true);
    setQuickCard("");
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

  const remHours = board.cards.filter((c) => c.column !== "done").reduce((a, c) => a + c.hours, 0);
  const doneCount = board.cards.filter((c) => c.column === "done").length;
  const estWks = remHours > 0 ? Math.max(1, Math.ceil(remHours / Math.max(1, board.weeklyHours))) : 0;

  return (
    <div className="space-y-4">
      {/* Top Board Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e1dc] pb-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <select
            aria-label="Select learning board"
            value={board.id}
            onChange={(e) => {
              setActiveId(e.target.value);
              setUndoStack([]);
              setExpandedId(null);
            }}
            className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#111110] outline-none focus:border-[#163a2e]"
          >
            {boards.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.cards.length})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={newBoard}
            className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            <Plus className="h-3.5 w-3.5" /> New board
          </button>
          {board.cards.length > 0 && (
            <span className="font-mono text-[11px] text-[#5c5c57] tabular-nums">
              {doneCount}/{board.cards.length} done · ~{remHours}h left · {estWks}w at {board.weeklyHours}h/wk
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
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
              <Download className="h-3.5 w-3.5" /> Export MD
            </button>
          )}
          <button
            type="button"
            onClick={deleteCurrentBoard}
            className="rounded-md border border-[#e2e1dc] bg-white p-1.5 text-[#8c8c85] hover:text-rose-700"
            title="Delete this board"
            aria-label="Delete board"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Chat + Live Editable Board */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* LEFT: Conversational Coach Chat */}
        <section className="flex min-w-0 flex-col overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white lg:col-span-5 lg:h-[calc(100vh-12rem)] lg:min-h-[520px]">
          <div className="border-b border-[#e2e1dc] px-4 py-3">
            <h1 className="font-serif text-2xl leading-none text-[#111110]">Coach</h1>
            <p className="mt-1 text-xs text-[#5c5c57]">
              Chat to build or reshape your board — add, remove, pace, or paste a job description.
            </p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {board.messages.length === 0 ? (
              <div className="space-y-3 pt-4">
                <p className="text-sm text-[#3a3a36]">
                  No prebuilt checklist here. Tell me what you want to learn, your weekly hours, or paste a job posting — I&apos;ll build your board live.
                </p>
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Try a prompt</p>
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendPrompt(p)}
                      className="block w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-left text-xs text-[#111110] transition hover:border-[#163a2e] hover:bg-[#eef3f0]/60"
                    >
                      &ldquo;{p}&rdquo;
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              board.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[90%] whitespace-pre-line rounded-[10px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                      m.role === "user"
                        ? "bg-[#163a2e] text-white"
                        : "border border-[#e2e1dc] bg-[#fafaf8] text-[#111110]"
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.changes && m.changes.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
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
                </div>
              ))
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
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendPrompt();
                  }
                }}
                placeholder='Tell Coach what to change (e.g. "add Redis", "remove Git", "I have 6h/week")…'
                className="min-w-0 flex-1 resize-none rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#163a2e] text-white transition hover:bg-[#1e4d3e] disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 font-mono text-[10px] text-[#8c8c85]">
              Saved in your browser · Instant local planner (zero paid API spend)
            </p>
          </form>
        </section>

        {/* RIGHT: Live Editable Board */}
        <section className="min-w-0 space-y-3 lg:col-span-7">
          <form onSubmit={addQuickCard} className="flex gap-2">
            <input
              value={quickCard}
              onChange={(e) => setQuickCard(e.target.value)}
              placeholder="Quick-add a topic or task directly to Up Next…"
              className="min-w-0 flex-1 rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>

          {board.cards.length === 0 ? (
            <div className="flex min-h-[360px] items-center justify-center rounded-[10px] border border-dashed border-[#cfcec6] bg-[#fafaf8] p-8 text-center">
              <div className="max-w-sm space-y-2">
                <p className="font-serif text-2xl text-[#111110]">Blank board</p>
                <p className="text-xs leading-relaxed text-[#5c5c57]">
                  Chat on the left to generate a plan from scratch, paste a job description, or add cards one by one above.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-3">
              {COLUMNS.map((col, colIdx) => {
                const colCards = board.cards.filter((c) => c.column === col.id);
                return (
                  <div
                    key={col.id}
                    className="flex min-w-0 flex-col rounded-[10px] border border-[#e2e1dc] bg-[#fafaf8]"
                  >
                    <div className="flex items-center justify-between border-b border-[#e2e1dc] px-3 py-2.5">
                      <span className="text-xs font-semibold text-[#111110]">{col.label}</span>
                      <span className="font-mono text-[10px] text-[#5c5c57] tabular-nums">
                        {colCards.length}
                      </span>
                    </div>

                    <div className="flex-1 space-y-2 p-2.5">
                      {colCards.length === 0 ? (
                        <p className="px-1 py-6 text-center text-[11px] text-[#8c8c85]">Empty</p>
                      ) : (
                        colCards.map((card) => {
                          const expanded = expandedId === card.id;
                          return (
                            <article
                              key={card.id}
                              className="rounded-md border border-[#e2e1dc] bg-white p-3 transition hover:border-[#163a2e]/40"
                            >
                              <button
                                type="button"
                                onClick={() => setExpandedId(expanded ? null : card.id)}
                                className="w-full text-left"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span
                                    className={`text-[13px] font-medium leading-snug ${
                                      col.id === "done" ? "text-[#8c8c85] line-through" : "text-[#111110]"
                                    }`}
                                  >
                                    {card.title}
                                  </span>
                                  <span className="shrink-0 font-mono text-[10px] text-[#8c8c85] tabular-nums">
                                    {card.hours}h
                                  </span>
                                </div>
                                {card.kind === "project" && (
                                  <span className="mt-1 inline-block rounded bg-[#eef3f0] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#163a2e]">
                                    Project
                                  </span>
                                )}
                              </button>

                              {expanded && (
                                <div className="mt-2.5 space-y-2 border-t border-[#f2f2ee] pt-2.5 text-xs">
                                  <textarea
                                    rows={2}
                                    value={card.note}
                                    onChange={(e) => updateCard(card.id, { note: e.target.value })}
                                    placeholder="Add notes…"
                                    className="w-full rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1 text-[11px] outline-none focus:border-[#163a2e]"
                                  />
                                  {card.practiceTask && (
                                    <p className="text-[11px] text-[#5c5c57]">
                                      <strong className="text-[#111110]">Try:</strong> {card.practiceTask}
                                    </p>
                                  )}
                                  {card.resources.length > 0 && (
                                    <ul className="space-y-1">
                                      {card.resources.map((r) => (
                                        <li key={r.url}>
                                          <a
                                            href={r.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#163a2e] hover:underline"
                                          >
                                            {r.title} <ExternalLink className="h-2.5 w-2.5" />
                                          </a>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                  <label className="flex items-center justify-between gap-2 pt-1 font-mono text-[10px] text-[#5c5c57]">
                                    <span>Est. hours</span>
                                    <input
                                      type="number"
                                      min={1}
                                      max={100}
                                      value={card.hours}
                                      onChange={(e) =>
                                        updateCard(card.id, { hours: Math.max(1, Number(e.target.value) || 1) })
                                      }
                                      className="w-14 rounded border border-[#e2e1dc] px-1.5 py-0.5 text-right tabular-nums"
                                    />
                                  </label>
                                </div>
                              )}

                              <div className="mt-2.5 flex items-center justify-between gap-1 border-t border-[#f2f2ee] pt-2">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={colIdx === 0}
                                    onClick={() => moveCard(card.id, -1)}
                                    aria-label="Move left"
                                    className="rounded border border-[#e2e1dc] p-1 text-[#5c5c57] hover:bg-[#f2f2ee] disabled:opacity-30"
                                  >
                                    <ArrowLeft className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={colIdx === 2}
                                    onClick={() => moveCard(card.id, 1)}
                                    aria-label="Move right"
                                    className="rounded border border-[#e2e1dc] p-1 text-[#5c5c57] hover:bg-[#f2f2ee] disabled:opacity-30"
                                  >
                                    <ArrowRight className="h-3 w-3" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeCard(card.id)}
                                  aria-label="Delete card"
                                  className="rounded p-1 text-[#8c8c85] hover:text-rose-700"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </article>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
