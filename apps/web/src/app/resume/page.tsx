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
    <main className="mx-auto max-w-7xl px-5 py-10 print:p-0">
      <div className="mb-8 max-w-2xl print:hidden">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Resume studio
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          Three clean, ATS-safe templates.
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5c5c57]">
          Import your PDF/DOCX/TXT resume, refine bullets with live preview, and export real
          downloadable DOCX files or crisp selectable-text PDFs.
        </p>
      </div>
      <ResumeStudio />
    </main>
  );
}
