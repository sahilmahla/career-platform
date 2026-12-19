import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";
import { sanitizeExternalUrl } from "@/modules/jobs/dedup";

export const APPLICATION_STATUSES = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
  "archived",
] as const;

const createSchema = z.object({
  companyName: z.string().trim().min(1, "Company name is required.").max(120),
  roleTitle: z.string().trim().min(1, "Role title is required.").max(160),
  jobUrl: z.string().trim().max(500).optional(),
  status: z.enum(APPLICATION_STATUSES).default("saved"),
  notes: z.string().max(4000).optional(),
  nextFollowUpAt: z.string().datetime().optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in required.", 401);

    const result = await query<{
      id: string;
      company_name: string;
      role_title: string;
      job_url: string | null;
      status: string;
      applied_at: Date | null;
      next_follow_up_at: Date | null;
      notes: string | null;
      updated_at: Date;
    }>(
      `select id, company_name, role_title, job_url, status, applied_at, next_follow_up_at, notes, updated_at
       from applications
       where user_id = $1
       order by updated_at desc`,
      [user.id],
    );

    return NextResponse.json({
      applications: result.rows.map((r) => ({
        id: r.id,
        companyName: r.company_name,
        roleTitle: r.role_title,
        jobUrl: r.job_url,
        status: r.status,
        appliedAt: r.applied_at ? r.applied_at.toISOString() : null,
        nextFollowUpAt: r.next_follow_up_at ? r.next_follow_up_at.toISOString() : null,
        notes: r.notes ?? "",
        updatedAt: r.updated_at.toISOString(),
      })),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in required.", 401);

    const body = await request.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
    }

    const safeUrl = parsed.data.jobUrl ? sanitizeExternalUrl(parsed.data.jobUrl) : null;
    if (parsed.data.jobUrl && !safeUrl) {
      return apiError("invalid_url", "Job URL must start with http:// or https://.", 400);
    }

    const id = randomUUID();
    const appliedAt = parsed.data.status === "applied" ? new Date().toISOString() : null;

    await query(
      `insert into applications (
         id, user_id, company_name, role_title, job_url, status, applied_at, next_follow_up_at, notes
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        id,
        user.id,
        parsed.data.companyName,
        parsed.data.roleTitle,
        safeUrl,
        parsed.data.status,
        appliedAt,
        parsed.data.nextFollowUpAt ?? null,
        parsed.data.notes ?? null,
      ],
    );

    return NextResponse.json(
      {
        application: {
          id,
          companyName: parsed.data.companyName,
          roleTitle: parsed.data.roleTitle,
          jobUrl: safeUrl,
          status: parsed.data.status,
          appliedAt,
          nextFollowUpAt: parsed.data.nextFollowUpAt ?? null,
          notes: parsed.data.notes ?? "",
          updatedAt: new Date().toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
