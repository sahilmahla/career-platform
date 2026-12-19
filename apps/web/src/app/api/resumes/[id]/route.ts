import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in required.", 401);

    const { id } = await context.params;
    const deleted = await query(
      `delete from resumes where id = $1 and user_id = $2`,
      [id, user.id],
    );

    if (!deleted.rowCount) {
      return apiError("not_found", "Resume not found.", 404);
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
