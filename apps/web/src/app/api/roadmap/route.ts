import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { buildLearningRoadmap } from "@/modules/roadmap/generator";

const schema = z.object({
  targetRole: z.string().trim().max(120).default("Software Engineer"),
  skills: z.array(z.string().trim().min(1).max(60)).max(15).default([]),
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
  }
  return NextResponse.json({
    items: buildLearningRoadmap(parsed.data.targetRole, parsed.data.skills),
  });
}
