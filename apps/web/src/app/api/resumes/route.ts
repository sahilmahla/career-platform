import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";
import { parseStructuredResume } from "@/modules/resumes/parser";

const createResumeSchema = z.object({
  label: z.string().trim().min(1).max(80).default("Base Resume"),
  rawText: z.string().trim().min(30).max(50_000),
  originalFilename: z.string().max(160).optional(),
  isPrimary: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return apiError("unauthorized", "Sign in required.", 401);

    const result = await query<{
      id: string;
      label: string;
      original_filename: string | null;
      structured_json: unknown;
      is_primary: boolean;
      updated_at: Date;
    }>(
      `select id, label, original_filename, structured_json, is_primary, updated_at
       from resumes
       where user_id = $1
       order by is_primary desc, updated_at desc`,
      [user.id],
    );

    return NextResponse.json({
      resumes: result.rows.map((r) => ({
        id: r.id,
        label: r.label,
        originalFilename: r.original_filename,
        structured: r.structured_json,
        isPrimary: r.is_primary,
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
    const parsed = createResumeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
    }

    const structured = parseStructuredResume(parsed.data.rawText);
    const id = randomUUID();

    if (parsed.data.isPrimary) {
      await query(`update resumes set is_primary = false where user_id = $1`, [user.id]);
    }

    await query(
      `insert into resumes (id, user_id, label, original_filename, raw_text, structured_json, is_primary)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        id,
        user.id,
        parsed.data.label,
        parsed.data.originalFilename ?? null,
        parsed.data.rawText,
        JSON.stringify(structured),
        parsed.data.isPrimary ?? false,
      ],
    );

    return NextResponse.json({ id, label: parsed.data.label, structured }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
