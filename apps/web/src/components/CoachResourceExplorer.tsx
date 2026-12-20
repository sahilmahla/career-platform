"use client";

import {
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { CoachCard, SavedResource } from "@/modules/coach/engine";
import {
  getAllCuratedResources,
  getResourceCategories,
  searchResources,
  type CuratedResource,
  type ResourceFormat,
  type ResourceLevel,
} from "@/modules/coach/resources";

interface Props {
  cards: CoachCard[];
  savedResources: SavedResource[];
  defaultCostPref: "free_only" | "free_first" | "all";
  onSaveResource: (res: Omit<SavedResource, "id" | "done">) => void;
  onToggleSavedDone: (id: string) => void;
  onRemoveSaved: (id: string) => void;
  onAttachToCard: (cardId: string, res: { title: string; url: string }) => void;
  onCreateCardFromResource: (res: { title: string; url: string; note: string }) => void;
}

const FORMATS: Array<"all" | ResourceFormat> = [
  "all",
  "docs",
  "course",
  "lab",
  "book",
  "guide",
  "video",
  "spec",
];

export function CoachResourceExplorer({
  cards,
  savedResources,
  defaultCostPref,
  onSaveResource,
  onToggleSavedDone,
  onRemoveSaved,
  onAttachToCard,
  onCreateCardFromResource,
}: Props) {
  const [scope, setScope] = useState<"library" | "saved">("library");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [format, setFormat] = useState<"all" | ResourceFormat>("all");
  const [cost, setCost] = useState<"all" | "free" | "paid">(
    defaultCostPref === "free_only" ? "free" : "all",
  );
  const [level, setLevel] = useState<"all" | ResourceLevel>("all");
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [customFormat, setCustomFormat] = useState<ResourceFormat>("guide");
  const [customCost, setCustomCost] = useState<"Free" | "Free tier" | "Paid">("Free");
  const [customNote, setCustomNote] = useState("");

  const totalLibraryCount = useMemo(() => getAllCuratedResources().length, []);
  const categories = useMemo(() => getResourceCategories(), []);

  const results = useMemo(
    () => searchResources(query, { category, format, cost, level, limit: 60 }),
    [query, category, format, cost, level],
  );

  const savedUrlSet = useMemo(
    () => new Set(savedResources.map((s) => s.url.toLowerCase())),
    [savedResources],
  );

  function addCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customTitle.trim() || !/^https?:\/\//i.test(customUrl.trim())) return;
    onSaveResource({
      title: customTitle.trim(),
      url: customUrl.trim(),
      format: customFormat,
      cost: customCost,
      note: customNote.trim() || undefined,
    });
    setCustomTitle("");
    setCustomUrl("");
    setCustomNote("");
    setShowCustomForm(false);
    setScope("saved");
  }

  return (
    <div className="space-y-4">
      {/* Header & scope toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setScope("library")}
            className={`rounded px-3 py-1 transition ${
              scope === "library" ? "bg-white text-[#111110] shadow-xs" : "text-[#5c5c57]"
            }`}
          >
            Curated Library ({totalLibraryCount})
          </button>
          <button
            type="button"
            onClick={() => setScope("saved")}
            className={`rounded px-3 py-1 transition ${
              scope === "saved" ? "bg-white text-[#111110] shadow-xs" : "text-[#5c5c57]"
            }`}
          >
            Saved ({savedResources.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomForm((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111110] hover:border-[#163a2e]"
        >
          <Plus className="h-3.5 w-3.5" /> Add custom link
        </button>
      </div>

      {showCustomForm && (
        <form
          onSubmit={addCustom}
          className="space-y-2.5 rounded-[10px] border border-[#e2e1dc] bg-white p-4 text-xs"
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Resource title (e.g. CMU 15-445 DB Course)"
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 outline-none focus:border-[#163a2e]"
            />
            <input
              required
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="https://…"
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 outline-none focus:border-[#163a2e]"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <select
              value={customFormat}
              onChange={(e) => setCustomFormat(e.target.value as ResourceFormat)}
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1.5"
            >
              {FORMATS.filter((f) => f !== "all").map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              value={customCost}
              onChange={(e) => setCustomCost(e.target.value as "Free" | "Free tier" | "Paid")}
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1.5"
            >
              <option value="Free">Free</option>
              <option value="Free tier">Free tier</option>
              <option value="Paid">Paid</option>
            </select>
            <input
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Why it helps (optional)"
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 outline-none focus:border-[#163a2e]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="rounded-md border border-[#e2e1dc] px-3 py-1 text-[#5c5c57] hover:bg-[#f2f2ee]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#163a2e] px-3 py-1 font-medium text-white hover:bg-[#1e4d3e]"
            >
              Save resource
            </button>
          </div>
        </form>
      )}

      {scope === "library" ? (
        <>
          {/* Search + filters */}
          <div className="space-y-2.5 rounded-[10px] border border-[#e2e1dc] bg-white p-3.5">
            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c8c85]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search SQL, Rust, System Design, LLM, Docker, DSA…"
                  className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-[#163a2e]"
                />
              </div>
              <select
                aria-label="Filter by format"
                value={format}
                onChange={(e) => setFormat(e.target.value as "all" | ResourceFormat)}
                className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs"
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f === "all" ? "All formats" : f}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by cost"
                value={cost}
                onChange={(e) => setCost(e.target.value as "all" | "free" | "paid")}
                className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs"
              >
                <option value="all">Free &amp; paid</option>
                <option value="free">Free only</option>
                <option value="paid">Paid only</option>
              </select>
              <select
                aria-label="Filter by level"
                value={level}
                onChange={(e) => setLevel(e.target.value as "all" | ResourceLevel)}
                className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs"
              >
                <option value="all">All levels</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded border px-2 py-0.5 text-[11px] transition ${
                    category === cat
                      ? "border-[#163a2e] bg-[#163a2e] text-white"
                      : "border-[#e2e1dc] bg-[#fafaf8] text-[#5c5c57] hover:text-[#111110]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {results.length === 0 ? (
            <p className="rounded-[10px] border border-dashed border-[#cfcec6] bg-[#fafaf8] py-10 text-center text-xs text-[#5c5c57]">
              No curated resources matched those filters. Try clearing a filter or adding a custom link.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {results.map((r: CuratedResource) => {
                const isSaved = savedUrlSet.has(r.url.toLowerCase());
                return (
                  <article
                    key={r.id}
                    className="flex flex-col rounded-[10px] border border-[#e2e1dc] bg-white p-3.5 transition hover:border-[#163a2e]/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-w-0 items-start gap-1 text-sm font-semibold leading-snug text-[#111110] hover:text-[#163a2e]"
                      >
                        <span>{r.title}</span>
                        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-[#8c8c85]" />
                      </a>
                      <button
                        type="button"
                        aria-label={isSaved ? "Saved" : `Save ${r.title}`}
                        onClick={() => {
                          if (!isSaved) {
                            onSaveResource({
                              title: r.title,
                              url: r.url,
                              format: r.format,
                              cost: r.cost,
                              note: r.whyBest,
                            });
                          }
                        }}
                        className={`shrink-0 rounded p-1 ${
                          isSaved ? "text-[#163a2e]" : "text-[#8c8c85] hover:bg-[#f2f2ee] hover:text-[#111110]"
                        }`}
                      >
                        {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                      </button>
                    </div>

                    <p className="mt-1.5 flex-1 text-xs leading-relaxed text-[#5c5c57]">
                      {r.whyBest}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[9px] uppercase">
                      <span className="rounded bg-[#f2f2ee] px-1.5 py-0.5 text-[#5c5c57]">
                        {r.format}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 ${
                          r.cost === "Paid"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-[#eef3f0] text-[#163a2e]"
                        }`}
                      >
                        {r.cost}
                      </span>
                      <span className="rounded border border-[#e2e1dc] px-1.5 py-0.5 text-[#8c8c85]">
                        {r.level}
                      </span>
                      <span className="ml-auto text-[10px] normal-case text-[#8c8c85]">
                        {r.source}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#f2f2ee] pt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onCreateCardFromResource({
                            title: r.title,
                            url: r.url,
                            note: r.whyBest,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1 text-[11px] font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
                      >
                        <Plus className="h-3 w-3" /> Add as card
                      </button>

                      {cards.length > 0 && (
                        <select
                          defaultValue=""
                          aria-label={`Attach ${r.title} to a plan card`}
                          onChange={(e) => {
                            if (!e.target.value) return;
                            onAttachToCard(e.target.value, { title: r.title, url: r.url });
                            e.target.value = "";
                          }}
                          className="max-w-[170px] rounded border border-[#e2e1dc] bg-white px-2 py-1 text-[11px] text-[#5c5c57]"
                        >
                          <option value="">Attach to card…</option>
                          {cards.map((c) => (
                            <option key={c.id} value={c.id}>
                              Wk {c.week}: {c.title.slice(0, 28)}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : savedResources.length === 0 ? (
        <div className="rounded-[10px] border border-dashed border-[#cfcec6] bg-[#fafaf8] px-6 py-12 text-center">
          <p className="font-serif text-2xl text-[#111110]">No saved resources yet</p>
          <p className="mt-1.5 text-xs text-[#5c5c57]">
            Bookmark links from the Curated Library or add your own custom books, videos, and courses.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#e2e1dc] overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white">
          {savedResources.map((s) => (
            <div key={s.id} className="flex items-start gap-3 px-4 py-3">
              <button
                type="button"
                aria-label={s.done ? "Mark unread" : "Mark completed"}
                onClick={() => onToggleSavedDone(s.id)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  s.done
                    ? "border-[#163a2e] bg-[#163a2e] text-white"
                    : "border-[#cfcec6] bg-white hover:border-[#163a2e]"
                }`}
              >
                {s.done && <Check className="h-3 w-3" />}
              </button>
              <div className="min-w-0 flex-1">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 text-sm font-medium ${
                    s.done ? "text-[#8c8c85] line-through" : "text-[#111110] hover:text-[#163a2e]"
                  }`}
                >
                  <span>{s.title}</span>
                  <ExternalLink className="h-3 w-3 text-[#8c8c85]" />
                </a>
                {s.note && <p className="mt-0.5 text-xs text-[#5c5c57]">{s.note}</p>}
                <div className="mt-1 flex items-center gap-2 font-mono text-[9px] uppercase text-[#8c8c85]">
                  <span>{s.format}</span>
                  <span>·</span>
                  <span>{s.cost}</span>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${s.title}`}
                onClick={() => onRemoveSaved(s.id)}
                className="text-[#8c8c85] hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
