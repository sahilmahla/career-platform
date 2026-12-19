import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";
import { APPLICATION_STATUSES } from "../route";

const patchSchema = z.object({
  status: z.enum(APPLICATION_STATUSES).optional(),
  notes: z.string().max(4000).optional(),
  nextFollowUpAt: z.string().datetime().nullable().optional(),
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

    const updated = await query(
      `update applications
       set status = coalesce($1, status),
           notes = coalesce($2, notes),
           applied_at = case when $1 = 'applied' and applied_at is null then now() else applied_at end,
           updated_at = now()
       where id = $3 and user_id = $4`,
      [parsed.data.status ?? null, parsed.data.notes ?? null, id, user.id],
    );

    if (!updated.rowCount) {
      return apiError("not_found", "Application not found.", 404);
    }
    return NextResponse.json({ updated: true });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in required.", 401);

    const { id } = await context.params;
    const deleted = await query(
      `delete from applications where id = $1 and user_id = $2`,
      [id, user.id],
    );

    if (!deleted.rowCount) {
      return apiError("not_found", "Application not found.", 404);
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
