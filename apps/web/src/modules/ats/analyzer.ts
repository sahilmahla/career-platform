/**
 * Deterministic, explainable ATS & Resume Audit engine (det-v2).
 * Runs with zero LLM calls, zero hallucinations, exact line evidence,
 * and Claim-vs-Proof consistency checks.
 */

export interface AtsBucket {
  key: "keywords" | "sections" | "readability" | "formatting";
  label: string;
  score: number;
  maxScore: number;
  explanation: string;
}

export interface AtsAnalysisResult {
  engineVersion: "det-v1" | "det-v2";
  overallScore: number;
  buckets: AtsBucket[];
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
}

export interface AtsPillarV2 {
  key: "format" | "skills" | "alignment" | "impact" | "completeness";
  label: string;
  score: number;
  max: number;
  status: "strong" | "moderate" | "weak";
  detail: string;
}

export interface AtsParseIssue {
  severity: "high" | "medium" | "low";
  code: string;
  message: string;
}

export interface AtsAuditV2Result {
  engineVersion: "det-v2";
  mode: "general" | "targeted";
  overallScore: number;
  pillars: AtsPillarV2[];
  matchedKeywords: string[];
  missingKeywords: string[];
  claimedNotProven: string[];
  weakBullets: string[];
  parseIssues: AtsParseIssue[];
  rawReadingPreview: string;
  wordCount: number;
  metricCount: number;
  suggestions: string[];
}

const STOPWORDS = new Set([
  "a", "about", "above", "across", "after", "again", "against", "all", "also", "am", "an", "and",
  "any", "are", "as", "at", "be", "because", "been", "before", "being", "below", "between", "both",
  "build", "building", "but", "by", "can", "company", "could", "day", "days", "do", "does", "doing",
  "each", "either", "every", "experience", "experiences", "for", "from", "further", "get", "good",
  "great", "had", "has", "have", "having", "help", "here", "high", "how", "ideal", "if", "in",
  "include", "including", "into", "is", "it", "its", "job", "just", "knowledge", "like", "looking",
  "make", "may", "more", "most", "must", "need", "new", "no", "not", "of", "on", "one", "only",
  "opportunity", "or", "other", "our", "out", "over", "own", "part", "people", "position", "preferred",
  "plus", "qualifications", "related", "required", "requirements", "responsibilities", "responsible",
  "role", "same", "should", "skills", "some", "strong", "such", "support", "team", "teams", "than",
  "that", "the", "their", "them", "then", "there", "these", "they", "this", "those", "through", "time",
  "to", "under", "up", "us", "use", "using", "very", "want", "we", "well", "were", "what", "when",
  "where", "which", "while", "who", "will", "with", "within", "without", "work", "working", "would",
  "year", "years", "you", "your",
  // Contraction fragments & common JD fluff
  "ll", "re", "ve", "don", "won", "isn", "aren", "wasn", "weren", "doesn", "didn", "hasn", "haven",
  "hadn", "couldn", "wouldn", "shouldn", "let", "etc", "via", "per", "non", "eg", "ie", "vs",
  "able", "apply", "applying", "based", "benefits", "best", "bonus", "bring", "candidate", "candidates",
  "care", "collaborate", "collaborative", "comfortable", "communicate", "communication", "companies",
  "competitive", "contribute", "core", "create", "culture", "current", "currently", "deliver",
  "developing", "diversity", "drive", "driving", "end", "ensure", "ensuring", "environment", "equal",
  "equity", "everything", "exciting", "fast", "features", "first", "flexible", "focus", "focused",
  "free", "full", "global", "grow", "growing", "hands", "home", "hybrid", "impact", "join", "joining",
  "keep", "key", "large", "latest", "lead", "leading", "learn", "learning", "level", "life", "long",
  "love", "maintain", "maintaining", "many", "meaningful", "mission", "month", "months", "much",
  "next", "nice", "open", "paced", "paid", "part", "passionate", "perks", "please", "problem",
  "problems", "product", "products", "project", "projects", "proven", "quality", "quick", "quickly",
  "real", "remote", "salary", "scale", "self", "send", "senior", "ship", "shipping", "small", "solve",
  "solving", "someone", "startup", "startups", "systems", "take", "technical", "tell", "term", "things",
  "today", "tools", "top", "turn", "understand", "values", "want", "way", "ways", "week", "weeks",
  "world", "write", "writing",
]);

