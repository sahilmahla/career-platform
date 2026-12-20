import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";
import { createStorageProvider } from "@/lib/storage";
import {
  detectResumeFileKind,
  extractTextFromResumeBuffer,
  MAX_RESUME_BYTES,
} from "@/modules/resumes/parser";
import { scoreCandidateForRole } from "@/modules/shortlist/engine";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const formData = await request.formData();

    const fullName = String(formData.get("fullName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const coverNote = String(formData.get("coverNote") ?? "").trim();
    const file = formData.get("file");

    if (fullName.length < 2) {
      return apiError("validation_error", "Enter your full name.", 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return apiError("validation_error", "Enter a valid email address.", 400);
    }
    if (!(file instanceof File) || file.size === 0) {
      return apiError("missing_file", "Attach your resume (PDF, DOCX, or TXT).", 400);
    }
    if (file.size > MAX_RESUME_BYTES) {
      return apiError("file_too_large", "Resume file must be 5 MB or smaller.", 413);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const kind = detectResumeFileKind(file.name, buffer);
    if (!kind) {
      return apiError("unsupported_file", "Upload a valid .pdf, .docx, or .txt resume.", 400);
    }

    const resumeText = await extractTextFromResumeBuffer(buffer, kind);
    if (resumeText.length < 25) {
      return apiError("empty_extraction", "Could not read text from the uploaded resume.", 422);
    }

    if (!isDatabaseConfigured()) {
      return apiError(
        "database_not_configured",
        "Direct application storage is awaiting database setup (DATABASE_URL).",
        503,
      );
    }

    const jobResult = await query<{
      id: string;
      company_id: string | null;
      title: string;
      description_text: string;
      must_have_skills: string[];
      apply_mode: string;
    }>(
      `select id, company_id, title, description_text, must_have_skills, apply_mode
       from jobs
       where (id::text = $1 or slug = $1) and is_active = true
       limit 1`,
      [id],
    );

    const job = jobResult.rows[0];
    if (!job || job.apply_mode !== "direct") {
      return apiError("not_direct_job", "This listing does not accept on-platform direct applications.", 400);
    }

    const candidateUser = await getCurrentUser().catch(() => null);
    const ranked = scoreCandidateForRole(
      { id: randomUUID(), fullName, filename: file.name, resumeText },
      job.description_text,
      job.must_have_skills ?? [],
    );

    const storage = createStorageProvider();
    const safeExt = kind;
    const storageKey = `applicants/${job.id}/${ranked.id}.${safeExt}`;
    await storage.putObject(storageKey, buffer);

    await query(
      `insert into job_applicants (
         id, company_id, job_id, candidate_user_id, full_name, email, phone, resume_filename,
         resume_storage_key, resume_raw_text, cover_note, match_score, verdict,
         breakdown_json, matched_skills, missing_must_haves, missing_skills,
         evidence_snippets, stage, source
       ) values (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'new','direct_apply'
       )`,
      [
        ranked.id,
        job.company_id,
        job.id,
        candidateUser?.id ?? null,
        fullName,
        email,
        phone || ranked.phone,
        file.name,
        storageKey,
        resumeText.slice(0, 20_000),
        coverNote || null,
        ranked.matchScore,
        ranked.verdict,
        JSON.stringify(ranked.breakdown),
        ranked.matchedSkills,
        ranked.missingMustHaves,
        ranked.missingSkills,
        ranked.evidenceSnippets,
      ],
    );

    return NextResponse.json(
      {
        applied: true,
        applicationId: ranked.id,
        matchScore: ranked.matchScore,
        verdict: ranked.verdict,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
