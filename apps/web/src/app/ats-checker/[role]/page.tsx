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
    <main className="mx-auto max-w-6xl space-y-12 px-5 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to overview
        </Link>
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-teal-700">
          {guide.title} playbook
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
          {guide.headline}
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">{guide.intro}</p>
      </div>

      <AtsChecker
        initialJobDescription={guide.sampleJd}
        heading={`Check your ${guide.title} resume`}
        subheading="Drop your PDF or DOCX resume to test against the pre-loaded sample role — or paste any live job posting."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card-elevated rounded-3xl p-6">
          <h2 className="text-base font-bold text-slate-900">
            High-signal {guide.title} keywords
          </h2>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-teal-800">
            Core skills
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {guide.coreSkills.map((s) => (
              <span
                key={s}
                className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 ring-1 ring-teal-200"
              >
                {s}
              </span>
            ))}
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Bonus differentiators
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {guide.bonusSkills.map((s) => (
              <span
                key={s}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="card-elevated rounded-3xl p-6">
          <h2 className="text-base font-bold text-slate-900">Pre-submit checklist</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-700">
            {guide.checklist.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-rose-200 bg-rose-50/40 p-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-rose-800">
            <XCircle className="h-4 w-4" /> Weak bullet
          </div>
          <p className="mt-3 text-sm text-slate-800">&ldquo;{guide.weakBullet}&rdquo;</p>
        </div>
        <div className="rounded-3xl border border-teal-200 bg-teal-50/40 p-6">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-teal-900">
            <CheckCircle2 className="h-4 w-4" /> Stronger, honest bullet
          </div>
          <p className="mt-3 text-sm text-slate-900">&ldquo;{guide.strongBullet}&rdquo;</p>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">{guide.title} resume FAQs</h2>
        {guide.faqs.map((faq) => (
          <details
            key={faq.question}
            className="rounded-2xl border border-slate-200 bg-white px-5 py-4"
          >
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900">
              {faq.question}
            </summary>
            <p className="mt-2 text-sm text-slate-600">{faq.answer}</p>
          </details>
        ))}
      </div>
    </main>
  );
}
