import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { evaluateInterviewAnswer, generateInterviewQuestions } from "@/modules/interview/generator";

const requestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate"),
    roleTitle: z.string().trim().max(120).default("Target Role"),
    jobDescription: z.string().trim().min(30, "Paste at least 30 characters of the job description.").max(40_000),
    resumeText: z.string().max(40_000).optional(),
  }),
  z.object({
    action: z.literal("evaluate"),
    answer: z.string().trim().min(15, "Write at least 15 characters to get feedback.").max(10_000),
    targetKeyword: z.string().max(80).optional(),
  }),
]);

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
  }

  if (parsed.data.action === "generate") {
    const questions = generateInterviewQuestions(
      parsed.data.roleTitle,
      parsed.data.jobDescription,
      parsed.data.resumeText ?? "",
    );
    return NextResponse.json({ questions });
  }

  const feedback = evaluateInterviewAnswer(parsed.data.answer, parsed.data.targetKeyword);
  return NextResponse.json({ feedback });
}
