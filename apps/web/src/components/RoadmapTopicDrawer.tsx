"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Plus,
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
    label: "Done",
    short: "Done",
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

const RESOURCE_LABEL: Record<RoadmapResource["type"], string> = {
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
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111110]/25"
      role="dialog"
      aria-modal="true"
      aria-label={topic.title}
    >
      <button
        type="button"
        onClick={onClose}
        className="hidden flex-1 cursor-default sm:block"
        aria-label="Close topic details"
      />
      <aside className="flex h-full w-full max-w-lg flex-col border-l border-[#e2e1dc] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#e2e1dc] px-6 py-5">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-[#5c5c57]">
              Phase {topic.phaseNumber} · ~{topic.estHours}h
              {gapHits.length > 0 ? ` · Gap: ${gapHits.join(", ")}` : ""}
            </p>
            <h2 className="mt-1 font-serif text-3xl leading-tight text-[#111110]">
              {topic.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-md p-1.5 text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#111110]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 divide-y divide-[#e2e1dc] overflow-y-auto px-6">
          <div className="space-y-4 py-5">
            <p className="text-[14px] leading-relaxed text-[#3a3a36]">{topic.summary}</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
                {(["not_started", "learning", "mastered", "skipped"] as const).map((st) => {
                  const active =
                    progress.status === st ||
                    (st === "mastered" && progress.status === "practiced");
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onStatusChange(topic.id, st)}
                      className={`rounded-[4px] px-2.5 py-1 transition ${
                        active
                          ? "bg-white text-[#111110] shadow-xs"
                          : "text-[#5c5c57] hover:text-[#111110]"
                      }`}
                    >
                      {st === "not_started"
                        ? "Todo"
                        : st === "learning"
                          ? "Learning"
                          : st === "mastered"
                            ? "Done"
                            : "Skip"}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => onQuickLogHours(topic, 1)}
                className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] px-2.5 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                <Plus className="h-3 w-3" /> Log 1h
              </button>
            </div>
          </div>

          {/* Checklist */}
          <div className="py-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
                What to know
              </h3>
              <span className="font-mono text-[11px] text-[#5c5c57] tabular-nums">
                {subDoneCount}/{topic.subtopics.length}
              </span>
            </div>
            <ul className="space-y-1.5">
              {topic.subtopics.map((sub) => {
                const checked = progress.subtopicsDone.includes(sub);
                return (
                  <li key={sub}>
                    <button
                      type="button"
                      onClick={() => onToggleSubtopic(topic.id, sub)}
                      className="flex w-full items-start gap-3 rounded-md px-1 py-1.5 text-left hover:bg-[#fafaf8]"
                    >
                      {checked ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#163a2e]" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#cfcec6]" />
                      )}
                      <span
                        className={`text-[14px] leading-snug ${
                          checked ? "text-[#8c8c85] line-through" : "text-[#111110]"
                        }`}
                      >
                        {sub}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Resources */}
          <div className="py-5">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
              Best free resources
            </h3>
            <ul className="divide-y divide-[#f2f2ee]">
              {topic.resources.map((res) => (
                <li key={res.url}>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 py-2.5 text-[14px] text-[#163a2e] hover:underline"
                  >
                    <span className="truncate font-medium">{res.title}</span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] text-[#5c5c57]">
                      {RESOURCE_LABEL[res.type]} · {res.cost}
                      <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Hands-on & Interview */}
          <div className="space-y-4 py-5">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
                Practice by building
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#111110]">
                {topic.practiceTask}
              </p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
                Be able to answer
              </h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#111110]">
                {topic.interviewCheck}
              </p>
            </div>
          </div>

          {/* Notes & proof */}
          <div className="space-y-3 py-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5c5c57]">
              Notes &amp; proof link
            </h3>
            <input
              type="url"
              value={progress.proofUrl}
              onChange={(e) => onUpdateField(topic.id, { proofUrl: e.target.value })}
              placeholder="GitHub repo or blog post URL (optional)"
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e] focus:bg-white"
            />
            <textarea
              rows={3}
              value={progress.note}
              onChange={(e) => onUpdateField(topic.id, { note: e.target.value })}
              placeholder="Jot down takeaways or links..."
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e] focus:bg-white"
            />
            <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-[#163a2e]">
              <Link href="/interview" className="hover:underline">
                Practice {role.shortTitle} interviews →
              </Link>
              <Link href={`/jobs?q=${encodeURIComponent(role.jobQuery)}`} className="hover:underline">
                See {role.shortTitle} jobs →
              </Link>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#e2e1dc] bg-[#fafaf8] px-6 py-3">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => onNavigate("prev")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5c57] hover:text-[#111110] disabled:opacity-30"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Previous
          </button>
          <button
            type="button"
            onClick={() =>
              onStatusChange(
                topic.id,
                progress.status === "mastered" ? "not_started" : "mastered"
              )
            }
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
              progress.status === "mastered"
                ? "border border-[#e2e1dc] bg-white text-[#111110]"
                : "bg-[#163a2e] text-white hover:bg-[#1e4d3e]"
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            {progress.status === "mastered" ? "Mark incomplete" : "Mark done"}
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onNavigate("next")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#111110] hover:text-[#163a2e] disabled:opacity-30"
          >
            Next <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>
    </div>
  );
}
