import type { Metadata } from "next";
import { JobsBoard } from "@/components/JobsBoard";

export const metadata: Metadata = {
  title: "Matched Job Board — Compliant Remote & Direct-Apply Roles",
  description:
    "Search verified direct-apply and public remote jobs from Remotive, Arbeitnow, and USAJOBS, ranked by your real PDF/DOCX resume match score.",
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
          Direct-apply employer roles alongside legally permitted partner feeds with attribution
          (Remotive, Arbeitnow, optional USAJOBS). Attach a PDF/DOCX once to rank every row by fit.
        </p>
      </div>
      <JobsBoard />
    </main>
  );
}
