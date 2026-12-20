import type { Metadata } from "next";
import { CoachWorkspace } from "@/components/CoachWorkspace";

export const metadata: Metadata = {
  title: "Coach — Prompt-to-Board Personal Learning Planner",
  description:
    "Chat to build and reshape your own personal learning board. Add or remove topics, adjust weekly pace, or paste a job description — zero prebuilt clutter.",
  alternates: { canonical: "/coach" },
};

export default function CoachPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6 sm:pt-6">
      <CoachWorkspace />
    </main>
  );
}