const KNOWN_MULTI_WORD_SKILLS = [
  "machine learning",
  "data engineering",
  "data science",
  "full stack",
  "rest api",
  "system design",
  "ci/cd",
  "unit testing",
  "integration testing",
  "cloud security",
  "product management",
  "project management",
  "stakeholder management",
  "sql server",
  "next.js",
  "node.js",
  "react native",
  "google cloud",
  "amazon web services",
  "github actions",
  "row level security",
  "a/b testing",
  "power bi",
  "design systems",
  "user research",
  "usability testing",
  "incident response",
  "demand generation",
  "content strategy",
  "b2b sales",
  "pipeline management",
  "financial modeling",
  "talent acquisition",
  "soc 2",
  "iso 27001",
];

const CLICHE_PHRASES = [
  "team player",
  "hardworking",
  "hard worker",
  "synergy",
  "self-starter",
  "detail-oriented",
  "go-getter",
  "passionate about",
  "think outside the box",
  "results-driven",
];

const SKILL_ALIASES: Record<string, string> = {
  k8s: "kubernetes",
  postgres: "postgresql",
  psql: "postgresql",
  golang: "go",
  js: "javascript",
  ts: "typescript",
  py: "python",
  "amazon web services": "aws",
  "google cloud": "gcp",
  cicd: "ci/cd",
  nodejs: "node.js",
  nextjs: "next.js",
  reactjs: "react",
};

const SECTION_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: "Summary", regex: /\b(summary|objective|profile|about)\b/i },
  { name: "Experience", regex: /\b(experience|employment|work history|career)\b/i },
  { name: "Education", regex: /\b(education|academic|degree|university)\b/i },
  { name: "Skills", regex: /\b(skills|technologies|tech stack|tools|competencies)\b/i },
];

const PASSIVE_BULLET_RE = /^(?:[-•*]\s*)?(responsible for|helped with|worked on|assisted with|tasked with|participated in)\b/i;
const METRIC_RE = /\b\d+%|\$\d+|\b\d+(?:\.\d+)?\s*(users|requests|ms|x|hours|days|projects|engineers|clients|customers)\b/gi;
const YEARS_RE = /\b(\d{1,2})\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience\b/i;

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function canonical(term: string): string {
  const lower = term.toLowerCase().trim();
  return SKILL_ALIASES[lower] ?? lower;
}

function containsTerm(haystack: string, term: string): boolean {
  const escaped = escapeRegex(term);
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i").test(haystack);
}

function matchesWithAlias(haystack: string, term: string): boolean {
  const c = canonical(term);
  if (containsTerm(haystack, c)) return true;
  for (const [alias, target] of Object.entries(SKILL_ALIASES)) {
    if (target === c && containsTerm(haystack, alias)) return true;
  }
  return false;
}

