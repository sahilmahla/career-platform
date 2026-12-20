"use client";

import { Check, ExternalLink, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { CardColumn, CoachCard } from "@/modules/coach/engine";

interface Props {
  card: CoachCard;
  maxWeek: number;
  onClose: () => void;
  onUpdate: (cardId: string, patch: Partial<CoachCard>) => void;
  onDelete: (cardId: string) => void;
}

export function CoachCardDrawer({ card, maxWeek, onClose, onUpdate, onDelete }: Props) {
  const [newSubtask, setNewSubtask] = useState("");
  const [resTitle, setResTitle] = useState("");
  const [resUrl, setResUrl] = useState("");

  function addSubtask(e: React.FormEvent) {
    e.preventDefault();
    const text = newSubtask.trim();
    if (!text) return;
    onUpdate(card.id, {
      subtasks: [
        ...card.subtasks,
        { id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text, done: false },
      ],
    });
    setNewSubtask("");
  }

  function addResource(e: React.FormEvent) {
    e.preventDefault();
    const title = resTitle.trim();
    const url = resUrl.trim();
    if (!title || !/^https?:\/\//i.test(url)) return;
    onUpdate(card.id, { resources: [...card.resources, { title, url }] });
    setResTitle("");
    setResUrl("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111110]/25 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit ${card.title}`}
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-[#e2e1dc] bg-[#fafaf8] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[#e2e1dc] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="rounded bg-[#f2f2ee] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              {card.kind === "project" ? "Project" : "Skill"}
            </span>
            <span className="font-mono text-[11px] text-[#8c8c85]">Week {card.week}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded-md p-1.5 text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#111110]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="space-y-1.5">
            <label className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Title</label>
            <input
              value={card.title}
              onChange={(e) => onUpdate(card.id, { title: e.target.value })}
              className="w-full rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-sm font-semibold text-[#111110] outline-none focus:border-[#163a2e]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Status</span>
              <select
                value={card.column}
                onChange={(e) => onUpdate(card.id, { column: e.target.value as CardColumn })}
                className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs text-[#111110] outline-none focus:border-[#163a2e]"
              >
                <option value="todo">Up Next</option>
                <option value="learning">Learning</option>
                <option value="done">Done</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Priority</span>
              <select
                value={card.priority}
                onChange={(e) =>
                  onUpdate(card.id, { priority: e.target.value === "optional" ? "optional" : "core" })
                }
                className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs text-[#111110] outline-none focus:border-[#163a2e]"
              >
                <option value="core">Core</option>
                <option value="optional">Optional</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Week</span>
              <input
                type="number"
                min={1}
                max={Math.max(52, maxWeek + 4)}
                value={card.week}
                onChange={(e) =>
                  onUpdate(card.id, { week: Math.max(1, Math.min(52, Number(e.target.value) || 1)) })
                }
                className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs text-[#111110] tabular-nums outline-none focus:border-[#163a2e]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">Est. hours</span>
              <input
                type="number"
                min={1}
                max={120}
                value={card.hours}
                onChange={(e) =>
                  onUpdate(card.id, { hours: Math.max(1, Math.min(120, Number(e.target.value) || 1)) })
                }
                className="w-full rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs text-[#111110] tabular-nums outline-none focus:border-[#163a2e]"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
              Summary &amp; notes
            </label>
            <textarea
              rows={3}
              value={card.note}
              onChange={(e) => onUpdate(card.id, { note: e.target.value })}
              placeholder="What matters here? Key trade-offs or notes as you learn…"
              className="w-full rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-xs leading-relaxed text-[#111110] outline-none focus:border-[#163a2e]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
              Hands-on practice task
            </label>
            <textarea
              rows={2}
              value={card.practiceTask ?? ""}
              onChange={(e) => onUpdate(card.id, { practiceTask: e.target.value || undefined })}
              placeholder="Concrete thing to build or verify…"
              className="w-full rounded-md border border-[#e2e1dc] bg-white px-3 py-2 text-xs leading-relaxed text-[#111110] outline-none focus:border-[#163a2e]"
            />
          </div>

          {/* Subtasks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
                Checklist ({card.subtasks.filter((s) => s.done).length}/{card.subtasks.length})
              </span>
            </div>
            <ul className="space-y-1.5">
              {card.subtasks.map((st) => (
                <li
                  key={st.id}
                  className="flex items-start gap-2 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-2"
                >
                  <button
                    type="button"
                    aria-label={st.done ? "Mark step incomplete" : "Mark step complete"}
                    onClick={() =>
                      onUpdate(card.id, {
                        subtasks: card.subtasks.map((x) =>
                          x.id === st.id ? { ...x, done: !x.done } : x,
                        ),
                      })
                    }
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      st.done
                        ? "border-[#163a2e] bg-[#163a2e] text-white"
                        : "border-[#cfcec6] bg-white hover:border-[#163a2e]"
                    }`}
                  >
                    {st.done && <Check className="h-2.5 w-2.5" />}
                  </button>
                  <span
                    className={`min-w-0 flex-1 text-xs leading-snug ${
                      st.done ? "text-[#8c8c85] line-through" : "text-[#111110]"
                    }`}
                  >
                    {st.text}
                  </span>
                  <button
                    type="button"
                    aria-label="Remove step"
                    onClick={() =>
                      onUpdate(card.id, {
                        subtasks: card.subtasks.filter((x) => x.id !== st.id),
                      })
                    }
                    className="text-[#8c8c85] hover:text-rose-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <form onSubmit={addSubtask} className="flex gap-1.5">
              <input
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add a concrete step…"
                className="min-w-0 flex-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#163a2e]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </form>
          </div>

          {/* Resources */}
          <div className="space-y-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
              Resources ({card.resources.length})
            </span>
            {card.resources.length > 0 && (
              <ul className="space-y-1.5">
                {card.resources.map((r) => (
                  <li
                    key={r.url}
                    className="flex items-center justify-between gap-2 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-2"
                  >
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-[#163a2e] hover:underline"
                    >
                      <span className="truncate">{r.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    <button
                      type="button"
                      aria-label="Remove resource"
                      onClick={() =>
                        onUpdate(card.id, {
                          resources: card.resources.filter((x) => x.url !== r.url),
                        })
                      }
                      className="shrink-0 text-[#8c8c85] hover:text-rose-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <form onSubmit={addResource} className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Link title"
                  className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#163a2e]"
                />
                <input
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="https://…"
                  className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#163a2e]"
                />
              </div>
              <button
                type="submit"
                disabled={!resTitle.trim() || !/^https?:\/\//i.test(resUrl.trim())}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111110] hover:bg-[#f2f2ee] disabled:opacity-40"
              >
                <Plus className="h-3 w-3" /> Save resource
              </button>
            </form>
          </div>
        </div>

        <footer className="flex items-center justify-between border-t border-[#e2e1dc] bg-white px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onDelete(card.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete card
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#163a2e] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
          >
            Done
          </button>
        </footer>
      </aside>
    </div>
  );
}
