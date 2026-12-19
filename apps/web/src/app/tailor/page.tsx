import type { Metadata } from "next";
import { TailorWorkspace } from "@/components/TailorWorkspace";

export const metadata: Metadata = {
  title: "Evidence-Locked Resume Tailorer",
  description:
    "Tailor resume bullets against any job description with fact-linked diffs and [ADD METRIC] prompts — zero fabricated numbers.",
  alternates: { canonical: "/tailor" },
};

export default function TailorPage() {
  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Honest tailoring
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          Evidence-locked resume tailorer
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[#5c5c57]">
          Compare your resume against any posting. Every proposed rewrite links back to a real
          fact ID from your own experience — zero invented claims.
        </p>
      </div>
      <TailorWorkspace />
    </main>
  );
}
