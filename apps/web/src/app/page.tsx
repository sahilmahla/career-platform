import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  FileText,
  GraduationCap,
  KanbanSquare,
  MessageSquare,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { AtsChecker } from "@/components/AtsChecker";
import { PricingSection } from "@/components/PricingSection";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

const FAQS = [
  {
    question: "Can I upload a PDF or DOCX resume instead of pasting text?",
    answer:
      "Yes. Upload .pdf, .docx, or .txt resumes up to 5 MB directly inside the ATS checker and Resume Studio. Files are checked with magic-byte validation and parsed server-side into selectable text.",
  },
  {
    question: "Does this invent fake metrics or fake job experience on my resume?",
    answer:
      "Never. Every suggested bullet maps to a real source fact ID from your resume. When a bullet lacks a measurable outcome, we insert an explicit [ADD METRIC] placeholder instead of fabricating numbers.",
  },
  {
    question: "Which export formats are supported?",
    answer:
      "Resume Studio lets you switch between 3 clean single-column ATS-safe templates and export both real downloadable .DOCX files and crisp selectable-text PDFs.",
  },
  {
    question: "Where do job listings come from?",
    answer:
      "Only legally permitted public feeds with direct attribution links (Remotive, Arbeitnow, and optional USAJOBS), deduplicated and filtered for freshness. You can also paste any job posting URL text directly.",
  },
  {
    question: "Is my resume stored when I run a free ATS check?",
    answer:
      "No. Anonymous ATS checks run deterministically without storing your resume file. Accounts are only needed if you choose to sync resumes and applications across devices.",
  },
];

const MODULES = [
  {
    href: "/jobs",
    icon: Briefcase,
    title: "Matched Job Board",
    desc: "Compliant remote & public listings ranked against your resume skills with matched/missing badges.",
    cta: "Browse jobs",
    span: "lg:col-span-2",
  },
  {
    href: "/resume",
    icon: FileText,
    title: "Resume Studio",
    desc: "Import PDF/DOCX, pick from 3 ATS-safe templates, and export clean PDF or downloadable DOCX.",
    cta: "Build resume",
    span: "",
  },
  {
    href: "/tailor",
    icon: FileCheck2,
    title: "Evidence-Locked Tailorer",
    desc: "Side-by-side diffs linked to source fact IDs with [ADD METRIC] prompts and honest skill gaps.",
    cta: "Tailor bullets",
    span: "",
  },
  {
    href: "/interview",
    icon: MessageSquare,
    title: "Interview Prep",
    desc: "Role-specific technical & behavioral questions, STAR answer workspace, and instant feedback.",
    cta: "Start practice",
    span: "",
  },
  {
    href: "/roadmap",
    icon: GraduationCap,
    title: "Skill-Gap Roadmaps",
    desc: "Beginner-to-advanced learning paths, free resources, portfolio projects, and progress tracking.",
    cta: "Build roadmap",
    span: "",
  },
  {
    href: "/tracker",
    icon: KanbanSquare,
    title: "Application Tracker",
    desc: "Track saved, applied, interview, and offer stages with notes and one-click CSV export.",
    cta: "Open tracker",
    span: "lg:col-span-3",
  },
];

