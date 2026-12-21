"use client";

import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FileCheck2,
  Inbox,
  Plus,
  Quote,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AtsChecker } from "@/components/AtsChecker";
import { useAudience } from "@/components/AudienceProvider";
import { PricingSection } from "@/components/PricingSection";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

interface DemoCandidate {
  rank: number;
  blindLabel: string;
  realName: string;
  score: number;
  experience: string;
  matched: string[];
  missing: string[];
  gate: string;
  passed: boolean;
  evidenceQuote: string;
}

const DEMO_SHORTLIST: DemoCandidate[] = [
  {
    rank: 1,
    blindLabel: "Candidate A",
    realName: "Ananya Sharma",
    score: 92,
    experience: "6 yrs · Backend Systems",
    matched: ["Go", "PostgreSQL", "Docker", "Kubernetes", "gRPC"],
    missing: [],
    gate: "Passed all gates",
    passed: true,
    evidenceQuote:
      "“Designed Go microservice pipeline processing 14k req/s backed by partitioned PostgreSQL with zero-downtime migrations.”",
  },
  {
    rank: 2,
    blindLabel: "Candidate B",
    realName: "Daniel Brooks",
    score: 84,
    experience: "4 yrs · Platform API",
    matched: ["Go", "SQL", "REST APIs", "Redis"],
    missing: ["Kubernetes"],
    gate: "Passed core",
    passed: true,
    evidenceQuote:
      "“Cut p95 checkout latency from 410ms to 120ms by rewriting hot SQL queries and introducing connection pooling in Go.”",
  },
  {
    rank: 3,
    blindLabel: "Candidate C",
    realName: "Priya Menon",
    score: 58,
    experience: "3 yrs · Web Services",
    matched: ["Python", "Flask", "PostgreSQL"],
    missing: ["Go", "Docker"],
    gate: "Missing Go",
    passed: false,
    evidenceQuote:
      "“Built REST endpoints in Python/Flask for internal billing reconciliation and automated nightly CSV reports.”",
  },
];

function ScoreRing({ value, size = 44 }: { value: number; size?: number }) {
  const stroke = 3.5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  const strokeColor = value >= 80 ? "#10b981" : value >= 65 ? "#f59e0b" : "#94a3b8";

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-slate-200 dark:text-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 450ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-bold text-slate-900 tabular-nums dark:text-white">
        {value}
      </span>
    </div>
  );
}

