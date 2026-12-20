import type { Metadata } from "next";
import { RoadmapBuilder } from "@/components/RoadmapBuilder";

export const metadata: Metadata = {
  title: "Career & Engineering Roadmaps — Backend, AI, Platform & More",
  description:
    "Interactive role-based learning roadmaps for Backend, AI/LLM, Platform/DevOps, Frontend, Full-Stack, Data, Security, and Product roles with curated resources, capstone projects, gap overlays, and study logs.",
  alternates: { canonical: "/roadmap" },
};

export default function RoadmapPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-5 sm:py-10">
      <div className="mb-7 max-w-3xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Career Roadmap Studio · 100% browser-saved
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          Learn, build, and track every skill for your target role.
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5c5c57]">
          Pick a complete role blueprint — Backend, AI/LLM, Platform/DevOps, Frontend, Full-Stack,
          Data, Security, or Product Management — track subtopics from Todo to Mastered, ship
          milestone capstones, overlay your ATS skill gaps, and log weekly study hours.
        </p>
      </div>
      <RoadmapBuilder />
    </main>
  );
}