export default function HomePage() {
  const baseUrl = brand.appUrl.replace(/\/+$/, "");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: brand.name,
        url: baseUrl,
        description: brand.description,
      },
      {
        "@type": "SoftwareApplication",
        name: brand.name,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: baseUrl,
        description: brand.description,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white bg-grid-subtle">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 right-0 h-96 w-96 rounded-full bg-teal-400/15 blur-3xl"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3.5 py-1 text-xs font-semibold text-teal-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Evidence-first career workspace · Zero invented metrics
            </div>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-6xl">
              Land more interviews with{" "}
              <span className="text-teal-700">honest, ATS-ready</span> resumes.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Upload your PDF or DOCX resume to benchmark against any job posting, see exact skill
              gaps, tailor bullets without hallucinated claims, match verified jobs, and prep
              interviews — all in one fast workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#checker"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
              >
                Upload PDF / DOCX resume
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                href="/jobs"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                Explore matched jobs
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                PDF, DOCX &amp; TXT upload
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                Real DOCX &amp; PDF exports
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600" />
                No signup required to scan
              </span>
            </div>
          </div>

          {/* Crisp architectural preview card */}
          <div className="lg:col-span-5">
            <div className="card-elevated rounded-3xl p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Sample Match Breakdown
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    Senior Backend Engineer
                  </p>
                </div>
                <div className="rounded-2xl bg-teal-50 px-3.5 py-2 text-center ring-1 ring-teal-200/80">
                  <span className="font-mono text-2xl font-bold text-teal-800">84</span>
                  <span className="block text-[10px] font-semibold uppercase text-teal-700">
                    / 100
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                {[
                  { label: "Keywords & Skills", val: "42/50", pct: 84, color: "bg-teal-600" },
                  { label: "Standard Sections", val: "20/20", pct: 100, color: "bg-teal-600" },
                  { label: "Evidence & Length", val: "11/15", pct: 73, color: "bg-amber-500" },
                  { label: "ATS Formatting", val: "15/15", pct: 100, color: "bg-teal-600" },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between text-xs font-medium text-slate-700">
                      <span>{row.label}</span>
                      <span className="font-mono text-slate-500">{row.val}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${row.color}`} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl bg-slate-950 p-4 text-xs text-slate-200">
                <div className="flex items-center justify-between font-mono text-[10px] text-teal-400">
                  <span>fact-2 · evidence-locked</span>
                  <span>0 fabricated stats</span>
                </div>
                <p className="mt-2 leading-relaxed">
                  Built Go REST APIs &amp; PostgreSQL migrations with automated CI/CD.{" "}
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    [ADD METRIC]
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main interactive drag-and-drop PDF/DOCX checker */}
      <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-5 pb-12 sm:-mt-12">
        <AtsChecker />
      </section>

      {/* Complete feature suite bento grid */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Complete workflow
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything from first job search to offer signed.
          </h2>
          <p className="mt-3 text-sm text-slate-600">
            One fast, connected career OS — your resume feeds job match scores, tailoring diffs,
            interview prep, and skill roadmaps automatically.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className={`card-elevated group flex flex-col justify-between rounded-3xl p-6 transition hover:-translate-y-0.5 hover:border-teal-300 ${mod.span}`}
              >
                <div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100 transition group-hover:bg-teal-700 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{mod.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{mod.desc}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700">
                  {mod.cta}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Honesty comparison */}
      <section className="border-y border-slate-200/80 bg-white py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Why candidates switch
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Stop submitting made-up numbers you can&apos;t defend in interviews.
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-rose-200 bg-rose-50/40 p-7">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-rose-800">
                <XCircle className="h-4 w-4" />
                Typical resume rewriters
              </div>
              <p className="mt-4 rounded-xl bg-white p-4 text-sm leading-relaxed text-slate-700 ring-1 ring-rose-100">
                &ldquo;Spearheaded cloud migration driving <strong>47% revenue growth</strong> and
                saving <strong>$320K annually</strong> across 14 global teams.&rdquo;
              </p>
              <p className="mt-3 text-xs leading-relaxed text-rose-800">
                Fabricated numbers fall apart on the first recruiter follow-up question and destroy
                trust immediately.
              </p>
            </div>

            <div className="rounded-3xl border border-teal-200 bg-teal-50/40 p-7">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-teal-900">
                <CheckCircle2 className="h-4 w-4" />
                {brand.name} evidence-locked diff
              </div>
              <p className="mt-4 rounded-xl bg-white p-4 text-sm leading-relaxed text-slate-900 ring-1 ring-teal-200">
                &ldquo;Built and maintained Go REST APIs and PostgreSQL migrations with CI checks.{" "}
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs text-amber-900">
                  [ADD METRIC: real latency or users]
                </span>
                &rdquo;
              </p>
              <p className="mt-3 text-xs leading-relaxed text-teal-900">
                Linked strictly to <code className="font-mono">sourceFactId</code> from your own
                history — sharper phrasing, zero lies.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <PricingSection />

      {/* B2B Employer / HR Banner */}
      <section className="mx-auto max-w-7xl px-5 py-6">
        <div className="overflow-hidden rounded-3xl bg-slate-950 p-8 text-white shadow-xl sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <span className="inline-block rounded-full bg-teal-500/20 px-3 py-1 text-xs font-semibold text-teal-300">
                For Companies &amp; HR Departments
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Hiring? Shortlist 30+ resumes in seconds &amp; accept direct applications.
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                Stop redirecting candidates away to competing boards and stop triaging hundreds of
                PDFs manually. Publish direct-apply roles and screen applicant batches with
                transparent must-have gates, verified resume quotes, and CSV exports.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col">
              <Link
                href="/employer/shortlist"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-teal-400"
              >
                Try Bulk Resume Shortlister
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/for-employers"
                className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                View HR plans ($99 / $249)
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Role-specific SEO directory */}
      <section className="mx-auto max-w-7xl px-5 py-12">
        <div className="card-elevated rounded-3xl p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Role playbooks
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                Free ATS Resume Checkers by Role
              </h2>
            </div>
            <p className="text-sm text-slate-600">
              Curated skill checklists, bullet upgrades, and sample job descriptions.
            </p>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_SEO_GUIDES.map((role) => (
              <Link
                key={role.slug}
                href={`/ats-checker/${role.slug}`}
                className="group rounded-2xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-teal-300 hover:bg-teal-50/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">{role.title}</span>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700" />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {role.coreSkills.slice(0, 5).join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="mx-auto max-w-4xl px-5 py-16">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">
          Frequently asked questions
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.question}
              className="group rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-xs"
            >
              <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900">
                {faq.question}
              </summary>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
