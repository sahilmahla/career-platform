import type { RankedCandidate } from "./engine";

export type IntegrityRisk = "clean" | "watch" | "high";

export interface CandidateIntegrityReport {
  score: number; // 0-100 (100 = cleanest)
  risk: IntegrityRisk;
  flags: string[];
  cloneOfId: string | null;
  cloneSimilarity: number; // 0-1
  buzzwordHits: number;
  hiddenCharCount: number;
}

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;

const AI_CLICHE_PHRASES = [
  "results-driven",
  "dynamic professional",
  "synerg",
  "thought leader",
  "paradigm shift",
  "cutting-edge",
  "game-changing",
  "passionate about leveraging",
  "proven track record of excellence",
  "seamlessly integrated",
  "spearheaded transformative",
  "visionary leader",
  "delve into",
  "testament to",
  "fast-paced environment",
  "go-getter",
  "detail-oriented self-starter",
  "wear many hats",
  "think outside the box",
  "best-in-class",
];

function tokenizeShingles(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  const shingles = new Set<string>();
  for (let i = 0; i <= words.length - 4; i++) {
    shingles.add(`${words[i]} ${words[i + 1]} ${words[i + 2]} ${words[i + 3]}`);
  }
  return shingles;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const s of small) if (large.has(s)) inter++;
  return inter / (a.size + b.size - inter);
}

/**
 * Deterministic zero-token anti-AI-spam & keyword-stuffing audit across a batch.
 */
export function auditBatchIntegrity(
  candidates: RankedCandidate[],
): Record<string, CandidateIntegrityReport> {
  const reports: Record<string, CandidateIntegrityReport> = {};
  const shinglesById = candidates.map((c) => ({
    id: c.id,
    name: c.fullName,
    shingles: tokenizeShingles(c.resumePreview),
  }));

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i]!;
    const raw = c.resumePreview ?? "";
    const lower = raw.toLowerCase();
    const flags: string[] = [];
    let penalty = 0;

    // 1. Hidden zero-width Unicode chars (ATS keyword hiding trick)
    const hiddenMatches = raw.match(ZERO_WIDTH_RE);
    const hiddenCharCount = hiddenMatches ? hiddenMatches.length : 0;
    if (hiddenCharCount >= 3) {
      penalty += 35;
      flags.push(`${hiddenCharCount} invisible Unicode chars detected (possible ATS text hiding)`);
    }

    // 2. Claimed-without-proof skill stuffing
    const unprovenCount = c.claimedNotProven?.length ?? 0;
    if (unprovenCount >= 4) {
      penalty += 25;
      flags.push(`${unprovenCount} skills listed with zero experience proof`);
    } else if (unprovenCount >= 2) {
      penalty += 12;
      flags.push(`${unprovenCount} skills lack experience context`);
    }

    // 3. Generic AI cliché / filler density
    const buzzwordHits = AI_CLICHE_PHRASES.filter((p) => lower.includes(p)).length;
    if (buzzwordHits >= 4) {
      penalty += 24;
      flags.push(`High AI-cliché density (${buzzwordHits} filler phrases)`);
    } else if (buzzwordHits >= 2) {
      penalty += 10;
      flags.push(`Moderate filler language (${buzzwordHits} clichés)`);
    }

    // 4. Duplicate / near-identical template clone across the batch
    let bestSim = 0;
    let cloneOfId: string | null = null;
    const mine = shinglesById[i]!.shingles;
    for (let j = 0; j < shinglesById.length; j++) {
      if (i === j) continue;
      const sim = jaccard(mine, shinglesById[j]!.shingles);
      if (sim > bestSim) {
        bestSim = sim;
        cloneOfId = shinglesById[j]!.id;
      }
    }
    if (bestSim >= 0.72) {
      penalty += 35;
      flags.push(`Near-identical text (${Math.round(bestSim * 100)}% overlap with another CV in batch)`);
    } else if (bestSim >= 0.45) {
      penalty += 15;
      flags.push(`Template-similar CV (${Math.round(bestSim * 100)}% overlap in batch)`);
    }

    // 5. Very thin content despite keyword hits
    const wordCount = raw.split(/\s+/).filter(Boolean).length;
    if (wordCount < 60 && c.matchedSkills.length >= 4) {
      penalty += 18;
      flags.push("Very short resume body relative to skill count");
    }

    const score = Math.max(0, Math.min(100, 100 - penalty));
    const risk: IntegrityRisk = score < 55 ? "high" : score < 80 ? "watch" : "clean";

    reports[c.id] = {
      score,
      risk,
      flags,
      cloneOfId: bestSim >= 0.45 ? cloneOfId : null,
      cloneSimilarity: Number(bestSim.toFixed(2)),
      buzzwordHits,
      hiddenCharCount,
    };
  }

  return reports;
}

/**
 * Generates up to 5 concrete screening-call verification questions linked
 * directly to a candidate's boldest claims, evidence quotes, and missing gaps.
 */
export function buildVerificationQuestions(
  candidate: RankedCandidate,
  roleTitle: string,
): string[] {
  const questions: string[] = [];

  // 1. Verify missing must-haves directly
  for (const miss of candidate.missingMustHaves.slice(0, 2)) {
    questions.push(
      `Must-have gap (${miss}): This was not clearly evidenced on the resume. Ask for hands-on production depth or closest equivalent.`,
    );
  }

  // 2. Verify unproven listed skills (Claim vs Proof)
  for (const unproven of (candidate.claimedNotProven ?? []).slice(0, 2)) {
    if (questions.length >= 5) break;
    questions.push(
      `Verify "${unproven}": Listed in Skills without project context. Ask for one specific problem solved using ${unproven}.`,
    );
  }

  // 3. Probe quantitative claims inside evidence snippets
  const metricLine = candidate.evidenceSnippets.find((line) => /\d+%|\$\d+|\b\d+[kKmM]?\b/.test(line));
  if (metricLine && questions.length < 5) {
    const trimmed = metricLine.length > 110 ? `${metricLine.slice(0, 107)}...` : metricLine;
    questions.push(
      `Claim check ("${trimmed}"): Ask what baseline was measured, which part they owned personally, and how the outcome was verified.`,
    );
  }

  // 4. Deepen strongest matched skill
  if (candidate.matchedSkills.length > 0 && questions.length < 5) {
    const core = candidate.matchedSkills.slice(0, 2).join(" and ");
    questions.push(
      `Depth probe (${core}): Ask about a hard trade-off, outage, or scaling limit they hit with ${core} relevant to ${roleTitle}.`,
    );
  }

  // 5. Fallback gap / scope check
  if (questions.length < 5 && candidate.missingSkills.length > 0) {
    questions.push(
      `Growth area (${candidate.missingSkills.slice(0, 2).join(", ")}): Check ramp-up speed and prior learning examples.`,
    );
  }

  if (questions.length < 3) {
    questions.push(
      `Role scope: Walk through their most recent end-to-end deliverable and why it matters for ${roleTitle}.`,
    );
  }

  return questions.slice(0, 5);
}
