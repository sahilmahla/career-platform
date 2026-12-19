"use client";

import { CheckCircle2, ExternalLink, GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";
import type { RoadmapItem } from "@/modules/roadmap/generator";

const LEVEL_BADGE = {
  beginner: "bg-teal-50 text-teal-800 ring-teal-200",
  intermediate: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  advanced: "bg-slate-900 text-white ring-slate-900",
} as const;

export function RoadmapBuilder() {
  const [targetRole, setTargetRole] = useState("Backend Engineer");
  const [skillsInput, setSkillsInput] = useState("PostgreSQL, Docker, CI/CD, Redis, System Design");
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const gapRaw = sessionStorage.getItem("cp_gap_skills");
      if (gapRaw) {
        const gaps = JSON.parse(gapRaw) as string[];
        if (gaps.length > 0) setSkillsInput(gaps.join(", "));
      }
      const savedProgress = localStorage.getItem("cp_roadmap_done");
      if (savedProgress) setCompleted(JSON.parse(savedProgress) as Record<string, boolean>);
    } catch {
      // ignore
    }
  }, []);

  async function build(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setLoading(true);
    try {
      const skills = skillsInput
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetRole, skills }),
      });
      const data = await res.json();
      if (res.ok) setItems((data.items ?? []) as RoadmapItem[]);
    } finally {
      setLoading(false);
    }
  }

  function toggle(id: string) {
    setCompleted((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem("cp_roadmap_done", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const doneCount = items.filter((item) => completed[item.id]).length;
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="space-y-8">
      <form onSubmit={build} className="card-elevated grid gap-4 rounded-3xl p-6 sm:grid-cols-12 sm:p-8">
        <label className="block sm:col-span-4">
          <span className="mb-1 block text-xs font-semibold text-slate-700">Target role</span>
          <input
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
          />
        </label>
        <label className="block sm:col-span-6">
          <span className="mb-1 block text-xs font-semibold text-slate-700">
            Missing / target skills (comma-separated — auto-fills from ATS gaps)
          </span>
          <input
            value={skillsInput}
            onChange={(e) => setSkillsInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"
          />
        </label>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {loading ? "Building..." : "Build plan"}
          </button>
        </div>
      </form>

      {items.length > 0 && (
        <div className="space-y-6">
          <div className="card-elevated rounded-2xl p-5">
            <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-teal-700" />
                Progress for {targetRole}
              </span>
              <span className="font-mono text-xs text-slate-600">
                {doneCount}/{items.length} completed ({pct}%)
              </span>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const isDone = Boolean(completed[item.id]);
              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                    isDone
                      ? "border-teal-300 bg-teal-50/40"
                      : "card-elevated"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ring-1 ${LEVEL_BADGE[item.level]}`}
                      >
                        {item.level}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggle(item.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                          isDone
                            ? "bg-teal-700 text-white"
                            : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isDone ? "Done" : "Mark done"}
                      </button>
                    </div>
                    <h2 className="mt-3 text-lg font-bold capitalize text-slate-900">
                      {item.skill}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.goal}</p>

                    <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 ring-1 ring-slate-200/70">
                      <strong className="text-slate-900">Portfolio project:</strong>{" "}
                      {item.projectIdea}
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">
                    {item.resources.map((res) => (
                      <a
                        key={res.url}
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 text-xs font-medium text-teal-700 hover:underline"
                      >
                        <span className="truncate">{res.label}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                          {res.cost}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </span>
                      </a>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
