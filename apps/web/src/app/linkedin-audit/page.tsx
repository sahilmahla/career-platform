import type { Metadata } from "next";
import { LinkedInAuditor } from "@/components/LinkedInAuditor";

export const metadata: Metadata = {
  title: "Free LinkedIn Profile & Headline Auditor",
  description:
    "Audit your LinkedIn headline, About opening hook, recruiter search keywords, and quantified outcomes in seconds — completely private and free.",
  alternates: { canonical: "/linkedin-audit" },
};

export default function LinkedInAuditPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Free Career Tool
        </p>
        <h1 className="mt-2 font-serif text-4xl text-slate-950 sm:text-5xl dark:text-white">
          LinkedIn profile &amp; headline auditor
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Check how well recruiters find and trust your profile — runs 100% locally in your browser
          with zero hallucinated claims.
        </p>
      </div>
      <LinkedInAuditor />
    </main>
  );
}
