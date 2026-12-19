import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";

const patchSchema = z.object({
  stage: z.enum(["new", "shortlisted", "interview", "offer", "rejected"]).optional(),
  hrNotes: z.string().max(4000).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in required.", 401);

    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
    }

    // Ensure applicant belongs to a job or batch owned by the current user.
    const updated = await query(
      `update job_applicants a
       set stage = coalesce($1, a.stage),
           hr_notes = coalesce($2, a.hr_notes),
           updated_at = now()
       where a.id = $3
         and (
           exists (
             select 1 from jobs j join companies c on c.id = j.company_id
             where j.id = a.job_id and c.owner_user_id = $4
           )
           or exists (
             select 1 from shortlist_batches b
             where b.id = a.batch_id and b.owner_user_id = $4
           )
         )`,
      [parsed.data.stage ?? null, parsed.data.hrNotes ?? null, id, user.id],
    );

    if (!updated.rowCount) {
      return apiError("not_found", "Applicant not found.", 404);
    }
    return NextResponse.json({ updated: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
