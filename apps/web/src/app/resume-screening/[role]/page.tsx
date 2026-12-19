import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { getRoleGuideBySlug, ROLE_SEO_GUIDES } from "@/data/roles";

export function generateStaticParams() {
  return ROLE_SEO_GUIDES.map((role) => ({ role: role.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ role: string }>;
}): Promise<Metadata> {
  const { role: slug } = await params;
  const guide = getRoleGuideBySlug(slug);
  if (!guide) return {};
  const title = `${guide.title} Resume Screening & Shortlisting Rubric`;
  const description = `Screen bulk ${guide.title} PDF and DOCX resumes with transparent must-have gates, alias matching, blind review mode, and exact resume evidence quotes.`;
  return {
    title,
    description,
    alternates: { canonical: `/resume-screening/${guide.slug}` },
    openGraph: {
      title: `${title} | ${brand.name}`,
      description,
      url: `${brand.appUrl.replace(/\/+$/, "")}/resume-screening/${guide.slug}`,
    },
  };
}

const RUBRIC_WEIGHTS = [
  { criterion: "Must-have skills", weight: "40%", note: "Exact matches plus normalized aliases (e.g. Golang/Go, Postgres/PostgreSQL, K8s/Kubernetes)." },
  { criterion: "Nice-to-have differentiators", weight: "25%", note: "Secondary tools and architecture signals that separate strong finalists from baseline fits." },
  { criterion: "Relevant impact evidence", weight: "20%", note: "Action-oriented bullets with verifiable metrics or concrete production ownership." },
  { criterion: "Clarity & parse integrity", weight: "15%", note: "Clean section structure, readable contact details, and zero hidden text." },
];

export default async function RoleScreeningPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role: slug } = await params;
  const guide = getRoleGuideBySlug(slug);
  if (!guide) notFound();

  const baseUrl = brand.appUrl.replace(/\/+$/, "");
  const faqItems = [
    {
      question: `How does blind screening work for ${guide.title} batches?`,
      answer:
        "Enable the Blind Screening toggle inside the shortlist console to hide candidate names, email addresses, and phone numbers during initial ranking. Triage stays anchored to verified skill coverage and verbatim resume quotes.",
    },
    {
      question: `What file formats are supported for bulk ${guide.title} screening?`,
      answer:
        "Upload PDF, DOCX, or TXT resumes with server-side magic-byte validation. Single batches screen cleanly in the browser console while the Go worker queue handles larger asynchronous batches.",
    },
    {
      question: `Does ${brand.name} auto-reject candidates without human review?`,
      answer:
        "No. Every rank is advisory and cites exact matched lines, missing skills, and rubric weights so recruiters and hiring managers always make the final decision.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "For Employers", item: `${baseUrl}/for-employers` },
          {
            "@type": "ListItem",
            position: 3,
            name: `${guide.title} Resume Screening`,
            item: `${baseUrl}/resume-screening/${guide.slug}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-5 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="border-b border-[#e2e1dc] pb-8">
        <Link
          href="/for-employers"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5c57] hover:text-[#163a2e]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to employers overview
        </Link>
        <p className="mt-4 font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          B2B Recruiting Playbook · {guide.title}
        </p>
        <h1 className="mt-2 max-w-3xl font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          Screen {guide.title} resumes with verifiable evidence.
        </h1>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[#5c5c57]">
          Replace keyword guesswork and opaque AI scores with an auditable {guide.title} rubric.
          Upload a batch of PDF/DOCX resumes, inspect verbatim evidence quotes in the slide-over
          drawer, toggle blind screening, and export a shortlist CSV.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/employer/shortlist"
            className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e]"
          >
            Run {guide.shortTitle} Shortlist
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/employer/post-job"
            className="rounded-md border border-[#e2e1dc] bg-white px-5 py-2.5 text-[13px] font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Post direct-apply {guide.shortTitle} role
          </Link>
          <Link
            href={`/ats-checker/${guide.slug}`}
            className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-4 py-2.5 text-[13px] font-medium text-[#5c5c57] hover:text-[#111110]"
          >
            Candidate ATS guide →
          </Link>
        </div>
      </div>

      {/* Rubric weights */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#111110]">Recommended scoring rubric</h2>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#163a2e]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Human-in-the-loop · Zero auto-rejection
          </span>
        </div>
        <div className="panel overflow-hidden">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              <tr>
                <th className="px-4 py-2.5">Criterion</th>
                <th className="px-4 py-2.5">Weight</th>
                <th className="px-4 py-2.5">How it evaluates candidates</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e1dc]">
              {RUBRIC_WEIGHTS.map((row) => (
                <tr key={row.criterion}>
                  <td className="px-4 py-3 font-medium text-[#111110]">{row.criterion}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#163a2e] tabular-nums">
                    {row.weight}
                  </td>
                  <td className="px-4 py-3 text-[#5c5c57]">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Must-have & nice-to-have gates */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="panel p-6">
          <h2 className="font-serif text-xl text-[#111110]">Suggested must-have gate</h2>
          <p className="mt-1 text-xs text-[#5c5c57]">
            Copy directly into the Bulk Shortlister must-have field:
          </p>
          <div className="mt-3 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 font-mono text-xs text-[#111110]">
            {guide.coreSkills.slice(0, 6).join(", ")}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px]">
            {guide.coreSkills.map((s) => (
              <span
                key={s}
                className="rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-0.5 text-[#163a2e]"
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="panel p-6">
          <h2 className="font-serif text-xl text-[#111110]">Signal checklist for hiring managers</h2>
          <ul className="mt-3 space-y-2.5 text-[13px] text-[#3a3a36]">
            {guide.checklist.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#163a2e]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
            Bonus differentiators
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
            {guide.bonusSkills.map((s) => (
              <span
                key={s}
                className="rounded border border-[#e2e1dc] bg-[#f2f2ee] px-2.5 py-0.5 text-[#5c5c57]"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Sample JD */}
      <section className="panel p-6">
        <h2 className="font-serif text-xl text-[#111110]">Sample job description template</h2>
        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-4 font-mono text-xs leading-relaxed text-[#2a2a28]">
          {guide.sampleJd}
        </pre>
      </section>

      {/* Cross-links */}
      <section className="space-y-3">
        <h2 className="font-serif text-2xl text-[#111110]">More role screening rubrics</h2>
        <div className="flex flex-wrap gap-2">
          {ROLE_SEO_GUIDES.filter((r) => r.slug !== guide.slug).map((r) => (
            <Link
              key={r.slug}
              href={`/resume-screening/${r.slug}`}
              className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:border-[#163a2e] hover:text-[#163a2e]"
            >
              {r.title}
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="space-y-3">
        <h2 className="font-serif text-2xl text-[#111110]">Recruiter FAQs</h2>
        {faqItems.map((faq) => (
          <details key={faq.question} className="panel px-5 py-4">
            <summary className="cursor-pointer list-none text-[14px] font-medium text-[#111110]">
              {faq.question}
            </summary>
            <p className="mt-2 text-[13px] leading-relaxed text-[#5c5c57]">{faq.answer}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
