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
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Skill-gap roadmap
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          Turn missing keywords into a study plan.
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5c5c57]">
          Organized by Beginner, Intermediate, and Advanced milestones with official free
          documentation, hands-on portfolio projects, and progress tracking saved in your browser.
        </p>
      </div>
      <RoadmapBuilder />
    </main>
  );
}
