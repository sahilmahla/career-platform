import type { Metadata } from "next";
import { InterviewPrep } from "@/components/InterviewPrep";

export const metadata: Metadata = {
  title: "Interview Preparation & STAR Answer Evaluator",
  description:
    "Generate job-specific technical, skill-gap, and behavioral interview questions and score your STAR practice answers.",
  alternates: { canonical: "/interview" },
};

export default function InterviewPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Interview studio
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          Practice answers tied to the real posting.
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5c5c57]">
          Turn any job description into a targeted mock interview deck covering core skills, resume
          gaps, architecture trade-offs, and behavioral STAR stories.
        </p>
      </div>
      <InterviewPrep />
    </main>
  );
}
