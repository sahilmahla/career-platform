"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Link2,
  MessageSquare,
  Plus,
  Wrench,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import type {
  RoadmapResource,
  RoadmapTopic,
  RoleRoadmap,
  TopicProgressRecord,
  TopicStatus,
} from "@/modules/roadmap/types";

export const STATUS_META: Record<
  TopicStatus,
  { label: string; short: string; pill: string; bar: string }
> = {
  not_started: {
    label: "Not started",
    short: "Todo",
    pill: "border-[#e2e1dc] bg-white text-[#5c5c57]",
    bar: "bg-[#e2e1dc]",
  },
  learning: {
    label: "Learning",
    short: "Learning",
    pill: "border-amber-600/30 bg-amber-50 text-amber-900",
    bar: "bg-amber-600",
  },
  practiced: {
    label: "Practiced",
    short: "Practiced",
    pill: "border-[#163a2e]/30 bg-[#eef3f0] text-[#163a2e]",
    bar: "bg-[#5f8273]",
  },
  mastered: {
    label: "Mastered",
    short: "Mastered",
    pill: "border-[#163a2e] bg-[#163a2e] text-white",
    bar: "bg-[#163a2e]",
  },
  skipped: {
    label: "Skipped",
    short: "Skip",
    pill: "border-[#e2e1dc] bg-[#f2f2ee] text-[#8c8c85] line-through",
    bar: "bg-[#cfcec6]",
  },
};

export const PRIORITY_META = {
  core: "border-[#111110]/20 bg-[#f2f2ee] text-[#111110]",
  recommended: "border-[#163a2e]/20 bg-[#eef3f0] text-[#163a2e]",
  optional: "border-[#e2e1dc] bg-white text-[#5c5c57]",
} as const;

const RESOURCE_TYPE_LABEL: Record<RoadmapResource["type"], string> = {
  docs: "Docs",
  course: "Course",
  book: "Book",
  guide: "Guide",
  lab: "Lab",
  video: "Video",
  spec: "Spec",
};

interface RoadmapTopicDrawerProps {
  role: RoleRoadmap;
  topic: (RoadmapTopic & { phaseNumber: number; phaseTitle: string }) | null;
  progress: TopicProgressRecord;
  gapHits: string[];
  onClose: () => void;
  onStatusChange: (topicId: string, status: TopicStatus) => void;
  onToggleSubtopic: (topicId: string, subtopic: string) => void;
  onUpdateField: (topicId: string, patch: Partial<Pick<TopicProgressRecord, "note" | "proofUrl">>) => void;
  onQuickLogHours: (topic: RoadmapTopic, hours: number) => void;
  onNavigate: (direction: "prev" | "next") => void;
  hasPrev: boolean;
  hasNext: boolean;
}

