import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";
import { analyzeResumeAgainstJob, runAtsAuditV2 } from "@/modules/ats/analyzer";
import {
  detectResumeFileKind,
  extractTextFromResumeBuffer,
  MAX_RESUME_BYTES,
} from "@/modules/resumes/parser";

const analyzeJsonSchema = z.object({
  resumeText: z.string().trim().min(30, "Paste at least 30 characters of your resume.").max(50_000),
  jobDescription: z.string().trim().max(50_000).optional().default(""),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(`ats:${clientIpFromHeaders(request.headers)}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "rate_limited", message: "Too many scans. Please wait a minute." } },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    try {
      const formData = await request.formData();
      const file = formData.get("file");
      const rawResumeText = formData.get("resumeText");
      const jobDescriptionRaw = formData.get("jobDescription");
      const jobDescription = typeof jobDescriptionRaw === "string" ? jobDescriptionRaw.trim() : "";

      let extractedText = "";
      let sourceFilename: string | null = null;
      let sourceKind: "pdf" | "docx" | "txt" = "txt";

      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_RESUME_BYTES) {
          return NextResponse.json(
            { error: { code: "file_too_large", message: "Resume file must be 5 MB or smaller." } },
            { status: 413 },
          );
        }
        const buffer = Buffer.from(await file.arrayBuffer());
        const kind = detectResumeFileKind(file.name, buffer);
        if (!kind) {
          return NextResponse.json(
            {
              error: {
                code: "unsupported_file",
                message: "Unsupported or invalid file. Upload a valid .pdf, .docx, or .txt resume.",
              },
            },
            { status: 400 },
          );
        }
        extractedText = await extractTextFromResumeBuffer(buffer, kind);
        if (extractedText.length < 30) {
          return NextResponse.json(
            {
              error: {
                code: "empty_extraction",
                message: "Could not read text from this file. Scanned image PDFs need OCR — switch to Paste text.",
              },
            },
            { status: 422 },
          );
        }
        sourceFilename = file.name;
        sourceKind = kind;
      } else if (typeof rawResumeText === "string" && rawResumeText.trim().length >= 30) {
        extractedText = rawResumeText.trim();
      } else {
        return NextResponse.json(
          { error: { code: "validation_error", message: "Upload a PDF/DOCX/TXT resume or paste resume text." } },
          { status: 400 },
        );
      }

      const v1 = analyzeResumeAgainstJob(extractedText, jobDescription);
      const audit = runAtsAuditV2(extractedText, jobDescription);
      return NextResponse.json({
        ...v1,
        audit,
        sourceFilename,
        sourceKind,
        extractedTextPreview: extractedText.slice(0, 600),
        extractedText,
      });
    } catch (error) {
      console.error("[ats_upload_error]", error instanceof Error ? error.message : "unknown");
      return NextResponse.json(
        { error: { code: "parse_failed", message: "Could not extract text from the uploaded file." } },
        { status: 422 },
      );
    }
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const parsed = analyzeJsonSchema.safeParse(body);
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

  const v1 = analyzeResumeAgainstJob(parsed.data.resumeText, parsed.data.jobDescription);
  const audit = runAtsAuditV2(parsed.data.resumeText, parsed.data.jobDescription);
  return NextResponse.json({
    ...v1,
    audit,
    sourceFilename: null,
    sourceKind: "txt",
    extractedTextPreview: parsed.data.resumeText.slice(0, 600),
    extractedText: parsed.data.resumeText,
  });
}
