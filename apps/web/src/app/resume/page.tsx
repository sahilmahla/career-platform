import type { Metadata } from "next";
import { ResumeStudio } from "@/components/ResumeStudio";

export const metadata: Metadata = {
  title: "ATS Resume Builder — 8 Templates, Browser PDF & DOCX Export",
  description:
    "Import an existing PDF or DOCX resume, choose from 8 clean ATS-safe templates, and export downloadable DOCX or selectable-text PDF directly in your browser.",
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
          Eight clean, ATS-safe templates.
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5c5c57]">
          Build structured resumes, reorder sections, manage multiple versions, and export real
          DOCX or selectable-text PDFs directly in your browser.
        </p>
      </div>
      <ResumeStudio />
    </main>
  );
}
