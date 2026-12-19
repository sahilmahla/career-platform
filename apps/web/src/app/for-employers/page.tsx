import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PricingSection } from "@/components/PricingSection";
import { ROLE_SEO_GUIDES } from "@/data/roles";

export const metadata: Metadata = {
  title: "For Employers & HR — Direct Jobs & Bulk Resume Shortlisting",
  description:
    "Screen bulk PDF/DOCX resume batches with transparent must-have gates, blind review mode, and exact resume quotes — plus native direct-apply job postings.",
  alternates: { canonical: "/for-employers" },
};

export default function ForEmployersPage() {
  return (
    <main>
      <section className="border-b border-[#e2e1dc] bg-white">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:py-20">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#163a2e]">
            For Companies, HR &amp; Recruiters
          </p>
          <h1 className="mt-4 max-w-3xl font-serif text-5xl leading-[1.04] tracking-tight text-[#111110] sm:text-6xl">
            Screen 30 resumes with verifiable evidence — not black-box scores.
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#5c5c57]">
            Post direct-apply jobs where candidates stay on your listing page, or upload batches of
            PDF and DOCX resumes to produce ranked shortlists, structured scorecards, and
            client-ready CSV exports.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/employer/shortlist"
              className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e]"
            >
              Open Bulk Shortlister
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/employer/post-job"
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-5 py-2.5 text-[13px] font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              Post a direct-apply job
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-12">
        <div className="grid gap-px overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-[#e2e1dc] md:grid-cols-3">
          {[
            {
              title: "Batch PDF & DOCX Screening",
              desc: "Drop up to 30 candidate files per batch (async Go worker scales beyond 100+). Magic-byte checked and alias-aware (K8s, Postgres, Golang).",
            },
            {
              title: "Blind Review & Evidence Drawer",
              desc: "Toggle Blind Screening to hide name/email/phone during triage. Every rank cites exact verbatim lines from the candidate's resume.",
            },
            {
              title: "Direct On-Platform Applications",
              desc: "Stop paying for postings that bounce candidates to third-party boards. Direct applicants land automatically ranked inside your inbox.",
            },
          ].map((item) => (
            <div key={item.title} className="bg-white p-7">
              <h2 className="text-sm font-semibold text-[#111110]">{item.title}</h2>
              <p className="mt-2 text-xs leading-relaxed text-[#5c5c57]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-12">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#111110]">Role screening rubrics</h2>
          <span className="font-mono text-[11px] text-[#5c5c57]">Pre-built must-have gates &amp; scorecards</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {ROLE_SEO_GUIDES.map((role) => (
            <Link
              key={role.slug}
              href={`/resume-screening/${role.slug}`}
              className="rounded-md border border-[#e2e1dc] bg-white px-3.5 py-2 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
            >
              {role.title} →
            </Link>
          ))}
        </div>
      </section>

      <PricingSection defaultAudience="b2b" />
    </main>
  );
}
