import type { Metadata } from "next";
import { RoadmapBuilder } from "@/components/RoadmapBuilder";

export const metadata: Metadata = {
  title: "SkillMap — Simple Career Learning Checklists",
  description:
    "Clean, step-by-step learning checklists for Backend, AI/LLM, Platform, Cloud, QA, Frontend, Full-Stack, Data, Security, and Product roles.",
  alternates: { canonical: "/skillmap" },
};

export default function SkillMapPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <RoadmapBuilder />
    </main>
  );
}
