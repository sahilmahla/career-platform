import type { RankedCandidate, ShortlistVerdict } from "./engine";
import type { CandidateIntegrityReport } from "./integrity";

export interface SharedShortlistCandidate {
  id: string;
  label: string;
  realName: string;
  score: number;
  verdict: ShortlistVerdict;
  yearsEstimate: number | null;
  matched: string[];
  missingMustHaves: string[];
  evidence: string[];
  reason: string;
  integrityScore: number;
  integrityRisk: "clean" | "watch" | "high";
  integrityFlags: string[];
  verifyQuestions: string[];
}

export interface SharedShortlistPack {
  v: 1;
  agencyName: string;
  clientName: string;
  roleTitle: string;
  createdAt: string;
  defaultBlind: boolean;
  totalScreened: number;
  candidates: SharedShortlistCandidate[];
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 =
    typeof btoa === "function"
      ? btoa(bin)
      : Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(b64url: string): string | null {
  try {
    const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    if (typeof atob === "function") {
      const bin = atob(padded);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    }
    return Buffer.from(padded, "base64").toString("utf8");
  } catch {
    return null;
  }
}

export function buildSharedPack(params: {
  agencyName: string;
  clientName: string;
  roleTitle: string;
  defaultBlind: boolean;
  totalScreened: number;
  candidates: RankedCandidate[];
  integrity: Record<string, CandidateIntegrityReport>;
  buildQuestions: (c: RankedCandidate, role: string) => string[];
  topN?: number;
}): SharedShortlistPack {
  const limit = Math.min(Math.max(params.topN ?? 8, 1), 12);
  return {
    v: 1,
    agencyName: params.agencyName.trim().slice(0, 60) || "ProofFit Recruiting",
    clientName: params.clientName.trim().slice(0, 60) || "Hiring Team",
    roleTitle: params.roleTitle.trim().slice(0, 80) || "Open Role",
    createdAt: new Date().toISOString(),
    defaultBlind: params.defaultBlind,
    totalScreened: params.totalScreened,
    candidates: params.candidates.slice(0, limit).map((c, idx) => {
      const integ = params.integrity[c.id];
      return {
        id: c.id.slice(0, 24),
        label: `Candidate #${idx + 1}`,
        realName: c.fullName.slice(0, 60),
        score: c.matchScore,
        verdict: c.verdict,
        yearsEstimate: c.yearsEstimate,
        matched: c.matchedSkills.slice(0, 8),
        missingMustHaves: c.missingMustHaves.slice(0, 5),
        evidence: c.evidenceSnippets.slice(0, 2).map((s) => s.slice(0, 180)),
        reason: c.reason.slice(0, 200),
        integrityScore: integ?.score ?? 100,
        integrityRisk: integ?.risk ?? "clean",
        integrityFlags: (integ?.flags ?? []).slice(0, 2).map((f) => f.slice(0, 100)),
        verifyQuestions: params.buildQuestions(c, params.roleTitle).slice(0, 3).map((q) => q.slice(0, 180)),
      };
    }),
  };
}

export function encodeSharedPack(pack: SharedShortlistPack): string {
  return toBase64Url(JSON.stringify(pack));
}

export function decodeSharedPack(encoded: string): SharedShortlistPack | null {
  if (!encoded || encoded.length > 28_000) return null;
  const json = fromBase64Url(encoded);
  if (!json) return null;
  try {
    const parsed = JSON.parse(json) as Partial<SharedShortlistPack>;
    if (parsed.v !== 1 || !Array.isArray(parsed.candidates) || !parsed.roleTitle) {
      return null;
    }
    return {
      v: 1,
      agencyName: String(parsed.agencyName ?? "ProofFit Recruiting").slice(0, 60),
      clientName: String(parsed.clientName ?? "Hiring Team").slice(0, 60),
      roleTitle: String(parsed.roleTitle).slice(0, 80),
      createdAt: String(parsed.createdAt ?? new Date().toISOString()),
      defaultBlind: Boolean(parsed.defaultBlind),
      totalScreened: Number(parsed.totalScreened ?? parsed.candidates.length) || 0,
      candidates: parsed.candidates.slice(0, 12).map((c, idx) => ({
        id: String(c.id ?? `cand-${idx}`).slice(0, 24),
        label: String(c.label ?? `Candidate #${idx + 1}`).slice(0, 32),
        realName: String(c.realName ?? `Candidate #${idx + 1}`).slice(0, 60),
        score: Math.max(0, Math.min(100, Number(c.score ?? 0))),
        verdict: c.verdict === "strong_shortlist" || c.verdict === "review" ? c.verdict : "hold",
        yearsEstimate: typeof c.yearsEstimate === "number" ? c.yearsEstimate : null,
        matched: Array.isArray(c.matched) ? c.matched.slice(0, 8).map(String) : [],
        missingMustHaves: Array.isArray(c.missingMustHaves) ? c.missingMustHaves.slice(0, 5).map(String) : [],
        evidence: Array.isArray(c.evidence) ? c.evidence.slice(0, 2).map(String) : [],
        reason: String(c.reason ?? "").slice(0, 200),
        integrityScore: Math.max(0, Math.min(100, Number(c.integrityScore ?? 100))),
        integrityRisk: c.integrityRisk === "high" || c.integrityRisk === "watch" ? c.integrityRisk : "clean",
        integrityFlags: Array.isArray(c.integrityFlags) ? c.integrityFlags.slice(0, 2).map(String) : [],
        verifyQuestions: Array.isArray(c.verifyQuestions) ? c.verifyQuestions.slice(0, 3).map(String) : [],
      })),
    };
  } catch {
    return null;
  }
}