export function extractJobKeywords(jobDescription: string, limit = 24): string[] {
  // Strip English contractions first so "we'll"/"you're"/"don't" never become "ll"/"re"/"don".
  const stripped = normalize(jobDescription).replace(/['’](ll|re|ve|m|s|d|t)\b/gi, "");
  const reqIdx = stripped.search(/\b(requirements|qualifications|must[- ]have)\b/);
  const reqSlice = reqIdx >= 0 ? stripped.slice(reqIdx) : "";
  const scored = new Map<string, number>();

  for (const phrase of KNOWN_MULTI_WORD_SKILLS) {
    if (containsTerm(stripped, phrase)) {
      const weight = reqSlice && containsTerm(reqSlice, phrase) ? 8 : 5;
      scored.set(phrase, (scored.get(phrase) ?? 0) + weight);
    }
  }

  const techShort = new Set([
    "go", "c++", "c#", "sql", "aws", "gcp", "api", "css", "html", "git",
    "llm", "etl", "qa", "ai", "ml", "ui", "ux", "ci", "cd", "hr", "pr", "bi", "r",
  ]);
  const knownSingle = new Set(Object.keys(SKILL_ALIASES).concat(Object.values(SKILL_ALIASES)));

  const tokens = stripped.match(/[a-z][a-z0-9+#.-]{1,28}/g) ?? [];
  for (const raw of tokens) {
    const token = canonical(raw.replace(/[.,-]+$/g, ""));
    if (token.length < 2 || STOPWORDS.has(token) || /^\d+$/.test(token)) continue;
    // Reject short 2-character tokens unless they are real tech/business acronyms.
    if (token.length <= 2 && !techShort.has(token)) continue;
    // Reject pure single-letter fragments or obvious vowel-less gibberish unless known tech.
    if (!knownSingle.has(token) && !techShort.has(token) && !/[aeiouy]/.test(token) && !/[+#./]/.test(token)) continue;

    const bonus = reqSlice && containsTerm(reqSlice, token) ? 2 : 1;
    const knownBoost = knownSingle.has(token) ? 3 : 0;
    scored.set(token, (scored.get(token) ?? 0) + bonus + knownBoost);
  }

  return [...scored.entries()]
    .filter(
      ([term, count]) =>
        count >= 2 ||
        KNOWN_MULTI_WORD_SKILLS.includes(term) ||
        knownSingle.has(term) ||
        techShort.has(term) ||
        /[+#.]/.test(term),
    )
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term]) => term);
}

function splitSkillsAndExperience(text: string): { skillsText: string; expText: string } {
  const lines = text.split("\n");
  const skills: string[] = [];
  const exp: string[] = [];
  let section: "" | "skills" | "exp" | "other" = "";

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^(technical\s+)?skills\b/i.test(line)) {
      section = "skills";
      skills.push(line);
      continue;
    }
    if (/^(work\s+)?experience\b|^projects\b/i.test(line)) {
      section = "exp";
      continue;
    }
    if (section === "skills" && /^(education|certifications?|awards?|languages?|summary|profile)\b/i.test(line)) {
      section = "other";
      continue;
    }
    if (section === "skills") skills.push(line);
    if (section === "exp") exp.push(line);
  }
  return { skillsText: skills.join("\n"), expText: exp.join("\n") };
}

function pillarStatus(score: number, max: number): "strong" | "moderate" | "weak" {
  const ratio = score / max;
  if (ratio >= 0.78) return "strong";
  if (ratio >= 0.5) return "moderate";
  return "weak";
}

export function runAtsAuditV2(resumeText: string, jobDescription = ""): AtsAuditV2Result {
  const cleanResume = resumeText.trim();
  const cleanJob = jobDescription.trim();
  const normalizedResume = normalize(cleanResume);
  const mode: "general" | "targeted" = cleanJob.length >= 30 ? "targeted" : "general";
  const wordCount = cleanResume.split(/\s+/).filter(Boolean).length;

  // 1. Parseability & Format (20 pts)
  const parseIssues: AtsParseIssue[] = [];
  let formatScore = 20;
  if (wordCount < 100) {
    formatScore -= 8;
    parseIssues.push({
      severity: "high",
      code: "short_text",
      message: "Very little selectable text detected (possible scanned image PDF or short draft).",
    });
  }
  if (/\t.*\|.*\|/.test(cleanResume) || (cleanResume.match(/\|/g) ?? []).length >= 10) {
    formatScore -= 5;
    parseIssues.push({
      severity: "medium",
      code: "column_table_risk",
      message: "Dense table/pipe separators found; multi-column tables can scramble ATS reading order.",
    });
  }
  if (/[^\x00-\x7F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u00B7]/.test(cleanResume)) {
    formatScore -= 3;
    parseIssues.push({
      severity: "low",
      code: "special_glyphs",
      message: "Decorative icons or unusual Unicode glyphs detected — keep headings plain text.",
    });
  }
  const bulletLines = cleanResume
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => /^[-•*]\s+\S/.test(l));
  if (bulletLines.length < 2) {
    formatScore -= 4;
    parseIssues.push({
      severity: "medium",
      code: "few_bullets",
      message: "Add crisp bullet points under Experience so recruiters and parsers scan impact quickly.",
    });
  }
  formatScore = Math.max(0, formatScore);

  // 2. Hard Skills & Must-Haves (35 pts)
  let matchedKeywords: string[] = [];
  let missingKeywords: string[] = [];
  let skillsScore = 25;
  let skillsDetail = "General audit without a target job description.";

  if (mode === "targeted") {
    const jdKeywords = extractJobKeywords(cleanJob);
    matchedKeywords = jdKeywords.filter((kw) => matchesWithAlias(normalizedResume, kw));
    missingKeywords = jdKeywords.filter((kw) => !matchesWithAlias(normalizedResume, kw));
    const ratio = jdKeywords.length > 0 ? matchedKeywords.length / jdKeywords.length : 0;
    skillsScore = Math.round(ratio * 35);
    skillsDetail = `Matched ${matchedKeywords.length} of ${jdKeywords.length} weighted terms (aliases normalized).`;
  } else {
    const detected = extractJobKeywords(cleanResume, 18);
    matchedKeywords = detected;
    skillsScore = detected.length >= 8 ? 35 : detected.length >= 5 ? 27 : detected.length >= 3 ? 18 : 10;
    skillsDetail = `Detected ${detected.length} recognizable domain/technical skills.`;
  }

  // Claim vs. Proof check — split the Skills section directly so single-occurrence skills are checked.
  const { skillsText, expText } = splitSkillsAndExperience(cleanResume);
  const claimedNotProven: string[] = [];
  if (skillsText && expText) {
    const expLower = normalize(expText);
    const rawItems = skillsText
      .replace(/^(technical\s+)?skills\s*[:\-]?\s*/i, "")
      .split(/[,;\n|•·]+/)
      .map((s) => s.replace(/^[^:]{1,22}:\s*/, "").trim())
      .filter((s) => s.length >= 2 && s.length <= 32 && !/^(technical\s+)?skills$/i.test(s));
    const seen = new Set<string>();
    for (const raw of rawItems) {
      const sk = canonical(raw);
      if (seen.has(sk)) continue;
      seen.add(sk);
      if (!matchesWithAlias(expLower, sk)) {
        claimedNotProven.push(sk);
      }
    }
  }

  // 3. Role Alignment & Scope (15 pts)
  const yearsMatch = cleanResume.match(YEARS_RE);
  const years = yearsMatch ? Number(yearsMatch[1]) : 0;
  let alignScore = 10;
  if (years >= 1) alignScore = 15;
  else if (bulletLines.length >= 3 && wordCount >= 180) alignScore = 12;
  const alignDetail = years > 0
    ? `Explicit scope signal detected (${years}+ years experience).`
    : "No explicit years/scope line in summary — clarify seniority level.";

  // 4. Impact & Bullet Quality (20 pts)
  const metrics = cleanResume.match(METRIC_RE) ?? [];
  const weakBullets = bulletLines
    .filter((line) => PASSIVE_BULLET_RE.test(line))
    .map((line) => line.replace(/^[-•*]\s*/, ""));
  let impactScore = 6;
  if (metrics.length >= 3) impactScore += 10;
  else if (metrics.length >= 1) impactScore += 6;
  if (weakBullets.length === 0 && bulletLines.length >= 2) impactScore += 4;
  else if (weakBullets.length >= 3) impactScore -= 2;
  impactScore = Math.max(0, Math.min(20, impactScore));
  const impactDetail = `${metrics.length} quantified outcomes · ${weakBullets.length} passive-phrased bullets.`;

  // 5. Completeness & Contact Hygiene (10 pts)
  const foundSections = SECTION_PATTERNS.filter((s) => s.regex.test(cleanResume)).map((s) => s.name);
  const missingSections = SECTION_PATTERNS.filter((s) => !s.regex.test(cleanResume)).map((s) => s.name);
  const hasEmail = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(cleanResume);
  const hasLinkOrPhone = /https?:\/\/|linkedin\.com|github\.com|(?:\+?\d[\s.-]?){9,}/i.test(cleanResume);
  const completenessScore =
    (hasEmail ? 4 : 0) +
    (hasLinkOrPhone ? 2 : 0) +
    Math.round((foundSections.length / SECTION_PATTERNS.length) * 4);

  const pillars: AtsPillarV2[] = [
    {
      key: "format",
      label: "Parseability & Format",
      score: formatScore,
      max: 20,
      status: pillarStatus(formatScore, 20),
      detail: parseIssues.length === 0 ? "Clean single-column reading order." : `${parseIssues.length} parser warning(s).`,
    },
    {
      key: "skills",
      label: mode === "targeted" ? "Hard Skills & Must-Haves" : "Skills Clarity",
      score: skillsScore,
      max: 35,
      status: pillarStatus(skillsScore, 35),
      detail: skillsDetail,
    },
    {
      key: "alignment",
      label: "Role Alignment & Scope",
      score: alignScore,
      max: 15,
      status: pillarStatus(alignScore, 15),
      detail: alignDetail,
    },
    {
      key: "impact",
      label: "Impact & Bullet Quality",
      score: impactScore,
      max: 20,
      status: pillarStatus(impactScore, 20),
      detail: impactDetail,
    },
    {
      key: "completeness",
      label: "Completeness & Hygiene",
      score: completenessScore,
      max: 10,
      status: pillarStatus(completenessScore, 10),
      detail: missingSections.length === 0 ? "All standard sections + contact present." : `Missing sections: ${missingSections.join(", ")}.`,
    },
  ];

  const suggestions: string[] = [];
  if (missingKeywords.length > 0) {
    suggestions.push(`Reflect these missing terms only where truthful: ${missingKeywords.slice(0, 8).join(", ")}.`);
  }
  if (claimedNotProven.length > 0) {
    suggestions.push(`Claim vs. Proof gap — listed in Skills but absent from Experience/Projects: ${claimedNotProven.slice(0, 6).join(", ")}.`);
  }
  if (metrics.length < 2) {
    suggestions.push("Add real, verifiable numbers to 2–3 key bullets (%, latency, revenue, time saved). Never invent stats.");
  }
  if (weakBullets.length > 0) {
    suggestions.push("Replace passive openings ('Responsible for...', 'Worked on...') with strong action verbs.");
  }
  const foundCliches = CLICHE_PHRASES.filter((c) => normalizedResume.includes(c));
  if (foundCliches.length > 0) {
    suggestions.push(`Replace generic clichés with concrete proof: ${foundCliches.join(", ")}.`);
  }
  if (missingSections.length > 0) {
    suggestions.push(`Add standard headings for: ${missingSections.join(", ")}.`);
  }
  for (const pi of parseIssues) {
    if (pi.severity !== "low") suggestions.push(pi.message);
  }

  const overallScore = Math.min(100, pillars.reduce((sum, p) => sum + p.score, 0));

  return {
    engineVersion: "det-v2",
    mode,
    overallScore,
    pillars,
    matchedKeywords,
    missingKeywords,
    claimedNotProven,
    weakBullets,
    parseIssues,
    rawReadingPreview: cleanResume.slice(0, 2500),
    wordCount,
    metricCount: metrics.length,
    suggestions,
  };
}

/** Backwards-compatible wrapper used by existing callers and unit tests. */
export function analyzeResumeAgainstJob(
  resumeText: string,
  jobDescription: string,
): AtsAnalysisResult {
  const v2 = runAtsAuditV2(resumeText, jobDescription);
  const byKey = Object.fromEntries(v2.pillars.map((p) => [p.key, p]));
  const buckets: AtsBucket[] = [
    {
      key: "keywords",
      label: "Keywords & Skills Match",
      score: Math.round(((byKey.skills?.score ?? 0) / 35) * 50),
      maxScore: 50,
      explanation: byKey.skills?.detail ?? "",
    },
    {
      key: "sections",
      label: "Standard Sections & Scope",
      score: Math.round((((byKey.alignment?.score ?? 0) + (byKey.completeness?.score ?? 0)) / 25) * 20),
      maxScore: 20,
      explanation: byKey.completeness?.detail ?? "",
    },
    {
      key: "readability",
      label: "Length & Measurable Evidence",
      score: Math.round(((byKey.impact?.score ?? 0) / 20) * 15),
      maxScore: 15,
      explanation: byKey.impact?.detail ?? "",
    },
    {
      key: "formatting",
      label: "ATS Formatting Safety",
      score: Math.round(((byKey.format?.score ?? 0) / 20) * 15),
      maxScore: 15,
      explanation: byKey.format?.detail ?? "",
    },
  ];
  return {
    engineVersion: "det-v2",
    overallScore: v2.overallScore,
    buckets,
    matchedKeywords: v2.matchedKeywords,
    missingKeywords: v2.missingKeywords,
    suggestions: v2.suggestions,
  };
}
