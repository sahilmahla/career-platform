import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";
import { extractJobKeywords } from "@/modules/ats/analyzer";
import { computeDedupHash, computeDescriptionHash } from "@/modules/jobs/dedup";

const postJobSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required.").max(120),
  title: z.string().trim().min(3, "Role title is required.").max(160),
  department: z.string().trim().max(80).optional(),
  location: z.string().trim().min(2, "Location is required (e.g. Remote, Bangalore, London).").max(120),
  workMode: z.enum(["remote", "hybrid", "onsite"]).default("remote"),
  employmentType: z.enum(["full_time", "part_time", "contract", "internship"]).default("full_time"),
  salaryMin: z.coerce.number().int().positive().max(10_000_000).optional(),
  salaryMax: z.coerce.number().int().positive().max(10_000_000).optional(),
  salaryCurrency: z.enum(["USD", "INR", "GBP", "EUR", "CAD", "AUD"]).default("USD"),
  mustHaveSkills: z.string().max(500).optional(),
  descriptionText: z.string().trim().min(60, "Provide a full job description (60+ characters).").max(25_000),
  applyEmail: z.string().trim().email().optional(),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function GET() {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ mode: "unconfigured", jobs: [] });
    }
    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in required.", 401);

    const result = await query<{
      id: string;
      slug: string | null;
      company_name: string;
      title: string;
      location: string | null;
      work_mode: string;
      apply_mode: string;
      is_active: boolean;
      created_at: Date;
      applicant_count: string;
    }>(
      `select j.id, j.slug, j.company_name, j.title, j.location, j.work_mode, j.apply_mode,
              j.is_active, j.created_at, count(a.id)::text as applicant_count
       from jobs j
       join companies c on c.id = j.company_id
       left join job_applicants a on a.job_id = j.id
       where c.owner_user_id = $1
       group by j.id
       order by j.created_at desc`,
      [user.id],
    );

    return NextResponse.json({
      mode: "postgres",
      jobs: result.rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        companyName: r.company_name,
        title: r.title,
        location: r.location,
        workMode: r.work_mode,
        applyMode: r.apply_mode,
        isActive: r.is_active,
        applicantCount: Number(r.applicant_count),
        createdAt: r.created_at.toISOString(),
      })),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = postJobSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid job details.", 400);
    }

    const d = parsed.data;
    const mustHaveList = (d.mustHaveSkills ?? "")
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);
    const extractedSkills = [...new Set([...mustHaveList, ...extractJobKeywords(d.descriptionText, 14)])];
    const id = randomUUID();
    const slug = `${slugify(d.companyName)}-${slugify(d.title)}-${id.slice(0, 6)}`;

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        {
          persisted: false,
          message:
            "Draft validated. Connect DATABASE_URL and sign in to publish live direct-apply postings.",
          job: {
            id,
            slug,
            companyName: d.companyName,
            title: d.title,
            location: d.location,
            workMode: d.workMode,
            applyMode: "direct",
            mustHaveSkills: mustHaveList,
            extractedSkills,
          },
        },
        { status: 202 },
      );
    }

    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in under Account before publishing a live job.", 401);

    // Reuse or create company owned by current user
    const existingCo = await query<{ id: string }>(
      `select id from companies where owner_user_id = $1 and lower(name) = lower($2) limit 1`,
      [user.id, d.companyName],
    );
    let companyId = existingCo.rows[0]?.id;
    if (!companyId) {
      companyId = randomUUID();
      const coSlug = `${slugify(d.companyName)}-${companyId.slice(0, 6)}`;
      await query(
        `insert into companies (id, owner_user_id, name, slug, location) values ($1, $2, $3, $4, $5)`,
        [companyId, user.id, d.companyName, coSlug, d.location],
      );
      await query(
        `insert into company_members (company_id, user_id, role) values ($1, $2, 'owner') on conflict do nothing`,
        [companyId, user.id],
      );
    }

    const dedupHash = computeDedupHash({
      companyName: d.companyName,
      title: d.title,
      location: `${d.location}-${id.slice(0, 6)}`,
    });

    await query(
      `insert into jobs (
         id, company_id, slug, source, source_url, source_attribution, allow_public_index,
         apply_mode, department, must_have_skills, dedup_hash, company_name, title,
         location, work_mode, employment_type, salary_min, salary_max, salary_currency,
         description_text, description_hash, extracted_skills, posted_at, is_active
       ) values (
         $1,$2,$3,'direct',$4,'Direct Employer',true,
         'direct',$5,$6,$7,$8,$9,
         $10,$11,$12,$13,$14,$15,
         $16,$17,$18,now(),true
       )`,
      [
        id,
        companyId,
        slug,
        `/jobs/${slug}`,
        d.department ?? null,
        mustHaveList,
        dedupHash,
        d.companyName,
        d.title,
        d.location,
        d.workMode,
        d.employmentType,
        d.salaryMin ?? null,
        d.salaryMax ?? null,
        d.salaryCurrency,
        d.descriptionText,
        computeDescriptionHash(d.descriptionText),
        extractedSkills,
      ],
    );

    return NextResponse.json({ persisted: true, job: { id, slug, url: `/jobs/${slug}` } }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
