import type { Metadata } from "next";
import { JobsBoard } from "@/components/JobsBoard";

export const metadata: Metadata = {
  title: "Matched Job Board — Compliant Remote & Direct-Apply Roles",
  description:
    "Search verified direct-apply and public remote jobs from Remotive, Jobicy, Himalayas, Arbeitnow, and USAJOBS — filtered by country, global reach, and language.",
  alternates: { canonical: "/jobs" },
};

export default function JobsPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Job discovery
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          Verified job board &amp; live match ranking
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5c5c57]">
          Direct-apply employer roles alongside attributed global &amp; regional partner feeds
          (Remotive, Jobicy, Himalayas, Arbeitnow, optional USAJOBS). Filter by country, global reach,
          and language — or attach a PDF/DOCX to rank every row by fit.
        </p>
      </div>
      <JobsBoard />
    </main>
  );
}
