import { NextResponse } from "next/server";
import { apiError } from "@/lib/http";
import {
  detectResumeFileKind,
  extractTextFromResumeBuffer,
  MAX_RESUME_BYTES,
  parseStructuredResume,
} from "@/modules/resumes/parser";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return apiError("missing_file", "Attach a PDF, DOCX, or TXT resume file.", 400);
      }
      if (file.size > MAX_RESUME_BYTES) {
        return apiError("file_too_large", "Resume file must be 5 MB or smaller.", 413);
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const kind = detectResumeFileKind(file.name, buffer);
      if (!kind) {
        return apiError(
          "unsupported_file",
          "Unsupported or invalid file. Upload a genuine .pdf, .docx, or .txt resume.",
          400,
        );
      }

      const rawText = await extractTextFromResumeBuffer(buffer, kind);
      if (rawText.length < 30) {
        return apiError(
          "empty_extraction",
          "Could not extract readable text. Scanned image PDFs need OCR — try pasting plain text.",
          422,
        );
      }

      return NextResponse.json({
        filename: file.name,
        kind,
        structured: parseStructuredResume(rawText),
      });
    }

    const body = (await request.json().catch(() => null)) as { rawText?: unknown } | null;
    if (!body || typeof body.rawText !== "string" || body.rawText.trim().length < 30) {
      return apiError("validation_error", "Provide at least 30 characters of resume text.", 400);
    }

    return NextResponse.json({
      filename: null,
      kind: "txt",
      structured: parseStructuredResume(body.rawText),
    });
  } catch (err) {
    console.error("[resume_parse_error]", err instanceof Error ? err.message : "unknown");
    return apiError("parse_failed", "Could not parse the uploaded resume.", 422);
  }
}