export function HomeWorkspace() {
  const { audience, setAudience } = useAudience();
  const [selectedRank, setSelectedRank] = useState<number>(1);
  const [blindMode, setBlindMode] = useState<boolean>(true);
  const activeCandidate = DEMO_SHORTLIST.find((c) => c.rank === selectedRank) ?? DEMO_SHORTLIST[0]!;

  return (
    <>
      {audience === "employers" ? (
        /* DEFAULT: Hiring Teams & Employers Desk */
        <section className="hero-surface border-b border-slate-200/80 dark:border-white/10">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-14 lg:grid-cols-12 lg:py-20">
            <div className="animate-fade-up lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/12 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                For Hiring Teams, HR &amp; Recruiting Agencies
              </div>

              <h1 className="mt-5 font-serif text-4xl leading-[1.06] text-slate-950 sm:text-5xl lg:text-[54px] dark:text-white">
                Shortlist talent on <em>verified</em> evidence.
              </h1>

              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                Drop a batch of PDF or DOCX resumes against any role rubric. Get instant ranked
                shortlists backed by verbatim resume quotes, hard skill gates, and one-click blind
                review.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/employer/shortlist"
                  className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[13px] font-semibold"
                >
                  Open Bulk Shortlister
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/employer/post-job"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-3 text-[13px] font-semibold text-slate-900 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-white/12 dark:bg-[#151c27] dark:text-white dark:hover:border-white/25"
                >
                  <Plus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Post direct role
                </Link>
              </div>

              <button
                type="button"
                onClick={() => setAudience("candidates")}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
              >
                Looking for your next role? Explore Careers &amp; live jobs
                <ArrowRight className="h-3 w-3" />
              </button>

              <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6 dark:border-white/10">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Batch limit
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-slate-950 tabular-nums dark:text-white">
                    30 CVs / run
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Fairness
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-slate-950 dark:text-white">
                    Blind mode
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Pricing
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    10% lower
                  </dd>
                </div>
              </dl>
            </div>

            {/* Interactive Shortlist Showcase */}
            <div className="animate-fade-up-delay-1 lg:col-span-7">
              <div className="panel overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="flex items-center gap-2.5">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Interactive Demo · Senior Backend Engineer
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBlindMode((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                      blindMode
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-slate-200 bg-white text-slate-600 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-300"
                    }`}
                  >
                    {blindMode ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    {blindMode ? "Blind mode ON" : "Blind mode OFF"}
                  </button>
                </div>

                <div className="divide-y divide-slate-200/80 dark:divide-white/8">
                  {DEMO_SHORTLIST.map((row) => {
                    const selected = row.rank === selectedRank;
                    return (
                      <button
                        key={row.rank}
                        type="button"
                        onClick={() => setSelectedRank(row.rank)}
                        className={`flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition ${
                          selected
                            ? "bg-emerald-500/[0.06] dark:bg-emerald-500/[0.09]"
                            : "hover:bg-slate-50 dark:hover:bg-white/[0.03]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <ScoreRing value={row.score} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-slate-950 dark:text-white">
                                {blindMode ? row.blindLabel : row.realName}
                              </p>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                  row.passed
                                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                    : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                }`}
                              >
                                {row.gate}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                              {row.experience} · {row.matched.slice(0, 3).join(", ")}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`hidden font-mono text-[11px] font-medium sm:inline ${
                            selected ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                          }`}
                        >
                          {selected ? "Inspecting" : "Inspect →"}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Live expandable evidence panel */}
                <div className="border-t border-slate-200 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-white/[0.025]">
                  <div className="flex items-start gap-2.5">
                    <Quote className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Verified resume excerpt ·{" "}
                        {blindMode ? activeCandidate.blindLabel : activeCandidate.realName}
                      </p>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-slate-800 dark:text-slate-200">
                        {activeCandidate.evidenceQuote}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {activeCandidate.matched.map((s) => (
                          <span
                            key={s}
                            className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                          >
                            ✓ {s}
                          </span>
                        ))}
                        {activeCandidate.missing.map((s) => (
                          <span
                            key={s}
                            className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-amber-700 dark:text-amber-300"
                          >
                            Missing: {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid gap-px border-t border-slate-200 bg-slate-200/80 sm:grid-cols-3 dark:border-white/10 dark:bg-white/10">
                  {[
                    { href: "/employer/shortlist", icon: FileCheck2, title: "Bulk Shortlister", sub: "Pilot free on 10 CVs" },
                    { href: "/employer/applicants", icon: Inbox, title: "Applicant Inbox", sub: "Stages & scorecards" },
                    { href: "/employer", icon: CheckCircle2, title: "Hiring Dashboard", sub: "Roles & audit log" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center gap-3 bg-white p-4 transition hover:bg-slate-50 dark:bg-[#0e131b] dark:hover:bg-[#151c27]"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        <item.icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-950 dark:text-white">{item.title}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* Careers & Job Seeker View */
        <section className="hero-surface border-b border-slate-200/80 dark:border-white/10">
          <div className="mx-auto grid max-w-7xl items-start gap-12 px-5 py-14 lg:grid-cols-12 lg:py-20">
            <div className="animate-fade-up lg:col-span-5 lg:pt-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/8 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/12 dark:text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Live Direct-Employer Job Index &amp; Career Suite
              </div>
              <h1 className="mt-5 font-serif text-4xl leading-[1.06] text-slate-950 sm:text-5xl lg:text-[54px] dark:text-white">
                Honest resumes. <em>Real</em> interviews.
              </h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                Search thousands of direct-employer openings across India and worldwide, score your
                PDF/DOCX resume without invented metrics, and tailor every application in seconds.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/jobs"
                  className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[13px] font-semibold"
                >
                  Explore Live Jobs
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/coach"
                  className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-[13px] font-semibold text-slate-900 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 dark:border-white/12 dark:bg-[#151c27] dark:text-white"
                >
                  Open Career Coach
                </Link>
              </div>

              <button
                type="button"
                onClick={() => setAudience("employers")}
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400"
              >
                Hiring for a team? Switch to Hiring desk
                <ArrowRight className="h-3 w-3" />
              </button>

              <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-slate-200 pt-6 dark:border-white/10">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Templates
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-slate-950 dark:text-white">56 ATS-safe</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Resources
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-slate-950 tabular-nums dark:text-white">
                    181 curated
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Direct ATS
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    45+ boards
                  </dd>
                </div>
              </dl>
            </div>

            <div className="animate-fade-up-delay-1 lg:col-span-7" id="checker">
              <AtsChecker
                compact
                heading="Benchmark a PDF or DOCX resume against any role"
                subheading=""
              />
            </div>
          </div>
        </section>
      )}

      {/* Dual Bento Platform Overview */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="grid gap-5 md:grid-cols-2">
          <div className="panel-interactive p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <TrendingUp className="h-3 w-3" /> For Hiring Teams &amp; Agencies
            </span>
            <h2 className="mt-4 font-serif text-3xl text-slate-950 dark:text-white">
              Hire faster with auditable rubrics.
            </h2>
            <ul className="mt-6 divide-y divide-slate-200/80 border-y border-slate-200/80 text-[13px] dark:divide-white/8 dark:border-white/8">
              {[
                { href: "/employer/shortlist", title: "Bulk Resume Shortlister", meta: "Batch PDF/DOCX + Blind Mode" },
                { href: "/employer/post-job", title: "Direct-Apply Job Posting", meta: "On-platform intake" },
                { href: "/employer/applicants", title: "Unified Applicant Pipeline", meta: "Scorecards & CSV export" },
                { href: "/employer", title: "Hiring Dashboard", meta: "Overview & lifecycle" },
                { href: "/employer/billing", title: "Regional Billing", meta: "Auto-detected currency" },
              ].map((row) => (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    className="group flex items-center justify-between gap-4 py-3.5 transition"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                      {row.title}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 group-hover:text-emerald-600 dark:text-slate-400 dark:group-hover:text-emerald-400">
                      {row.meta}
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel-interactive p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              <Sparkles className="h-3 w-3" /> For Job Seekers
            </span>
            <h2 className="mt-4 font-serif text-3xl text-slate-950 dark:text-white">
              Move from search to offer with clarity.
            </h2>
            <ul className="mt-6 divide-y divide-slate-200/80 border-y border-slate-200/80 text-[13px] dark:divide-white/8 dark:border-white/8">
              {[
                { href: "/jobs", title: "India & Global Job Index", meta: "32k+ live · clean filters" },
                { href: "/resume-examples", title: "56 Resume Examples", meta: "ATS-safe PDF & DOCX" },
                { href: "/salary-calculator", title: "Salary & CTC Calculator", meta: "India New/Old + Global" },
                { href: "/linkedin-audit", title: "LinkedIn Profile Auditor", meta: "Headline & keyword check" },
                { href: "/cover-letter", title: "Cover Letter & Job Clipper", meta: "Evidence-locked drafts" },
                { href: "/coach", title: "Career Coach & Library", meta: "Configurable · 181 links" },
              ].map((row) => (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    className="group flex items-center justify-between gap-4 py-3.5 transition"
                  >
                    <span className="font-semibold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                      {row.title}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 group-hover:text-emerald-600 dark:text-slate-400 dark:group-hover:text-emerald-400">
                      {row.meta}
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Evidence Standard Comparison */}
      <section className="border-y border-slate-200 bg-white py-16 dark:border-white/10 dark:bg-[#0a0e14]">
        <div className="mx-auto max-w-5xl px-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Evidence Standard
          </p>
          <h2 className="mt-2 font-serif text-3xl text-slate-950 sm:text-4xl dark:text-white">
            Built to hold up in a real interview.
          </h2>

          <div className="panel mt-8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-slate-200 bg-slate-50 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">Original Resume Line</th>
                    <th className="px-5 py-3.5">Typical Rewriter</th>
                    <th className="px-5 py-3.5 text-emerald-700 dark:text-emerald-400">
                      {brand.name} Evidence-Locked
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-white/8">
                  <tr>
                    <td className="px-5 py-4 text-slate-600 dark:text-slate-400">
                      &ldquo;Worked on Go APIs and PostgreSQL queries.&rdquo;
                    </td>
                    <td className="px-5 py-4 text-rose-600 dark:text-rose-400">
                      &ldquo;Drove <strong>47% revenue growth</strong> and saved{" "}
                      <strong>$320K</strong>.&rdquo;
                    </td>
                    <td className="px-5 py-4 text-slate-900 dark:text-slate-100">
                      &ldquo;Built and maintained Go APIs and PostgreSQL queries.{" "}
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        [ADD METRIC]
                      </span>
                      &rdquo;
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <PricingSection />

      {/* Role Directory */}
      <section className="mx-auto max-w-7xl px-5 py-10">
        <div className="border-t border-slate-200 pt-10 dark:border-white/10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl text-slate-950 dark:text-white">
              {audience === "employers" ? "Hiring rubrics by role" : "ATS guides by role"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {audience === "employers"
                ? "Must-have criteria & recruiter shortlisting guides"
                : "Skill checklists & PDF/DOCX analyzers"}
            </p>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_SEO_GUIDES.map((role) => (
              <Link
                key={role.slug}
                href={audience === "employers" ? `/resume-screening/${role.slug}` : `/ats-checker/${role.slug}`}
                className="panel-interactive group p-5"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-slate-950 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                  <span>{role.title}</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-500" />
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {role.coreSkills.slice(0, 4).join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
