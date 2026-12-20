import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AtsChecker } from "@/components/AtsChecker";
import { PricingSection } from "@/components/PricingSection";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

const FAQS = [
  {
    question: "Can I upload a PDF or DOCX resume directly?",
    answer:
      "Yes. Both candidates and HR teams can upload .pdf, .docx, or .txt files up to 5 MB with magic-byte verification and instant text extraction.",
  },
  {
    question: "How do direct employer jobs differ from partner feed listings?",
    answer:
      "Direct employer postings live on this platform with an on-platform application form straight into the company's HR shortlist inbox. External partner feeds (USAJOBS, Remotive, Arbeitnow) are clearly labeled and open full details here before linking to the original source.",
  },
  {
    question: "Do HR teams get transparent scores instead of black-box rankings?",
    answer:
      "Every shortlist rank shows exact must-have skill hits, missing requirements, verbatim resume quote evidence, and an optional Blind Screening toggle that hides candidate identity during triage.",
  },
  {
    question: "Why is pricing different for India, UK, EU, US, Canada, and Australia?",
    answer:
      "Rates reflect local currency and purchasing-power parity so independent candidates and SMB employers worldwide can afford the platform fairly.",
  },
];

export default function HomePage() {
  const baseUrl = brand.appUrl.replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: brand.name, url: baseUrl, description: brand.description },
      {
        "@type": "SoftwareApplication",
        name: brand.name,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: baseUrl,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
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

      {/* Editorial Asymmetric Masthead + Real Working Tool Above the Fold */}
      <section className="border-b border-[#e2e1dc] bg-[#fafaf8]">
        <div className="mx-auto grid max-w-7xl items-start gap-10 px-5 py-12 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-5 lg:pt-4">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#163a2e]">
              Hiring &amp; Career Desk
            </p>
            <h1 className="mt-4 font-serif text-5xl leading-[1.03] tracking-tight text-[#111110] sm:text-6xl">
              Honest resumes. <em>Clear</em> shortlists.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#5c5c57]">
              A two-sided hiring platform where job seekers benchmark PDF/DOCX resumes without
              fabricated metrics — and HR teams rank every applicant with verbatim evidence.
            </p>

            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link
                href="/employer/shortlist"
                className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white transition hover:bg-[#1e4d3e]"
              >
                HR Bulk Shortlister
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/jobs"
                className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2.5 text-[13px] font-medium text-[#111110] transition hover:bg-[#f2f2ee]"
              >
                Browse jobs
              </Link>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-[#e2e1dc] pt-6">
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                  Formats
                </dt>
                <dd className="mt-1 text-xs font-semibold text-[#111110]">PDF · DOCX · TXT</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                  HR Batch
                </dt>
                <dd className="mt-1 font-mono text-xs font-semibold text-[#111110] tabular-nums">
                  Up to 30 CVs
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                  Markets
                </dt>
                <dd className="mt-1 text-xs font-semibold text-[#111110]">6 Regions · PPP</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7">
            <AtsChecker
              compact
              heading="Check a PDF or DOCX resume against any role"
              subheading="Runs locally with deterministic rules and stores nothing."
            />
          </div>
        </div>
      </section>

      {/* Dual Audience Editorial Split */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="grid gap-0 overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white md:grid-cols-2 md:divide-x md:divide-[#e2e1dc]">
          <div className="p-8 sm:p-10">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              For Job Seekers · B2C
            </p>
            <h2 className="mt-3 font-serif text-3xl text-[#111110]">
              Apply with clarity instead of guesswork.
            </h2>
            <ul className="mt-6 divide-y divide-[#e2e1dc] border-y border-[#e2e1dc] text-[13px]">
              {[
                { href: "/jobs", title: "Direct & Matched Job Board", meta: "On-platform detail pages" },
                { href: "/resume", title: "Resume Studio", meta: "56 templates · Client DOCX & PDF" },
                { href: "/tailor", title: "Evidence-Locked Tailorer", meta: "Zero invented metrics" },
                { href: "/interview", title: "Interview Prep", meta: "Role Q&A + STAR rubric" },
                { href: "/roadmap", title: "Skill-Gap Roadmaps", meta: "Free resources & projects" },
                { href: "/tracker", title: "Application Tracker", meta: "Pipeline + CSV export" },
              ].map((row) => (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    className="flex items-center justify-between gap-4 py-3 transition hover:text-[#163a2e]"
                  >
                    <span className="font-medium">{row.title}</span>
                    <span className="font-mono text-[11px] text-[#5c5c57]">{row.meta} →</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[#e2e1dc] bg-[#f2f2ee]/45 p-8 sm:p-10 md:border-t-0">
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
                { href: "/employer/applicants", title: "Applicant Pipeline & Inbox", meta: "Stages, notes, CSV export" },
                { href: "/employer/billing", title: "Regional Billing & Credits", meta: "US · UK · EU · CA · AU · IN" },
                { href: "/for-employers", title: "HR Platform Overview", meta: "Pilot free on 10 CVs" },
              ].map((row) => (
                <li key={row.href}>
                  <Link
                    href={row.href}
                    className="flex items-center justify-between gap-4 py-3 transition hover:text-[#163a2e]"
                  >
                    <span className="font-medium">{row.title}</span>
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
                  <td className="px-5 py-4 text-[#991b1b]">
                    &ldquo;Drove <strong>47% revenue growth</strong> and saved <strong>$320K</strong>.&rdquo;
                  </td>
                  <td className="px-5 py-4 text-[#111110]">
                    &ldquo;Built and maintained Go APIs and PostgreSQL queries.{" "}
                    <span className="rounded border border-[#fde68a] bg-[#fffbeb] px-1.5 py-0.5 font-mono text-[11px] text-[#92400e]">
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

      <PricingSection defaultAudience="b2b" />

      {/* Role Directory */}
      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="border-t border-[#e2e1dc] pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl text-[#111110]">ATS guides by role</h2>
            <p className="text-xs text-[#5c5c57]">Curated skill checklists &amp; PDF/DOCX checkers</p>
          </div>
          <div className="mt-6 grid gap-px overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-[#e2e1dc] sm:grid-cols-2 lg:grid-cols-4">
            {ROLE_SEO_GUIDES.map((role) => (
              <Link
                key={role.slug}
                href={`/ats-checker/${role.slug}`}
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

      {/* Clean Hairline FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-16">
        <h2 className="font-serif text-4xl text-[#111110]">Questions</h2>
        <div className="mt-6 divide-y divide-[#e2e1dc] border-y border-[#e2e1dc]">
          {FAQS.map((faq) => (
            <details key={faq.question} className="group py-4">
              <summary className="cursor-pointer list-none text-sm font-semibold text-[#111110]">
                {faq.question}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[#5c5c57]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
