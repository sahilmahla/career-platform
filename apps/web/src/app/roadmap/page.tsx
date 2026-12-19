import type { Metadata } from "next";
import { RoadmapBuilder } from "@/components/RoadmapBuilder";

export const metadata: Metadata = {
  title: "Personalized Skill-Gap Learning Paths",
  description:
    "Turn missing ATS skills into a structured beginner-to-advanced learning roadmap with free official resources and portfolio project ideas.",
  alternates: { canonical: "/roadmap" },
};

export default function RoadmapPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Skill-gap roadmap
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Turn missing keywords into a concrete study plan.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Organized by Beginner, Intermediate, and Advanced milestones with official free
          documentation, hands-on portfolio projects, and progress tracking saved in your browser.
        </p>
      </div>
      <RoadmapBuilder />
    </main>
  );
}
