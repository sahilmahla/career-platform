import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured, query } from "@/lib/db";

const reportSchema = z.object({
  reason: z.enum(["expired", "ghost_job", "spam_scam", "wrong_link", "other"]),
  details: z.string().trim().max(500).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "validation_error", message: "Choose a valid report reason." } },
      { status: 400 },
    );
  }

  if (isDatabaseConfigured()) {
    const jobRes = await query<{ id: string }>(
      `select id from jobs where id::text = $1 or slug = $1 limit 1`,
      [id],
    );
    const jobId = jobRes.rows[0]?.id ?? null;
    await query(
      `insert into abuse_reports (job_id, reason, details) values ($1, $2, $3)`,
      [jobId, parsed.data.reason, parsed.data.details ?? `Reported listing ref: ${id}`],
    );
    return NextResponse.json({ persisted: true, message: "Report recorded for review." });
  }

  return NextResponse.json({
    persisted: false,
    message: "Report noted locally (connect DATABASE_URL to store moderation reports).",
  });
}
