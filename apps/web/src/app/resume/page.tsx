import type { Metadata } from "next";
import { ResumeStudio } from "@/components/ResumeStudio";

export const metadata: Metadata = {
  title: "ATS Resume Builder — PDF & DOCX Export",
  description:
    "Import an existing PDF or DOCX resume, choose from 3 clean single-column ATS-safe templates, and export downloadable DOCX or selectable-text PDF.",
  alternates: { canonical: "/resume" },
};

export default function ResumePage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-12 print:p-0">
      <div className="mb-8 max-w-2xl print:hidden">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Resume studio</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Build clean resumes in 3 ATS-safe templates.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Import your PDF/DOCX/TXT resume, refine bullets with live preview, and export real
          downloadable DOCX files or crisp selectable-text PDFs.
        </p>
      </div>
      <ResumeStudio />
    </main>
  );
}
