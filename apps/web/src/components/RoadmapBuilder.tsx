"use client";

import { CheckCircle2, ExternalLink, GraduationCap } from "lucide-react";
import { useEffect, useState } from "react";
import type { RoadmapItem } from "@/modules/roadmap/generator";

const LEVEL_BADGE = {
  beginner: "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]",
  intermediate: "border-[#cfcec6] bg-[#f2f2ee] text-[#111110]",
  advanced: "border-[#111110] bg-[#111110] text-white",
} as const;

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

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
    <div className="space-y-6">
      <form onSubmit={build} className="panel grid gap-4 p-5 sm:grid-cols-12">
        <label className="block sm:col-span-4">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Target role
          </span>
          <input value={targetRole} onChange={(e) => setTargetRole(e.target.value)} className={INPUT_CLS} />
        </label>
        <label className="block sm:col-span-6">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Missing / target skills (comma-separated)
          </span>
          <input value={skillsInput} onChange={(e) => setSkillsInput(e.target.value)} className={INPUT_CLS} />
        </label>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
          >
            {loading ? "Building..." : "Build plan"}
          </button>
        </div>
      </form>

      {items.length > 0 && (
        <div className="space-y-5">
          <div className="panel p-5">
            <div className="flex items-center justify-between text-[13px] font-semibold text-[#111110]">
              <span className="inline-flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-[#163a2e]" />
                Progress for {targetRole}
              </span>
              <span className="font-mono text-xs text-[#5c5c57] tabular-nums">
                {doneCount}/{items.length} completed ({pct}%)
              </span>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#f2f2ee]">
              <div
                className="h-full rounded-full bg-[#163a2e] transition-all duration-300"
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
                  className={`flex flex-col justify-between rounded-[10px] border p-5 transition ${
                    isDone ? "border-[#163a2e]/30 bg-[#eef3f0]/60" : "border-[#e2e1dc] bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${LEVEL_BADGE[item.level]}`}
                      >
                        {item.level}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggle(item.id)}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                          isDone
                            ? "bg-[#163a2e] text-white"
                            : "border border-[#e2e1dc] bg-[#fafaf8] text-[#111110] hover:bg-[#f2f2ee]"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isDone ? "Done" : "Mark done"}
                      </button>
                    </div>
                    <h2 className="mt-3 font-serif text-xl capitalize text-[#111110]">{item.skill}</h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5c5c57]">{item.goal}</p>

                    <div className="mt-4 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-xs text-[#3a3a36]">
                      <strong className="text-[#111110]">Portfolio project:</strong> {item.projectIdea}
                    </div>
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
                        <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#e2e1dc] bg-[#f2f2ee] px-1.5 py-0.5 font-mono text-[10px] text-[#5c5c57]">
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
