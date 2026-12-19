import { ArrowLeft, ArrowUpRight, Building2, CheckCircle2, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { isDatabaseConfigured, query } from "@/lib/db";

interface CompanyProfile {
  name: string;
  slug: string;
  websiteUrl: string | null;
  countryCode: string | null;
  verificationStatus: string;
  jobs: Array<{
    id: string;
    slug: string | null;
    title: string;
    location: string | null;
    workMode: string;
    salaryCurrency: string | null;
    salaryMin: number | null;
    salaryMax: number | null;
  }>;
}

function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

async function loadCompany(slug: string): Promise<{ dbReady: boolean; company: CompanyProfile | null }> {
  if (!isDatabaseConfigured()) {
    return { dbReady: false, company: null };
  }

  const orgRes = await query<{
    id: string;
    name: string;
    slug: string;
    website: string | null;
    location: string | null;
    verification_status: string;
  }>(
    `select id, name, slug, website, location, verification_status
     from companies
     where slug = $1
     limit 1`,
    [slug],
  );
  const org = orgRes.rows[0];
  if (!org) {
    return { dbReady: true, company: null };
  }

  const jobsRes = await query<{
    id: string;
    slug: string | null;
    title: string;
    location: string | null;
    work_mode: string;
    salary_currency: string | null;
    salary_min: number | null;
    salary_max: number | null;
  }>(
    `select id, slug, title, location, work_mode, salary_currency, salary_min, salary_max
     from jobs
     where company_id = $1 and is_active = true and apply_mode = 'direct'
     order by posted_at desc nulls last, created_at desc
     limit 50`,
    [org.id],
  );

  return {
    dbReady: true,
    company: {
      name: org.name,
      slug: org.slug,
      websiteUrl: org.website,
      countryCode: org.location,
      verificationStatus: org.verification_status,
      jobs: jobsRes.rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        location: r.location,
        workMode: r.work_mode,
        salaryCurrency: r.salary_currency,
        salaryMin: r.salary_min,
        salaryMax: r.salary_max,
      })),
    },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `${slugToTitle(slug)} — Verified Company Profile & Open Roles`,
    description: `Public hiring profile and active direct-apply positions for ${slugToTitle(slug)}.`,
    alternates: { canonical: `/companies/${slug}` },
  };
}

export default async function CompanyProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { dbReady, company } = await loadCompany(slug);

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-5 py-10">
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5c57] hover:text-[#163a2e]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to job board
      </Link>

      {!dbReady ? (
        <div className="panel space-y-4 p-8">
          <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-amber-900">
            <ShieldAlert className="h-4 w-4" />
            Database offline — live directory pending
          </div>
          <h1 className="font-serif text-4xl text-[#111110]">{slugToTitle(slug)}</h1>
          <p className="max-w-2xl text-[14px] leading-relaxed text-[#5c5c57]">
            Verified company profiles and direct-apply job boards load from PostgreSQL once{" "}
            <code className="font-mono text-xs text-[#111110]">DATABASE_URL</code> is configured
            and migrations are applied. No placeholder listings are shown here.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/employer/post-job"
              className="rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e]"
            >
              Post a direct-apply role
            </Link>
            <Link
              href="/jobs"
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-4 py-2 text-[13px] font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              Browse active listings
            </Link>
          </div>
        </div>
      ) : !company ? (
        <div className="panel space-y-4 p-8">
          <div className="flex items-center gap-2 text-[#5c5c57]">
            <Building2 className="h-5 w-5" />
            <span className="font-mono text-[11px] uppercase tracking-wider">Company profile</span>
          </div>
          <h1 className="font-serif text-4xl text-[#111110]">Profile not registered</h1>
          <p className="max-w-xl text-[14px] text-[#5c5c57]">
            No verified employer organization is registered under{" "}
            <code className="font-mono text-xs text-[#111110]">{slug}</code> yet.
          </p>
          <Link
            href="/employer/post-job"
            className="inline-block rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e]"
          >
            Claim &amp; post a direct job
          </Link>
        </div>
      ) : (
        <>
          <header className="panel p-8">
            <div className="flex flex-wrap items-center gap-2">
              {company.verificationStatus === "domain_verified" || company.verificationStatus === "email_verified" ? (
                <span className="inline-flex items-center gap-1 rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#163a2e]">
                  <CheckCircle2 className="h-3 w-3" />
                  {company.verificationStatus === "domain_verified" ? "Domain Verified" : "Email Verified"}
                </span>
              ) : (
                <span className="rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[11px] text-amber-900">
                  Verification: {company.verificationStatus}
                </span>
              )}
              {company.countryCode && (
                <span className="rounded border border-[#e2e1dc] bg-[#f2f2ee] px-2 py-0.5 font-mono text-[11px] text-[#5c5c57]">
                  {company.countryCode}
                </span>
              )}
            </div>
            <h1 className="mt-4 font-serif text-4xl text-[#111110] sm:text-5xl">{company.name}</h1>
            {company.websiteUrl && (
              <a
                href={company.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-[#163a2e] hover:underline"
              >
                {company.websiteUrl}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
          </header>

          <section className="space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-2xl text-[#111110]">Open direct-apply roles</h2>
              <span className="font-mono text-xs text-[#5c5c57] tabular-nums">
                {company.jobs.length} active
              </span>
            </div>
            <div className="panel divide-y divide-[#e2e1dc] overflow-hidden">
              {company.jobs.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-[#5c5c57]">
                  No active direct-apply roles posted right now.
                </div>
              ) : (
                company.jobs.map((job) => (
                  <Link
                    key={job.id}
                    href={`/jobs/${job.slug ?? job.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 p-5 hover:bg-[#fafaf8]"
                  >
                    <div>
                      <p className="text-[15px] font-semibold text-[#111110]">{job.title}</p>
                      <p className="mt-0.5 text-xs text-[#5c5c57]">
                        {job.location || "Location unspecified"} ·{" "}
                        <span className="capitalize">{job.workMode}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {(job.salaryMin || job.salaryMax) && (
                        <span className="font-mono text-xs font-medium text-[#163a2e] tabular-nums">
                          {job.salaryCurrency ?? "USD"} {job.salaryMin?.toLocaleString() ?? "?"} –{" "}
                          {job.salaryMax?.toLocaleString() ?? "?"}
                        </span>
                      )}
                      <ArrowUpRight className="h-4 w-4 text-[#5c5c57]" />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
