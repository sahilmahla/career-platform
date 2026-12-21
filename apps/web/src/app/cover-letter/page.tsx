import type { Metadata } from "next";
import { CoverLetterBuilder } from "@/components/CoverLetterBuilder";

export const metadata: Metadata = {
  title: "Evidence-Locked Cover Letter Generator & Job Clipper",
  description:
    "Generate concise, zero-hallucination cover letters linked directly to verified facts from your resume — plus a one-click browser job clipper bookmarklet.",
  alternates: { canonical: "/cover-letter" },
};

export default function CoverLetterPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Free Career Tool
        </p>
        <h1 className="mt-2 font-serif text-4xl text-slate-950 sm:text-5xl dark:text-white">
          Evidence-locked cover letter builder
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Drafts crisp 3-paragraph letters strictly from bullets in your resume — using explicit{" "}
          <code className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-xs text-amber-700 dark:text-amber-300">
            [ADD DETAIL]
          </code>{" "}
          markers instead of invented achievements.
        </p>
      </div>
      <CoverLetterBuilder />
    </main>
  );
}
