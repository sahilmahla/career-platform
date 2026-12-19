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
    <main className="mx-auto max-w-7xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Honest tailoring</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Evidence-Locked Resume Tailorer
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Compare your resume against any posting. Every proposed rewrite links back to a real
          fact ID from your own experience — zero invented claims.
        </p>
      </div>
      <TailorWorkspace />
    </main>
  );
}
