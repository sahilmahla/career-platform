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
    <main className="mx-auto max-w-7xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Interview studio
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Practice answers tied to the real job description.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Turn any posting into a targeted mock interview deck covering core skills, resume gaps,
          architecture trade-offs, and behavioral STAR stories.
        </p>
      </div>
      <InterviewPrep />
    </main>
  );
}