export function RoadmapTopicDrawer({
  role,
  topic,
  progress,
  gapHits,
  onClose,
  onStatusChange,
  onToggleSubtopic,
  onUpdateField,
  onQuickLogHours,
  onNavigate,
  hasPrev,
  hasNext,
}: RoadmapTopicDrawerProps) {
  useEffect(() => {
    if (!topic) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [topic, onClose]);

  if (!topic) return null;

  const subDoneCount = topic.subtopics.filter((s) => progress.subtopicsDone.includes(s)).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#111110]/30 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-label={topic.title}>
      <button type="button" onClick={onClose} className="hidden flex-1 cursor-default sm:block" aria-label="Close topic details" />
      <aside className="flex h-full w-full max-w-xl flex-col border-l border-[#e2e1dc] bg-[#fafaf8] shadow-xl">
        {/* Sticky header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#e2e1dc] bg-white px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              <span>Phase {topic.phaseNumber}</span>
              <span>·</span>
              <span className="truncate">{topic.phaseTitle}</span>
            </div>
            <h2 className="mt-1 font-serif text-2xl leading-tight text-[#111110]">{topic.title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className={`rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${PRIORITY_META[topic.priority]}`}>
                {topic.priority}
              </span>
              <span className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-0.5 font-mono text-[10px] text-[#5c5c57] tabular-nums">
                <Clock className="h-3 w-3" /> ~{topic.estHours}h
              </span>
              {gapHits.length > 0 && (
                <span className="rounded border border-amber-600/30 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-900">
                  Gap: {gapHits.join(", ")}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md border border-[#e2e1dc] bg-white p-1.5 text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#111110]"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          <p className="text-[13px] leading-relaxed text-[#3a3a36]">{topic.summary}</p>

          {/* Status selector */}
          <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Progress status
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onQuickLogHours(topic, 1)}
                  className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-0.5 font-mono text-[10px] text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
                >
                  <Plus className="h-2.5 w-2.5" /> Log 1h
                </button>
                <button
                  type="button"
                  onClick={() => onQuickLogHours(topic, 2)}
                  className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-0.5 font-mono text-[10px] text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
                >
                  <Plus className="h-2.5 w-2.5" /> Log 2h
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
              {(["not_started", "learning", "practiced", "mastered", "skipped"] as const).map((status) => {
                const active = progress.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onStatusChange(topic.id, status)}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition ${
                      active
                        ? STATUS_META[status].pill + " ring-1 ring-[#163a2e]/25"
                        : "border-[#e2e1dc] bg-[#fafaf8] text-[#5c5c57] hover:bg-[#f2f2ee]"
                    }`}
                  >
                    {STATUS_META[status].short}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Subtopics checklist */}
          <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Subtopics to master
              </h3>
              <span className="font-mono text-[10px] text-[#5c5c57] tabular-nums">
                {subDoneCount}/{topic.subtopics.length} checked
              </span>
            </div>
            <ul className="space-y-2">
              {topic.subtopics.map((sub) => {
                const checked = progress.subtopicsDone.includes(sub);
                return (
                  <li key={sub}>
                    <button
                      type="button"
                      onClick={() => onToggleSubtopic(topic.id, sub)}
                      className="flex w-full items-start gap-2.5 rounded-md px-1.5 py-1 text-left hover:bg-[#fafaf8]"
                    >
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${checked ? "text-[#163a2e]" : "text-[#cfcec6]"}`}
                      />
                      <span className={`text-[13px] leading-snug ${checked ? "text-[#5c5c57] line-through" : "text-[#111110]"}`}>
                        {sub}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Practice task & Interview check */}
          <div className="grid gap-3 sm:grid-cols-2">
            <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4">
              <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#163a2e]">
                <Wrench className="h-3.5 w-3.5" /> Hands-on exercise
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#3a3a36]">{topic.practiceTask}</p>
            </section>
            <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4">
              <h3 className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#163a2e]">
                <MessageSquare className="h-3.5 w-3.5" /> Interview check
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#3a3a36]">{topic.interviewCheck}</p>
            </section>
          </div>

          {/* Curated resources */}
          <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
              <BookOpen className="h-3.5 w-3.5" /> Curated resources
            </h3>
            <div className="space-y-2">
              {topic.resources.map((res) => (
                <a
                  key={res.url}
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-xs transition hover:border-[#163a2e] hover:bg-white"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[#111110]">{res.title}</div>
                    {res.note && <div className="truncate text-[11px] text-[#5c5c57]">{res.note}</div>}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="rounded border border-[#e2e1dc] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5c5c57]">
                      {RESOURCE_TYPE_LABEL[res.type]}
                    </span>
                    <span className="rounded border border-[#163a2e]/20 bg-[#eef3f0] px-1.5 py-0.5 font-mono text-[10px] text-[#163a2e]">
                      {res.cost}
                    </span>
                    <ExternalLink className="h-3 w-3 text-[#5c5c57]" />
                  </div>
                </a>
              ))}
            </div>
          </section>

          {/* Proof of work & notes */}
          <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4 space-y-3">
            <label className="block">
              <span className="mb-1 flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
                <Link2 className="h-3 w-3" /> Proof-of-work link (GitHub repo, write-up, cert)
              </span>
              <input
                type="url"
                value={progress.proofUrl}
                onChange={(e) => onUpdateField(topic.id, { proofUrl: e.target.value })}
                placeholder="https://github.com/you/project"
                className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-xs text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Personal notes & key takeaways
              </span>
              <textarea
                rows={4}
                value={progress.note}
                onChange={(e) => onUpdateField(topic.id, { note: e.target.value })}
                placeholder="Write concise notes, trade-offs, commands you always forget, or follow-up questions..."
                className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-xs text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]"
              />
            </label>
          </section>

          {/* Cross-links */}
          <div className="flex flex-wrap gap-2">
            <Link
              href="/interview"
              className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
            >
              Practice {role.shortTitle} interviews →
            </Link>
            <Link
              href={`/jobs?q=${encodeURIComponent(role.jobQuery)}`}
              className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
            >
              Browse {role.shortTitle} jobs →
            </Link>
            <Link
              href="/resume"
              className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
            >
              Add to Resume Studio →
            </Link>
          </div>
        </div>

        {/* Sticky footer prev/next */}
        <div className="flex items-center justify-between gap-2 border-t border-[#e2e1dc] bg-white px-5 py-3">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => onNavigate("prev")}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee] disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Previous topic
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onNavigate("next")}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-40"
          >
            Next topic <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>
    </div>
  );
}
