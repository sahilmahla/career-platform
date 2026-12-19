import { analyzeResumeAgainstJob, extractJobKeywords, type AtsAnalysisResult } from "@/modules/ats/analyzer";
import { parseStructuredResume, type StructuredResume } from "./parser";

export interface BulletTailorDiff {
  sourceFactId: string;
  section: string;
  original: string;
  proposed: string;
  matchedTerms: string[];
  relevanceScore: number;
  needsMetric: boolean;
  reason: string;
}

export interface TailorResult {
  engineVersion: "evidence-lock-v1";
  analysis: AtsAnalysisResult;
  structured: StructuredResume;
  diffs: BulletTailorDiff[];
  honestGaps: string[];
  notes: string[];
}

const METRIC_REGEX = /\b\d+%|\$\d+|\b\d+(?:\.\d+)?\s*(x|ms|s|users|requests|engineers|clients|projects|hours|days|months|k|m)\b/i;
const WEAK_OPENERS = /^(worked on|helped with|responsible for|assisted with|did|handled)\s+/i;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function tightenWeakOpener(text: string): { updated: string; changed: boolean } {
  if (!WEAK_OPENERS.test(text)) return { updated: text, changed: false };
  const updated = text.replace(WEAK_OPENERS, (m) => {
    const lower = m.trim().toLowerCase();
    if (lower === "worked on") return "Built and maintained ";
    if (lower === "helped with" || lower === "assisted with") return "Contributed to ";
    if (lower === "responsible for") return "Owned ";
    if (lower === "handled") return "Managed ";
    return "Delivered ";
  });
  return { updated, changed: updated !== text };
}

/**
 * Deterministic, evidence-locked tailoring engine.
 * Guarantees:
 *  - Every output bullet references a real `sourceFactId` from the user's resume.
 *  - Never invents numbers, companies, credentials, or skills.
 *  - Inserts `[ADD METRIC: ...]` prompts when a bullet lacks verifiable impact.
 */
export function buildEvidenceLockedTailor(
  resumeInput: string | StructuredResume,
  jobDescription: string,
): TailorResult {
  const structured =
    typeof resumeInput === "string" ? parseStructuredResume(resumeInput) : resumeInput;
  const analysis = analyzeResumeAgainstJob(structured.rawText, jobDescription);
  const jdKeywords = extractJobKeywords(jobDescription, 24);

  const diffs: BulletTailorDiff[] = structured.bullets.map((fact) => {
    const matchedTerms = jdKeywords.filter((kw) =>
      new RegExp(`(?<![a-z0-9])${escapeRegex(kw)}(?![a-z0-9])`, "i").test(fact.text),
    );
    const hasMetric = METRIC_REGEX.test(fact.text);
    const { updated, changed } = tightenWeakOpener(fact.text);

    let proposed = updated;
    const reasons: string[] = [];

    if (changed) {
      reasons.push("Replaced passive opener with stronger action verb (same factual scope).");
    }
    if (matchedTerms.length > 0) {
      reasons.push(`Directly matches target keywords: ${matchedTerms.slice(0, 5).join(", ")}.`);
    }
    if (!hasMetric) {
      proposed = `${proposed.replace(/\.$/, "")}. [ADD METRIC: real outcome if verifiable, or delete this tag]`;
      reasons.push("No measurable outcome found — prompted for your real number without inventing one.");
    }
    if (reasons.length === 0) {
      reasons.push("Kept factually unchanged; verify relevance to this role.");
    }

    const relevanceScore = matchedTerms.length * 10 + (hasMetric ? 4 : 0);

    return {
      sourceFactId: fact.id,
      section: fact.section,
      original: fact.text,
      proposed,
      matchedTerms,
      relevanceScore,
      needsMetric: !hasMetric,
      reason: reasons.join(" "),
    };
  });

  // Sort highest-relevance bullets first so reviewers see strongest evidence at the top.
  diffs.sort((a, b) => b.relevanceScore - a.relevanceScore);

  const notes: string[] = [
    "Every proposed bullet maps to an existing fact ID from your resume — no metrics or skills were invented.",
  ];
  if (structured.bullets.length === 0) {
    notes.push("No bullet points were detected under Experience/Projects. Add bullet lines starting with '-' for per-bullet diffs.");
  }

  return {
    engineVersion: "evidence-lock-v1",
    analysis,
    structured,
    diffs,
    honestGaps: analysis.missingKeywords.slice(0, 12),
    notes,
  };
}
