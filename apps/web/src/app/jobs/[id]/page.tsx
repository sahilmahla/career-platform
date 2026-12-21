import { ArrowLeft, ArrowUpRight, Building2, CheckCircle2, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DirectApplyForm } from "@/components/DirectApplyForm";
import { ReportJobButton } from "@/components/ReportJobButton";
import { brand } from "@/config/brand";
import { isDatabaseConfigured, query } from "@/lib/db";
import { loadJobsSnapshot } from "@/modules/jobs/snapshot";
import { fetchAtsJobDetail } from "@/modules/jobs/sources/ats-boards";
import { fetchFromEnabledSources } from "@/modules/jobs/sync";

interface JobDetail {
  id: string;
  slug: string | null;
  source: string;
  sourceUrl: string;
  sourceAttribution: string | null;
  applyMode: "direct" | "external";
  companyName: string;
  title: string;
  location: string | null;
  workMode: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  mustHaveSkills: string[];
  extractedSkills: string[];
  descriptionText: string;
  postedAt: string | null;
}

async function findJob(idOrSlug: string): Promise<JobDetail | null> {
  if (isDatabaseConfigured()) {
    const result = await query<{
      id: string;
      slug: string | null;
      source: string;
      source_url: string;
      source_attribution: string | null;
      apply_mode: "direct" | "external";
      company_name: string;
      title: string;
      location: string | null;
      work_mode: string;
      salary_min: number | null;
      salary_max: number | null;
      salary_currency: string | null;
      must_have_skills: string[];
      extracted_skills: string[];
      description_text: string;
      posted_at: Date | null;
    }>(
      `select id, slug, source, source_url, source_attribution, apply_mode,
              company_name, title, location, work_mode, salary_min, salary_max,
              salary_currency, must_have_skills, extracted_skills, description_text, posted_at
       from jobs
       where (id::text = $1 or slug = $1) and is_active = true
       limit 1`,
      [idOrSlug],
    );
    const r = result.rows[0];
    if (r) {
      return {
        id: r.id,
        slug: r.slug,
        source: r.source,
        sourceUrl: r.source_url,
        sourceAttribution: r.source_attribution,
        applyMode: r.apply_mode,
        companyName: r.company_name,
        title: r.title,
        location: r.location,
        workMode: r.work_mode,
        salaryMin: r.salary_min,
        salaryMax: r.salary_max,
        salaryCurrency: r.salary_currency,
        mustHaveSkills: r.must_have_skills ?? [],
        extractedSkills: r.extracted_skills ?? [],
        descriptionText: r.description_text,
        postedAt: r.posted_at ? r.posted_at.toISOString() : null,
      };
    }
  }

  // Check prebuilt snapshot first for instant <30ms detail pages.
  const snapshot = loadJobsSnapshot();
  const snapMatch = snapshot?.byId.get(idOrSlug);
  if (snapMatch) {
    let descriptionText = snapMatch.descriptionText || snapMatch.descriptionSnippet;
    if (snapMatch.detailRef) {
      try {
        const hydrated = await fetchAtsJobDetail(snapMatch.detailRef);
        if (hydrated && hydrated.length > 60) descriptionText = hydrated;
      } catch {
        // fallback to snippet
      }
    }
    return {
      id: snapMatch.id,
      slug: null,
      source: snapMatch.source,
      sourceUrl: snapMatch.sourceUrl,
      sourceAttribution: snapMatch.sourceAttribution,
      applyMode: "external",
      companyName: snapMatch.companyName,
      title: snapMatch.title,
      location: snapMatch.location,
      workMode: snapMatch.workMode,
      salaryMin: snapMatch.salaryMin,
      salaryMax: snapMatch.salaryMax,
      salaryCurrency: snapMatch.salaryCurrency,
      mustHaveSkills: [],
      extractedSkills: snapMatch.extractedSkills,
      descriptionText,
      postedAt: snapMatch.postedAt,
    };
  }

  const cache = globalThis.__cpLiveJobsCache;
  let live = cache?.jobs;
  if (!live) {
    const fetched = await fetchFromEnabledSources(10_000);
    live = fetched.jobs;
    globalThis.__cpLiveJobsCache = {
      jobs: live,
      sources: fetched.sources,
      expiresAt: Date.now() + 10 * 60 * 1000,
    };
  }
  const match = live.find((j) => j.dedupHash.slice(0, 16) === idOrSlug || j.sourceJobId === idOrSlug);
  if (!match) return null;

  let descriptionText = match.descriptionText;
  if (match.detailRef) {
    try {
      const hydrated = await fetchAtsJobDetail(match.detailRef);
      if (hydrated && hydrated.length > 60) descriptionText = hydrated;
    } catch {
      // fall back to summary description
    }
  }

  return {
    id: match.dedupHash.slice(0, 16),
    slug: null,
    source: match.source,
    sourceUrl: match.sourceUrl,
    sourceAttribution: match.sourceAttribution,
    applyMode: "external",
    companyName: match.companyName,
    title: match.title,
    location: match.location,
    workMode: match.workMode,
    salaryMin: match.salaryMin,
    salaryMax: match.salaryMax,
    salaryCurrency: match.salaryCurrency,
    mustHaveSkills: [],
    extractedSkills: match.extractedSkills,
    descriptionText,
    postedAt: match.postedAt ? match.postedAt.toISOString() : null,
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = await findJob(id);
  if (!job) notFound();

  const companySlug = job.companyName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  // Emit JobPosting structured data strictly for live direct-employer roles.
  const jobPostingJsonLd =
    job.applyMode === "direct"
      ? {
          "@context": "https://schema.org/",
          "@type": "JobPosting",
          title: job.title,
          description: job.descriptionText.slice(0, 4000),
          datePosted: job.postedAt ?? new Date().toISOString(),
          hiringOrganization: {
            "@type": "Organization",
            name: job.companyName,
            sameAs: `${brand.appUrl.replace(/\/+$/, "")}/companies/${companySlug}`,
          },
          ...(job.workMode === "remote"
            ? { jobLocationType: "TELECOMMUTE" }
            : {
                jobLocation: {
                  "@type": "Place",
                  address: { "@type": "PostalAddress", addressLocality: job.location ?? "Unspecified" },
                },
              }),
          ...(job.salaryMin && job.salaryMax
            ? {
                baseSalary: {
                  "@type": "MonetaryAmount",
                  currency: job.salaryCurrency ?? "USD",
                  value: { "@type": "QuantitativeValue", minValue: job.salaryMin, maxValue: job.salaryMax, unitText: "YEAR" },
                },
              }
            : {}),
          directApply: true,
        }
      : null;

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      {jobPostingJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jobPostingJsonLd).replaceAll("<", "\\u003c"),
          }}
        />
      )}
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5c57] hover:text-[#163a2e]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to job board
      </Link>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <article className="panel p-7 sm:p-9 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            {job.applyMode === "direct" ? (
              <span className="inline-flex items-center gap-1 rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#163a2e]">
                <CheckCircle2 className="h-3 w-3" />
                Direct On-Platform Apply
              </span>
            ) : (
              <span className="rounded border border-[#e2e1dc] bg-[#f2f2ee] px-2.5 py-0.5 font-mono text-[11px] text-[#5c5c57]">
                External Partner · {job.sourceAttribution ?? job.source}
              </span>
            )}
          </div>

          <h1 className="mt-4 font-serif text-4xl leading-tight text-[#111110]">{job.title}</h1>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#5c5c57]">
            <Link
              href={`/companies/${companySlug}`}
              className="inline-flex items-center gap-1.5 font-medium text-[#111110] hover:text-[#163a2e]"
            >
              <Building2 className="h-4 w-4 text-[#163a2e]" />
              {job.companyName}
            </Link>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#8c8c85]" />
              {job.location || "Location unspecified"} · <span className="capitalize">{job.workMode}</span>
            </span>
          </div>

          {(job.salaryMin || job.salaryMax) && (
            <p className="mt-4 inline-block rounded border border-[#163a2e]/20 bg-[#eef3f0] px-3 py-1 font-mono text-xs font-semibold text-[#163a2e] tabular-nums">
              {job.salaryCurrency ?? "USD"} {job.salaryMin?.toLocaleString() ?? "?"} –{" "}
              {job.salaryMax?.toLocaleString() ?? "?"}
            </p>
          )}

          {job.mustHaveSkills.length > 0 && (
            <div className="mt-6">
              <h2 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                Must-have requirements
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
                {job.mustHaveSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-0.5 text-[#163a2e]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {job.extractedSkills.length > 0 && (
            <div className="mt-6">
              <h2 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
                Key skills detected
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5 font-mono text-[11px]">
                {job.extractedSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-0.5 text-[#5c5c57]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 border-t border-[#e2e1dc] pt-6">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              Full role description
            </h2>
            <div className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-[#2a2a28]">
              {job.descriptionText}
            </div>
          </div>
        </article>

        <aside className="space-y-4 lg:col-span-4">
          <div className="panel sticky top-20 p-6">
            {job.applyMode === "direct" ? (
              <DirectApplyForm jobId={job.id} jobTitle={job.title} />
            ) : ["greenhouse", "lever", "ashby", "smartrecruiters"].includes(job.source) ? (
              <div className="space-y-4">
                <h2 className="font-serif text-xl text-[#111110]">Direct employer posting</h2>
                <p className="text-xs leading-relaxed text-[#5c5c57]">
                  Pulled straight from <strong className="text-[#111110]">{job.companyName}</strong>&apos;s
                  public careers system — zero recruiter middlemen or redirect boards.
                </p>
                <a
                  href={job.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold"
                >
                  Apply directly at {job.companyName}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <Link
                  href="/for-employers"
                  className="block rounded-xl border border-[#e2e1dc] bg-[#fafaf8] p-3 text-center text-xs font-medium text-[#5c5c57] hover:text-[#111110]"
                >
                  Hiring for your company? Post roles directly →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="font-serif text-xl text-[#111110]">Partner board role</h2>
                <p className="text-xs leading-relaxed text-[#5c5c57]">
                  Syndicated from <strong className="text-[#111110]">{job.sourceAttribution ?? job.source}</strong>{" "}
                  with required source attribution. Review details and run prep tools here first —
                  only leave if you decide to apply at the source.
                </p>
                <a
                  href={job.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e]"
                >
                  Continue to source posting
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <Link
                  href="/for-employers"
                  className="block rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-center text-xs font-medium text-[#5c5c57] hover:text-[#111110]"
                >
                  Hiring for your company? Post direct-apply roles →
                </Link>
              </div>
            )}

            <div className="mt-5 space-y-2 border-t border-[#e2e1dc] pt-5">
              <Link
                href="/tailor"
                className="block w-full rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-center text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                Tailor resume for this role
              </Link>
              <Link
                href="/interview"
                className="block w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-4 py-2 text-center text-xs font-medium text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#111110]"
              >
                Practice interview questions
              </Link>
              <ReportJobButton jobId={job.id} />
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
