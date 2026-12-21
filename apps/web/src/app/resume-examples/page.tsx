import type { Metadata } from "next";
import { ResumeExamplesGallery } from "@/components/ResumeExamplesGallery";

export const metadata: Metadata = {
  title: "56 ATS-Safe Resume Templates & Examples (PDF & DOCX)",
  description:
    "Browse 56 clean, ATS-safe resume templates across Modern, Classic, Tech & Data, Executive, Editorial, Academic, Graduate, and Two-Column layouts. Edit and export free.",
  alternates: { canonical: "/resume-examples" },
};

export default function ResumeExamplesPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Template Gallery
        </p>
        <h1 className="mt-2 font-serif text-4xl text-slate-950 sm:text-5xl dark:text-white">
          56 ATS-safe resume examples
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Pick a clean, parser-tested layout and open it directly in Resume Studio to customize and
          export as vector PDF or editable DOCX.
        </p>
      </div>
      <ResumeExamplesGallery />
    </main>
  );
}
