import type { Metadata } from "next";
import { EmployerShortlister } from "@/components/EmployerShortlister";

export const metadata: Metadata = {
  title: "HR Bulk Resume Shortlisting Tool — Upload PDF/DOCX Batches",
  description:
    "Screen up to 30 candidate PDF/DOCX resumes at once against your job description and must-have skills. Transparent scores, verified evidence, and CSV export.",
  alternates: { canonical: "/employer/shortlist" },
};

export default function EmployerShortlistPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-12">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
          For HR &amp; Recruiting Teams
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Shortlist 30 resumes in seconds — with transparent evidence.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Drop a batch of PDF/DOCX candidate resumes, set non-negotiable must-have skills, and get
          an instant ranked leaderboard with exact resume quotes, missing requirements, and CSV
          export.
        </p>
      </div>
      <EmployerShortlister />
    </main>
  );
}
