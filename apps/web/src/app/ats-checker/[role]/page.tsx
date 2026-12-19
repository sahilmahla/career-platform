import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AtsChecker } from "@/components/AtsChecker";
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
  return {
    title: guide.headline,
    description: guide.metaDescription,
    alternates: { canonical: `/ats-checker/${guide.slug}` },
    openGraph: {
      title: `${guide.headline} | ${brand.name}`,
      description: guide.metaDescription,
      url: `${brand.appUrl.replace(/\/+$/, "")}/ats-checker/${guide.slug}`,
    },
  };
}

export default async function RoleAtsPage({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role: slug } = await params;
  const guide = getRoleGuideBySlug(slug);
  if (!guide) notFound();

  const baseUrl = brand.appUrl.replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: guide.headline,
            item: `${baseUrl}/ats-checker/${guide.slug}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: guide.faqs.map((f) => ({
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

      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5c57] hover:text-[#163a2e]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to overview
        </Link>
        <p className="mt-4 font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          {guide.title} ATS guide
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110] sm:text-5xl">
          {guide.headline}
        </h1>
        <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[#5c5c57]">{guide.intro}</p>
        <p className="mt-2 text-xs text-[#5c5c57]">
          Hiring for this role?{" "}
          <Link
            href={`/resume-screening/${guide.slug}`}
            className="font-medium text-[#163a2e] underline underline-offset-2"
          >
            Open the {guide.title} recruiter screening guide →
          </Link>
        </p>
      </div>

      <AtsChecker
        initialJobDescription={guide.sampleJd}
        heading={`Check your ${guide.title} resume`}
        subheading="Drop your PDF or DOCX resume to test against the pre-loaded sample role — or paste any live job posting."
      />

      <div className="grid gap-5 md:grid-cols-2">
        <div className="panel p-6">
          <h2 className="font-serif text-xl text-[#111110]">High-signal {guide.title} keywords</h2>
          <p className="mt-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#163a2e]">
            Core skills
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
            {guide.coreSkills.map((s) => (
              <span
                key={s}
                className="rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-0.5 text-[#163a2e]"
              >
                {s}
              </span>
            ))}
          </div>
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

        <div className="panel p-6">
          <h2 className="font-serif text-xl text-[#111110]">Pre-submit checklist</h2>
          <ul className="mt-3 space-y-2.5 text-[13px] text-[#3a3a36]">
            {guide.checklist.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#163a2e]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-[10px] border border-rose-200 bg-rose-50/50 p-6">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-rose-800">
            <XCircle className="h-3.5 w-3.5" /> Weak bullet
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-[#2a2a28]">&ldquo;{guide.weakBullet}&rdquo;</p>
        </div>
        <div className="rounded-[10px] border border-[#163a2e]/25 bg-[#eef3f0] p-6">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase text-[#163a2e]">
            <CheckCircle2 className="h-3.5 w-3.5" /> Stronger, honest bullet
          </div>
          <p className="mt-3 text-[13px] leading-relaxed text-[#111110]">&ldquo;{guide.strongBullet}&rdquo;</p>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-serif text-2xl text-[#111110]">{guide.title} resume FAQs</h2>
        {guide.faqs.map((faq) => (
          <details key={faq.question} className="panel px-5 py-4">
            <summary className="cursor-pointer list-none text-[14px] font-medium text-[#111110]">
              {faq.question}
            </summary>
            <p className="mt-2 text-[13px] leading-relaxed text-[#5c5c57]">{faq.answer}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
