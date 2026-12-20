import { extractJobKeywords, runAtsAuditV2 } from "@/modules/ats/analyzer";
import { parseStructuredResume } from "@/modules/resumes/parser";

export type ShortlistVerdict = "strong_shortlist" | "review" | "hold";
export type ApplicantStage = "new" | "shortlisted" | "interview" | "offer" | "rejected";

export interface CandidateInput {
  id: string;
  fullName?: string;
  filename?: string | null;
  resumeText: string;
}

export interface RankedCandidate {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  filename: string | null;
  matchScore: number;
  verdict: ShortlistVerdict;
  breakdown: {
    mustHaveScore: number;
    mustHaveMax: number;
    roleKeywordsScore: number;
    roleKeywordsMax: number;
    evidenceScore: number;
    evidenceMax: number;
    structureScore: number;
    structureMax: number;
  };
  yearsEstimate: number | null;
  matchedSkills: string[];
  missingMustHaves: string[];
  missingSkills: string[];
  claimedNotProven: string[];
  evidenceSnippets: string[];
  reason: string;
  stage: ApplicantStage;
  resumePreview: string;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasTerm(haystack: string, term: string): boolean {
  if (!term.trim()) return false;
  return new RegExp(`(?<![a-z0-9])${escapeRegex(term.trim())}(?![a-z0-9])`, "i").test(haystack);
}

function extractEmail(text: string): string | null {
  return text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/)?.[0] ?? null;
}

function extractPhone(text: string): string | null {
  return (
    text.match(/(?<!\w)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\d{2,4}[\s.-])\d{3,4}[\s.-]\d{3,4}(?!\w)/)?.[0] ??
    null
  );
}

function inferCandidateName(input: CandidateInput, contactLine: string): string {
  if (input.fullName?.trim()) return input.fullName.trim();
  const firstSegment = contactLine.split(/[|·•,\n]/)[0]?.trim() ?? "";
  if (
    firstSegment.length >= 2 &&
    firstSegment.length <= 45 &&
    !firstSegment.includes("@") &&
    !/\d{3,}/.test(firstSegment)
  ) {
    return firstSegment;
  }
  if (input.filename) {
    return input.filename
      .replace(/\.(pdf|docx|txt|md)$/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\b(resume|cv|final|updated)\b/gi, "")
      .trim() || input.filename;
  }
  return "Unnamed Candidate";
}

function estimateYearsExperience(text: string): number | null {
  const explicit = [...text.matchAll(/\b(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience\b/gi)]
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 45);
  if (explicit.length > 0) return Math.max(...explicit);

  const years = [...text.matchAll(/\b(20[0-2]\d)\b/g)].map((m) => Number(m[1]));
  if (years.length >= 2) {
    const span = Math.max(...years) - Math.min(...years);
    if (span >= 1 && span <= 35) return span;
  }
  return null;
}

