"use client";

import { ArrowRight, CheckCircle2, EyeOff, FileCheck2, Inbox, Plus, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { AtsChecker } from "@/components/AtsChecker";
import { useAudience } from "@/components/AudienceProvider";
import { PricingSection } from "@/components/PricingSection";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

const DEMO_SHORTLIST = [
  { rank: 1, name: "Candidate A", score: 92, skills: "Go · PostgreSQL · Docker", gate: "Passed" },
  { rank: 2, name: "Candidate B", score: 84, skills: "Go · SQL · REST APIs", gate: "Passed" },
  { rank: 3, name: "Candidate C", score: 58, skills: "Python · Flask", gate: "Missing Go" },
];

export function HomeWorkspace() {
  const { audience, setAudience } = useAudience();

  return (
    <>
      {audience === "b2b" ? (
        /* DEFAULT: B2B Employer / HR Hiring Desk */
        <section className="hero-surface border-b border-[#e2e1dc]">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 lg:grid-cols-12 lg:py-16">
            <div className="lg:col-span-5">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-[#163a2e]/20 bg-[#eef3f0] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#163a2e]">
                <ShieldCheck className="h-3 w-3" /> For Employers, HR &amp; Agencies
              </p>
              <h1 className="mt-4 font-serif text-5xl leading-[1.03] tracking-tight text-[#111110] sm:text-6xl">
                Screen resumes on <em>real</em> evidence.
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#5c5c57]">
                Upload a batch of PDF/DOCX resumes against your role rubric. Get transparent ranked
                shortlists with verbatim quote evidence, must-have skill gates, and blind screening.
              </p>

              <div className="mt-7 flex flex-wrap gap-2.5">
                <Link
                  href="/employer/shortlist"
                  className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#1e4d3e]"
                >
                  Open Bulk Shortlister
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/employer/post-job"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white px-4 py-2.5 text-[13px] font-medium text-[#111110] transition hover:bg-[#f2f2ee]"
                >
                  <Plus className="h-3.5 w-3.5" /> Post direct job
                </Link>
              </div>

              <button
                type="button"
                onClick={() => setAudience("b2c")}
                className="mt-4 text-xs font-medium text-[#5c5c57] underline-offset-4 transition hover:text-[#163a2e] hover:underline"
              >
                Looking for a job instead? Switch to B2C mode →
              </button>

              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[#e2e1dc] pt-6">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                    Batch size
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-[#111110] tabular-nums">
                    Up to 30 CVs
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                    Bias control
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-[#111110]">Blind screening</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                    Pricing
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-[#163a2e]">10% below market</dd>
                </div>
              </dl>
            </div>

            {/* Interactive B2B Workbench Preview */}
            <div className="lg:col-span-7">
              <div className="panel overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e1dc] bg-[#f2f2ee]/60 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#163a2e]" aria-hidden="true" />
                    <span className="font-mono text-[11px] font-semibold text-[#111110]">
                      Shortlist Preview · Senior Backend Engineer
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5c5c57]">
                    <EyeOff className="h-3 w-3 text-[#163a2e]" /> Blind mode ready
                  </span>
                </div>

                <div className="divide-y divide-[#e2e1dc]">
                  {DEMO_SHORTLIST.map((row) => (
                    <div key={row.rank} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#f2f2ee] font-mono text-[11px] font-semibold text-[#5c5c57] tabular-nums">
                          #{row.rank}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#111110]">{row.name}</p>
                          <p className="truncate text-xs text-[#5c5c57]">{row.skills}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                            row.gate === "Passed"
                              ? "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {row.gate}
                        </span>
                        <span className="font-mono text-sm font-semibold text-[#111110] tabular-nums">
                          {row.score}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid gap-px border-t border-[#e2e1dc] bg-[#e2e1dc] sm:grid-cols-3">
                  <Link
                    href="/employer/shortlist"
                    className="flex items-center gap-2.5 bg-white p-4 transition hover:bg-[#fafaf8]"
                  >
                    <FileCheck2 className="h-4 w-4 text-[#163a2e]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111110]">Bulk Shortlister</p>
                      <p className="text-[11px] text-[#5c5c57]">Pilot free on 10 CVs</p>
                    </div>
                  </Link>
                  <Link
                    href="/employer/applicants"
                    className="flex items-center gap-2.5 bg-white p-4 transition hover:bg-[#fafaf8]"
                  >
                    <Inbox className="h-4 w-4 text-[#163a2e]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111110]">Applicant Inbox</p>
                      <p className="text-[11px] text-[#5c5c57]">Scorecards &amp; stages</p>
                    </div>
                  </Link>
                  <Link
                    href="/employer"
                    className="flex items-center gap-2.5 bg-white p-4 transition hover:bg-[#fafaf8]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#163a2e]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111110]">Hiring Dashboard</p>
                      <p className="text-[11px] text-[#5c5c57]">Roles, audit &amp; billing</p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        /* B2C Job Seeker Career Desk */
        <section className="hero-surface border-b border-[#e2e1dc]">
          <div className="mx-auto grid max-w-7xl items-start gap-10 px-5 py-12 lg:grid-cols-12 lg:py-16">
            <div className="lg:col-span-5 lg:pt-4">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#163a2e]">
                Career Desk · For Job Seekers
              </p>
              <h1 className="mt-4 font-serif text-5xl leading-[1.03] tracking-tight text-[#111110] sm:text-6xl">
                Honest resumes. <em>Clear</em> offers.
              </h1>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#5c5c57]">
                Benchmark your PDF/DOCX resume against any job description without fabricated
                metrics, build with 56 ATS-safe templates, and browse 400+ live roles by country
                and language.
              </p>

              <div className="mt-7 flex flex-wrap gap-2.5">
                <Link
                  href="/jobs"
                  className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#1e4d3e]"
                >
                  Browse 400+ jobs
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/coach"
                  className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2.5 text-[13px] font-medium text-[#111110] transition hover:bg-[#f2f2ee]"
                >
                  Open Coach
                </Link>
              </div>

              <button
                type="button"
                onClick={() => setAudience("b2b")}
                className="mt-4 text-xs font-medium text-[#5c5c57] underline-offset-4 transition hover:text-[#163a2e] hover:underline"
              >
                Hiring for a team? Switch to B2B mode →
              </button>

              <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[#e2e1dc] pt-6">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                    Templates
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-[#111110]">56 ATS-safe</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                    Resources
                  </dt>
                  <dd className="mt-1 font-mono text-xs font-semibold text-[#111110] tabular-nums">
                    181 curated
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                    Pricing
                  </dt>
                  <dd className="mt-1 text-xs font-semibold text-[#163a2e]">10% below market</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7" id="checker">
              <AtsChecker
                compact
                heading="Check a PDF or DOCX resume against any role"
                subheading=""
              />
            </div>
          </div>
        </section>
      )}

      {/* Dual Product Index */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="grid gap-px overflow-hidden rounded-[12px] border border-[#e2e1dc] bg-[#e2e1dc] md:grid-cols-2">
          <div className="bg-white p-8 sm:p-10">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#163a2e]">
              For Companies &amp; HR · B2B
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#111110]">
              Screen every applicant on verifiable evidence.
            </h2>
            <ul className="mt-6 divide-y divide-[#e2e1dc] border-y border-[#e2e1dc] text-[13px]">
              {[
                { href: "/employer/shortlist", title: "Bulk Resume Shortlister", meta: "Batch PDF/DOCX + Blind Mode" },
                { href: "/employer/post-job", title: "Direct-Apply Job Posting", meta: "Keep candidates on-platform" },
                { href: "/employer/applicants", title: "Unified Pipeline & Inbox", meta: "Stages, scorecards, CSV export" },
                { href: "/employer", title: "Hiring Dashboard", meta: "Overview, lifecycle & onboarding" },
                { href: "/employer/billing", title: "Regional Billing & Credits", meta: "Auto-detected currency" },
              ].map((row) => (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    className="flex items-center justify-between gap-4 py-3 transition hover:text-[#163a2e]"
                  >
                    <span className="font-medium text-[#111110]">{row.title}</span>
                    <span className="font-mono text-[11px] text-[#5c5c57]">{row.meta} →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#f2f2ee]/45 p-8 sm:p-10">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              For Job Seekers · B2C
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#111110]">
              Apply with clarity instead of guesswork.
            </h2>
            <ul className="mt-6 divide-y divide-[#e2e1dc] border-y border-[#e2e1dc] text-[13px]">
              {[
                { href: "/jobs", title: "Country & Global Job Board", meta: "400+ live · Language filters" },
                { href: "/resume", title: "Resume Studio", meta: "56 templates · DOCX & PDF" },
                { href: "/tailor", title: "Honest Resume Tailorer", meta: "Evidence-locked bullet diffs" },
                { href: "/interview", title: "Interview Prep Studio", meta: "STAR scoring & timer" },
                { href: "/coach", title: "Coach & Resource Library", meta: "Configurable · 181 links" },
                { href: "/tracker", title: "Application CRM & Offers", meta: "Kanban, goals & calculator" },
              ].map((row) => (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    className="flex items-center justify-between gap-4 py-3 transition hover:text-[#163a2e]"
                  >
                    <span className="font-medium text-[#111110]">{row.title}</span>
                    <span className="font-mono text-[11px] text-[#5c5c57]">{row.meta} →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Hairline Honesty Comparison Table */}
      <section className="border-y border-[#e2e1dc] bg-white py-16">
        <div className="mx-auto max-w-5xl px-5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
            Evidence Standard
          </p>
          <h2 className="mt-2 font-serif text-4xl text-[#111110]">
            Built to hold up under real recruiter scrutiny.
          </h2>

          <div className="mt-8 overflow-x-auto rounded-[10px] border border-[#e2e1dc]">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                <tr>
                  <th className="px-5 py-3">Original Resume Line</th>
                  <th className="px-5 py-3">Fabricated Rewriter</th>
                  <th className="px-5 py-3 text-[#163a2e]">{brand.name} Evidence-Locked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e1dc]">
                <tr>
                  <td className="px-5 py-4 text-[#5c5c57]">
                    &ldquo;Worked on Go APIs and PostgreSQL queries.&rdquo;
                  </td>
                  <td className="px-5 py-4 text-rose-700">
                    &ldquo;Drove <strong>47% revenue growth</strong> and saved <strong>$320K</strong>.&rdquo;
                  </td>
                  <td className="px-5 py-4 text-[#111110]">
                    &ldquo;Built and maintained Go APIs and PostgreSQL queries.{" "}
                    <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] text-amber-800">
                      [ADD METRIC]
                    </span>
                    &rdquo;
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <PricingSection />

      {/* Role Directory */}
      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="border-t border-[#e2e1dc] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl text-[#111110]">
              {audience === "b2b" ? "Hiring rubrics by role" : "ATS guides by role"}
            </h2>
            <p className="text-xs text-[#5c5c57]">
              {audience === "b2b"
                ? "Must-have criteria & recruiter shortlisting guides"
                : "Curated skill checklists & PDF/DOCX checkers"}
            </p>
          </div>
          <div className="mt-6 grid gap-px overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-[#e2e1dc] sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_SEO_GUIDES.map((role) => (
              <Link
                key={role.slug}
                href={audience === "b2b" ? `/resume-screening/${role.slug}` : `/ats-checker/${role.slug}`}
                className="bg-white p-5 transition hover:bg-[#fafaf8]"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-[#111110]">
                  <span>{role.title}</span>
                  <span className="font-mono text-xs text-[#5c5c57]">→</span>
                </div>
                <p className="mt-1.5 text-xs text-[#5c5c57]">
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
