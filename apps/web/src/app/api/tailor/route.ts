import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { isExternalModelEnabled } from "@/modules/ai-gateway";
import { buildEvidenceLockedTailor } from "@/modules/resumes/diff";

const tailorSchema = z.object({
  resumeText: z.string().trim().min(30, "Paste at least 30 characters of your resume.").max(50_000),
  jobDescription: z
    .string()
    .trim()
    .min(30, "Paste at least 30 characters of the job description.")
    .max(50_000),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("invalid_json", "Request body must be valid JSON.", 400);
  }

  const parsed = tailorSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
  }

  const result = buildEvidenceLockedTailor(parsed.data.resumeText, parsed.data.jobDescription);
  return NextResponse.json({
    ...result,
    externalModelEnabled: isExternalModelEnabled(),
  });
}