export function scoreCandidateForRole(
  input: CandidateInput,
  jobDescription: string,
  mustHaveSkills: string[] = [],
): RankedCandidate {
  const cleanResume = input.resumeText.trim();
  const lower = cleanResume.toLowerCase();
  const structured = parseStructuredResume(cleanResume);

  const normalizedMustHaves = [
    ...new Set(mustHaveSkills.map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2)),
  ];
  const roleKeywords = extractJobKeywords(jobDescription, 20).filter(
    (kw) => !normalizedMustHaves.includes(kw.toLowerCase()),
  );

  // 1. Must-have skills (45 pts if specified, otherwise folded into role keywords)
  const mustHaveMax = normalizedMustHaves.length > 0 ? 45 : 0;
  const roleKeywordsMax = normalizedMustHaves.length > 0 ? 30 : 75;

  const matchedMustHaves = normalizedMustHaves.filter((s) => hasTerm(lower, s));
  const missingMustHaves = normalizedMustHaves.filter((s) => !hasTerm(lower, s));
  const mustHaveScore =
    mustHaveMax > 0 ? Math.round((matchedMustHaves.length / normalizedMustHaves.length) * mustHaveMax) : 0;

  // 2. Role description keywords
  const matchedRole = roleKeywords.filter((s) => hasTerm(lower, s));
  const missingRole = roleKeywords.filter((s) => !hasTerm(lower, s));
  const roleKeywordsScore =
    roleKeywords.length > 0 ? Math.round((matchedRole.length / roleKeywords.length) * roleKeywordsMax) : Math.round(roleKeywordsMax * 0.5);

  // 3. Experience & measurable outcomes (15 pts)
  const yearsEstimate = estimateYearsExperience(cleanResume);
  const hasMetrics = /\b\d+%|\$\d+|\b\d+\s*(users|requests|ms|x|hours|days|projects|engineers|clients|customers)\b/i.test(cleanResume);
  let evidenceScore = 0;
  if (yearsEstimate !== null && yearsEstimate >= 1) evidenceScore += 7;
  else if (structured.bullets.length >= 2) evidenceScore += 4;
  if (hasMetrics) evidenceScore += 8;

  // 4. Resume structure & parseability (10 pts)
  const email = extractEmail(cleanResume);
  const phone = extractPhone(cleanResume);
  let structureScore = 0;
  if (email) structureScore += 4;
  if (structured.bullets.length >= 2) structureScore += 4;
  if (cleanResume.split(/\s+/).length >= 120) structureScore += 2;

  const matchScore = Math.min(100, mustHaveScore + roleKeywordsScore + evidenceScore + structureScore);
  const matchedSkills = [...new Set([...matchedMustHaves, ...matchedRole])];

  // Collect up to 3 exact resume lines containing matched skills as verifiable HR evidence.
  const lines = cleanResume
    .split(/\n+/)
    .map((l) => l.replace(/^[•·\-*]\s*/, "").trim())
    .filter((l) => l.length >= 20 && l.length <= 240);

  const evidenceSnippets = lines
    .filter((line) => matchedSkills.some((skill) => hasTerm(line.toLowerCase(), skill)))
    .slice(0, 3);

  const verdict: ShortlistVerdict =
    matchScore >= 75 && missingMustHaves.length === 0
      ? "strong_shortlist"
      : matchScore >= 50
        ? "review"
        : "hold";

  // Objective anti-spam signal: skills listed in Skills section with zero mentions in Experience/Projects.
  const auditV2 = runAtsAuditV2(cleanResume, jobDescription);
  const claimedNotProven = auditV2.claimedNotProven.slice(0, 6);

  const reasonParts: string[] = [];
  if (normalizedMustHaves.length > 0) {
    reasonParts.push(
      missingMustHaves.length === 0
        ? `Meets all ${normalizedMustHaves.length} must-have skills`
        : `Missing ${missingMustHaves.length}/${normalizedMustHaves.length} must-have (${missingMustHaves.slice(0, 3).join(", ")})`,
    );
  }
  reasonParts.push(`Matched ${matchedRole.length}/${roleKeywords.length} role keywords`);
  if (hasMetrics) reasonParts.push("includes measurable outcomes");
  if (yearsEstimate !== null) reasonParts.push(`~${yearsEstimate}+ yrs signal`);

  return {
    id: input.id,
    fullName: inferCandidateName(input, structured.contactLine),
    email,
    phone,
    filename: input.filename ?? null,
    matchScore,
    verdict,
    breakdown: {
      mustHaveScore,
      mustHaveMax,
      roleKeywordsScore,
      roleKeywordsMax,
      evidenceScore,
      evidenceMax: 15,
      structureScore,
      structureMax: 10,
    },
    yearsEstimate,
    matchedSkills,
    missingMustHaves,
    missingSkills: missingRole.slice(0, 10),
    claimedNotProven,
    evidenceSnippets,
    reason: `${reasonParts.join(" · ")}.`,
    stage: verdict === "strong_shortlist" ? "shortlisted" : "new",
    resumePreview: cleanResume.slice(0, 800),
  };
}

export function rankCandidates(
  candidates: CandidateInput[],
  jobDescription: string,
  mustHaveSkills: string[] = [],
): RankedCandidate[] {
  return candidates
    .map((candidate) => scoreCandidateForRole(candidate, jobDescription, mustHaveSkills))
    .sort((a, b) => b.matchScore - a.matchScore || a.missingMustHaves.length - b.missingMustHaves.length);
}
