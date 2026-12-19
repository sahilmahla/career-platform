import type { Metadata } from "next";
import { JobsBoard } from "@/components/JobsBoard";

export const metadata: Metadata = {
  title: "Matched Job Board — Compliant Remote & Public Roles",
  description:
    "Search verified remote and public jobs from Remotive, Arbeitnow, and USAJOBS, and rank every role by your real PDF/DOCX resume match score.",
  alternates: { canonical: "/jobs" },
};

export default function JobsPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Job discovery</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Verified Job Board &amp; Live Match Ranking
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Legally permitted public sources with direct attribution links (Remotive, Arbeitnow,
          optional USAJOBS). Upload your PDF/DOCX once to rank every posting by fit.
        </p>
      </div>
      <JobsBoard />
    </main>
  );
}
