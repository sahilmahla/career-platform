import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeResumeAgainstJob } from "@/modules/ats/analyzer";

const analyzeRequestSchema = z.object({
  resumeText: z.string().trim().min(30, "Paste at least 30 characters of your resume.").max(40_000),
  jobDescription: z
    .string()
    .trim()
    .min(30, "Paste at least 30 characters of the job description.")
    .max(40_000),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "validation_error",
          message: parsed.error.issues[0]?.message ?? "Invalid input.",
        },
      },
      { status: 400 },
    );
  }

  const result = analyzeResumeAgainstJob(parsed.data.resumeText, parsed.data.jobDescription);
  return NextResponse.json(result);
}
