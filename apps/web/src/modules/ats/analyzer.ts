/**
 * Deterministic, zero-cost, explainable ATS & Job-Fit Analyzer (det-v1).
 * Runs 100% locally with zero LLM calls, zero hallucinations, and exact evidence.
 */

export interface AtsBucket {
  key: "keywords" | "sections" | "readability" | "formatting";
  label: string;
  score: number;
  maxScore: number;
  explanation: string;
}

export interface AtsAnalysisResult {
  engineVersion: "det-v1";
  overallScore: number;
  buckets: AtsBucket[];
  matchedKeywords: string[];
  missingKeywords: string[];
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
];

const SECTION_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: "Summary", regex: /\b(summary|objective|profile|about)\b/i },
  { name: "Experience", regex: /\b(experience|employment|work history|career)\b/i },
  { name: "Education", regex: /\b(education|academic|degree|university)\b/i },
  { name: "Skills", regex: /\b(skills|technologies|tech stack|tools|competencies)\b/i },
];

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(haystack: string, term: string): boolean {
  const escaped = escapeRegex(term);
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i").test(haystack);
}

export function extractJobKeywords(jobDescription: string, limit = 24): string[] {
  const normalized = normalize(jobDescription);
  const scored = new Map<string, number>();

  for (const phrase of KNOWN_MULTI_WORD_SKILLS) {
    if (containsTerm(normalized, phrase)) {
      scored.set(phrase, (scored.get(phrase) ?? 0) + 5);
    }
  }

  const tokens = normalized.match(/[a-z][a-z0-9+#.-]{1,28}/g) ?? [];
  for (const raw of tokens) {
    const token = raw.replace(/[.,-]+$/g, "");
    if (token.length < 2 || STOPWORDS.has(token)) continue;
    if (/^\d+$/.test(token)) continue;
    scored.set(token, (scored.get(token) ?? 0) + 1);
  }

  // Keep terms mentioned at least twice, or known phrases / technical tokens (c++, c#, .js, sql, go, aws, api).
  const techShort = new Set(["go", "c++", "c#", "sql", "aws", "gcp", "api", "css", "html", "git", "llm", "etl", "qa"]);
  return [...scored.entries()]
    .filter(([term, count]) => count >= 2 || KNOWN_MULTI_WORD_SKILLS.includes(term) || techShort.has(term) || /[+#.]/.test(term))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term]) => term);
}

export function analyzeResumeAgainstJob(
  resumeText: string,
  jobDescription: string,
): AtsAnalysisResult {
  const cleanResume = resumeText.trim();
  const cleanJob = jobDescription.trim();
  const normalizedResume = normalize(cleanResume);

  // 1. Keywords & Skills (50 points)
  const jdKeywords = extractJobKeywords(cleanJob);
  const matchedKeywords = jdKeywords.filter((kw) => containsTerm(normalizedResume, kw));
  const missingKeywords = jdKeywords.filter((kw) => !containsTerm(normalizedResume, kw));

  const keywordRatio = jdKeywords.length > 0 ? matchedKeywords.length / jdKeywords.length : 0;
  const keywordScore = Math.round(keywordRatio * 50);

  // 2. Standard ATS Sections (20 points)
  const foundSections = SECTION_PATTERNS.filter((s) => s.regex.test(cleanResume)).map((s) => s.name);
  const missingSections = SECTION_PATTERNS.filter((s) => !s.regex.test(cleanResume)).map((s) => s.name);
  const sectionScore = Math.round((foundSections.length / SECTION_PATTERNS.length) * 20);

  // 3. Readability & Evidence (15 points)
  const wordCount = cleanResume.split(/\s+/).filter(Boolean).length;
  const hasMetrics = /\b\d+%|\$\d+|\b\d+\s*(users|requests|ms|x|hours|days|projects|engineers|clients)\b/i.test(
    cleanResume,
  );
  let readabilityScore = 0;
  if (wordCount >= 200 && wordCount <= 950) readabilityScore += 9;
  else if (wordCount >= 100 && wordCount <= 1200) readabilityScore += 5;
  else readabilityScore += 2;
  if (hasMetrics) readabilityScore += 6;

  // 4. Formatting & Parseability Risks (15 points)
  let formattingScore = 15;
  const formattingIssues: string[] = [];
  if (/\t.*\|.*\|/.test(cleanResume) || /^\s*\|.+\|\s*$/m.test(cleanResume)) {
    formattingScore -= 5;
    formattingIssues.push("table-like pipe formatting detected (can confuse ATS parsers)");
  }
  if (/[^\x00-\x7F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u00B7]/.test(cleanResume)) {
    formattingScore -= 3;
    formattingIssues.push("unusual symbols/icons detected");
  }
  if (!/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(cleanResume)) {
    formattingScore -= 4;
    formattingIssues.push("no email address found in resume text");
  }
  formattingScore = Math.max(0, formattingScore);

  const buckets: AtsBucket[] = [
    {
      key: "keywords",
      label: "Keywords & Skills Match",
      score: keywordScore,
      maxScore: 50,
      explanation:
        jdKeywords.length === 0
          ? "Add a more detailed job description to extract skills."
          : `Matched ${matchedKeywords.length} of ${jdKeywords.length} weighted terms from the job description.`,
    },
    {
      key: "sections",
      label: "Standard Sections",
      score: sectionScore,
      maxScore: 20,
      explanation:
        missingSections.length === 0
          ? `Found all core sections (${foundSections.join(", ")}).`
          : `Found: ${foundSections.join(", ") || "none"}. Missing: ${missingSections.join(", ")}.`,
    },
    {
      key: "readability",
      label: "Length & Measurable Evidence",
      score: readabilityScore,
      maxScore: 15,
      explanation: `${wordCount} words. ${
        hasMetrics
          ? "Includes measurable outcomes."
          : "No numeric outcomes found — add real metrics where truthful (do not invent numbers)."
      }`,
    },
    {
      key: "formatting",
      label: "ATS Formatting Safety",
      score: formattingScore,
      maxScore: 15,
      explanation:
        formattingIssues.length === 0
          ? "Clean plain text structure with email detected."
          : `Issues: ${formattingIssues.join("; ")}.`,
    },
  ];

  const suggestions: string[] = [];
  if (missingKeywords.length > 0) {
    suggestions.push(
      `If you genuinely have experience with them, reflect these missing terms accurately: ${missingKeywords.slice(0, 8).join(", ")}.`,
    );
  }
  if (missingSections.length > 0) {
    suggestions.push(`Add clear section headings for: ${missingSections.join(", ")}.`);
  }
  if (!hasMetrics) {
    suggestions.push(
      "Add real, verifiable numbers to 2–3 key bullets (e.g., [ADD METRIC: latency reduced, users served, time saved]). Never invent stats.",
    );
  }
  if (wordCount < 200) {
    suggestions.push("Your resume text looks short (<200 words). Add concise impact bullets for relevant roles/projects.");
  } else if (wordCount > 950) {
    suggestions.push("Consider tightening older or irrelevant bullets (currently >950 words).");
  }
  for (const issue of formattingIssues) {
    suggestions.push(`Fix formatting: ${issue}.`);
  }

  const overallScore = Math.min(
    100,
    buckets.reduce((sum, bucket) => sum + bucket.score, 0),
  );

  return {
    engineVersion: "det-v1",
    overallScore,
    buckets,
    matchedKeywords,
    missingKeywords,
    suggestions,
  };
}
