import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, query } from "@/lib/db";
import { apiError } from "@/lib/http";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";
import {
  detectResumeFileKind,
  extractTextFromResumeBuffer,
  MAX_RESUME_BYTES,
} from "@/modules/resumes/parser";
import { rankCandidates, type CandidateInput } from "@/modules/shortlist/engine";

const MAX_BATCH_FILES = 30;

const jsonBatchSchema = z.object({
  roleTitle: z.string().trim().min(2).max(160),
  jobDescription: z.string().trim().min(30).max(40_000),
  mustHaveSkills: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  candidates: z
    .array(
      z.object({
        id: z.string().optional(),
        fullName: z.string().trim().min(1).max(120).optional(),
        resumeText: z.string().trim().min(20).max(40_000),
      }),
    )
    .min(1)
    .max(MAX_BATCH_FILES),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(`shortlist:${clientIpFromHeaders(request.headers)}`, 15, 60_000);
  if (!rl.allowed) {
    return apiError("rate_limited", "Too many shortlist requests. Please wait a minute.", 429);
  }
  const contentType = request.headers.get("content-type") ?? "";

  try {
    let roleTitle = "Target Role";
    let jobDescription = "";
    let mustHaveSkills: string[] = [];
    const candidateInputs: CandidateInput[] = [];
    const parseErrors: Array<{ filename: string; reason: string }> = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rt = formData.get("roleTitle");
      const jd = formData.get("jobDescription");
      const mh = formData.get("mustHaveSkills");

      if (typeof rt === "string" && rt.trim()) roleTitle = rt.trim().slice(0, 160);
      if (typeof jd !== "string" || jd.trim().length < 30) {
        return apiError("validation_error", "Paste at least 30 characters of the job description.", 400);
      }
      jobDescription = jd.trim();

      if (typeof mh === "string" && mh.trim()) {
        mustHaveSkills = mh
          .split(/[,;\n]+/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 20);
      }

      const files = formData.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
      if (files.length === 0) {
        return apiError("missing_files", "Upload at least 1 PDF, DOCX, or TXT resume.", 400);
      }
      if (files.length > MAX_BATCH_FILES) {
        return apiError("too_many_files", `Maximum ${MAX_BATCH_FILES} resumes per batch.`, 400);
      }

      await Promise.all(
        files.map(async (file) => {
          if (file.size > MAX_RESUME_BYTES) {
            parseErrors.push({ filename: file.name, reason: "Exceeds 5 MB limit" });
            return;
          }
          const buffer = Buffer.from(await file.arrayBuffer());
          const kind = detectResumeFileKind(file.name, buffer);
          if (!kind) {
            parseErrors.push({ filename: file.name, reason: "Unsupported or invalid PDF/DOCX/TXT file" });
            return;
          }
          try {
            const text = await extractTextFromResumeBuffer(buffer, kind);
            if (text.length < 25) {
              parseErrors.push({ filename: file.name, reason: "No readable text found (scanned image PDF?)" });
              return;
            }
            candidateInputs.push({
              id: randomUUID(),
              filename: file.name,
              resumeText: text,
            });
          } catch {
            parseErrors.push({ filename: file.name, reason: "Failed to extract text" });
          }
        }),
      );

      if (candidateInputs.length === 0) {
        return apiError(
          "no_valid_resumes",
          "None of the uploaded files could be parsed cleanly.",
          422,
        );
      }
    } else {
      const body = await request.json().catch(() => null);
      const parsed = jsonBatchSchema.safeParse(body);
      if (!parsed.success) {
        return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid batch request.", 400);
      }
      roleTitle = parsed.data.roleTitle;
      jobDescription = parsed.data.jobDescription;
      mustHaveSkills = parsed.data.mustHaveSkills;
      for (const c of parsed.data.candidates) {
        candidateInputs.push({
          id: c.id || randomUUID(),
          fullName: c.fullName,
          filename: null,
          resumeText: c.resumeText,
        });
      }
    }

    const ranked = rankCandidates(candidateInputs, jobDescription, mustHaveSkills);

    // Persist batch when Postgres is connected and user is signed in.
    let batchId: string | null = null;
    if (isDatabaseConfigured()) {
      const user = await getCurrentUser().catch(() => null);
      if (user) {
        batchId = randomUUID();
        await query(
          `insert into shortlist_batches (id, owner_user_id, role_title, job_description, must_have_skills, total_files, processed_files, status)
           values ($1, $2, $3, $4, $5, $6, $6, 'completed')`,
          [batchId, user.id, roleTitle, jobDescription, mustHaveSkills, ranked.length],
        );

        for (const c of ranked) {
          await query(
            `insert into job_applicants (
               id, batch_id, full_name, email, phone, resume_filename, resume_raw_text,
               match_score, verdict, breakdown_json, matched_skills, missing_must_haves,
               missing_skills, evidence_snippets, stage, source
             ) values (
               $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'hr_bulk_upload'
             )`,
            [
              c.id,
              batchId,
              c.fullName,
              c.email,
              c.phone,
              c.filename,
              c.resumePreview,
              c.matchScore,
              c.verdict,
              JSON.stringify(c.breakdown),
              c.matchedSkills,
              c.missingMustHaves,
              c.missingSkills,
              c.evidenceSnippets,
              c.stage,
            ],
          );
        }
      }
    }

    return NextResponse.json({
      batchId,
      roleTitle,
      mustHaveSkills,
      totalParsed: ranked.length,
      parseErrors,
      summary: {
        strongShortlist: ranked.filter((c) => c.verdict === "strong_shortlist").length,
        review: ranked.filter((c) => c.verdict === "review").length,
        hold: ranked.filter((c) => c.verdict === "hold").length,
      },
      candidates: ranked,
    });
  } catch (error) {
    console.error("[employer_shortlist_error]", error instanceof Error ? error.message : "unknown");
    return apiError("shortlist_failed", "Could not run shortlist ranking right now.", 500);
  }
}
