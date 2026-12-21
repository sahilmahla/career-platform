"use client";

import { ArrowUpRight, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { GrowthSlot } from "@/components/GrowthSlot";
import { RESUME_TEMPLATES } from "@/modules/resumes/templates";

export function ResumeExamplesGallery() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");

  const categories = useMemo(
    () => ["all", ...new Set(RESUME_TEMPLATES.map((t) => t.category))],
    [],
  );

  const filtered = useMemo(() => {
    const ql = q.toLowerCase().trim();
    return RESUME_TEMPLATES.filter((t) => {
      if (category !== "all" && t.category !== category) return false;
      if (ql && !`${t.name} ${t.category} ${t.note}`.toLowerCase().includes(ql)) return false;
      return true;
    });
  }, [q, category]);

  return (
    <div className="space-y-6">
      <div className="panel flex flex-wrap items-center gap-3 p-3.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search templates (e.g. Executive, Modern, Tech, Graduate)..."
            className="w-full rounded-lg bg-transparent py-2 pl-9 pr-3 text-sm outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                category === cat
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-[#151c27] dark:text-slate-300"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((tpl) => (
          <div key={tpl.id} className="panel-interactive flex flex-col justify-between p-5">
            <div>
              {/* Crisp CSS mini-wireframe preview */}
              <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-inner dark:border-white/10">
                <div className="h-2.5 w-2/3 rounded" style={{ backgroundColor: tpl.defaultAccent }} />
                <div className="mt-1.5 h-1.5 w-1/2 rounded bg-slate-200" />
                <div className="mt-3 space-y-1.5">
                  <div className="h-1.5 w-full rounded bg-slate-100" />
                  <div className="h-1.5 w-5/6 rounded bg-slate-100" />
                  <div className="h-1.5 w-3/4 rounded bg-slate-100" />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  <div className="h-1.5 rounded bg-slate-200" />
                  <div className="h-1.5 rounded bg-slate-200" />
                  <div className="h-1.5 rounded bg-slate-200" />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {tpl.category}
                </span>
                <span className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-semibold uppercase ${
                  tpl.tier === "Free"
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                }`}>
                  {tpl.tier}
                </span>
              </div>
              <h2 className="mt-1 text-base font-bold text-slate-950 dark:text-white">{tpl.name}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {tpl.note}
              </p>
            </div>

            <Link
              href={`/resume?template=${encodeURIComponent(tpl.id)}`}
              className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 transition hover:border-emerald-500 hover:text-emerald-700 dark:border-white/12 dark:bg-[#151c27] dark:text-white dark:hover:border-emerald-400"
            >
              Use in Resume Studio
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ))}
      </div>

      <GrowthSlot placement="resume-examples" />
    </div>
  );
}
