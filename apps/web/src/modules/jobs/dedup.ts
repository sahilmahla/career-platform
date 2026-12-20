import { createHash } from "node:crypto";
import { extractJobKeywords } from "@/modules/ats/analyzer";
import type { NormalizedJob } from "./sources/types";

export function stripHtml(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/?(p|div|li|br|h[1-6]|tr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}

export function sanitizeExternalUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeTextPart(value: string | null | undefined): string {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function computeDedupHash(job: Pick<NormalizedJob, "companyName" | "title" | "location">): string {
  const key = [
    normalizeTextPart(job.companyName),
    normalizeTextPart(job.title),
    normalizeTextPart(job.location || "unspecified"),
  ].join("|");
  return createHash("sha256").update(key).digest("hex");
}

export function computeDescriptionHash(descriptionText: string): string {
  return createHash("sha256").update(normalizeTextPart(descriptionText)).digest("hex");
}

export function inferWorkMode(location: string | null, remoteFlag?: boolean): NormalizedJob["workMode"] {
  if (remoteFlag) return "remote";
  const text = (location ?? "").toLowerCase();
  if (text.includes("remote") || text.includes("anywhere") || text.includes("worldwide")) {
    return "remote";
  }
  if (text.includes("hybrid")) return "hybrid";
  if (text.length > 0) return "onsite";
  return "unknown";
}

export function deduplicateJobs(jobs: NormalizedJob[]): Array<
  NormalizedJob & {
    dedupHash: string;
    descriptionHash: string;
    extractedSkills: string[];
  }
> {
  const seen = new Set<string>();
  const output: Array<
    NormalizedJob & {
      dedupHash: string;
      descriptionHash: string;
      extractedSkills: string[];
    }
  > = [];

  for (const job of jobs) {
    const safeUrl = sanitizeExternalUrl(job.sourceUrl);
    if (!safeUrl) continue;

    const dedupHash = computeDedupHash(job);
    if (seen.has(dedupHash)) continue;
    seen.add(dedupHash);

    const cleanDesc = stripHtml(job.descriptionText);
    const skillText = cleanDesc.length > 180 ? cleanDesc : `${job.title} ${cleanDesc}`;
    output.push({
      ...job,
      sourceUrl: safeUrl,
      descriptionText: cleanDesc,
      dedupHash,
      descriptionHash: computeDescriptionHash(cleanDesc || job.title),
      extractedSkills: extractJobKeywords(skillText, 16),
    });
  }

  return output;
}
