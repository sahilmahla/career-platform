import { ArrowLeft, ArrowUpRight, Building2, CheckCircle2, MapPin } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DirectApplyForm } from "@/components/DirectApplyForm";
import { isDatabaseConfigured, query } from "@/lib/db";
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

  // Fallback to live cache when viewing an external feed listing without Postgres
  const cache = globalThis.__cpLiveJobsCache;
  let live = cache?.jobs;
  if (!live) {
    const fetched = await fetchFromEnabledSources(25);
    live = fetched.jobs;
    globalThis.__cpLiveJobsCache = { jobs: live, expiresAt: Date.now() + 5 * 60 * 1000 };
  }
  const match = live.find((j) => j.dedupHash.slice(0, 16) === idOrSlug || j.sourceJobId === idOrSlug);
  if (!match) return null;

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
    descriptionText: match.descriptionText,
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

  return (
    <main className="mx-auto max-w-7xl px-5 py-10">
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-teal-700"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to job board
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Full job detail column */}
        <article className="card-elevated rounded-3xl p-7 sm:p-9 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2">
            {job.applyMode === "direct" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 ring-1 ring-teal-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Direct On-Platform Apply
              </span>
            ) : (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                External Partner Listing · {job.sourceAttribution ?? job.source}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950">
            {job.title}
          </h1>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
              <Building2 className="h-4 w-4 text-teal-700" />
              {job.companyName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {job.location || "Location unspecified"} · <span className="capitalize">{job.workMode}</span>
            </span>
          </div>

          {(job.salaryMin || job.salaryMax) && (
            <p className="mt-4 inline-block rounded-xl bg-teal-50 px-3.5 py-2 font-mono text-sm font-bold text-teal-900">
              {job.salaryCurrency ?? "USD"} {job.salaryMin?.toLocaleString() ?? "?"} –{" "}
              {job.salaryMax?.toLocaleString() ?? "?"}
            </p>
          )}

          {job.mustHaveSkills.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Must-have requirements
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.mustHaveSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900 ring-1 ring-teal-200"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {job.extractedSkills.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Key skills detected
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {job.extractedSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 border-t border-slate-200 pt-6">
            <h2 className="text-base font-bold text-slate-900">Full role description</h2>
            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {job.descriptionText}
            </div>
          </div>
        </article>

        {/* Action sidebar */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="card-elevated sticky top-20 rounded-3xl p-6">
            {job.applyMode === "direct" ? (
              <DirectApplyForm jobId={job.id} jobTitle={job.title} />
            ) : (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-slate-900">External partner role</h2>
                <p className="text-xs leading-relaxed text-slate-600">
                  This listing is syndicated from{" "}
                  <strong>{job.sourceAttribution ?? job.source}</strong> with required source
                  attribution. We display the full details and tools here first — you only leave if
                  you choose to apply at the source.
                </p>
                <a
                  href={job.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Continue to source posting
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <Link
                  href="/for-employers"
                  className="block rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Hiring for your company? Post direct-apply roles →
                </Link>
              </div>
            )}

            <div className="mt-5 space-y-2 border-t border-slate-100 pt-5">
              <Link
                href="/tailor"
                className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Tailor resume for this role
              </Link>
              <Link
                href="/interview"
                className="block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Practice interview questions
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
