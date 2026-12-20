import type { Metadata } from "next";
import { ResumeStudio } from "@/components/ResumeStudio";

export const metadata: Metadata = {
  title: "Resume Studio — 56 ATS-Safe Templates & Browser PDF/DOCX Export",
  description:
    "Build multi-page structured resumes across 56 distinct ATS-safe templates with live page-break guides, browser DOCX export, and selectable-text vector PDFs.",
  alternates: { canonical: "/resume" },
};

export default function ResumePage() {
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 print:p-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2 print:hidden">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#163a2e]">
            Resume Studio · 100% browser-rendered
          </p>
          <h1 className="mt-0.5 font-serif text-3xl leading-tight text-[#111110]">
            56 clean, ATS-safe templates with live pagination.
          </h1>
        </div>
      </div>
      <ResumeStudio />
    </main>
  );
}
