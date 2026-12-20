export type JobCategory =
  | "engineering"
  | "data-ai"
  | "product"
  | "design"
  | "marketing"
  | "sales"
  | "finance"
  | "operations"
  | "hr"
  | "support"
  | "other";

export const JOB_CATEGORY_LABELS: Record<JobCategory, string> = {
  engineering: "Engineering",
  "data-ai": "Data & AI",
  product: "Product",
  design: "Design",
  marketing: "Marketing",
  sales: "Sales",
  finance: "Finance",
  operations: "Operations",
  hr: "HR & People",
  support: "Support",
  other: "Other",
};

export function classifyJobCategory(title: string, description: string): JobCategory {
  const titleLower = title.toLowerCase();
  const textLower = `${title} ${description}`.toLowerCase();

  const rules: Array<[JobCategory, string[]]> = [
    ["data-ai", ["data scientist", "machine learning", "ml engineer", "ai engineer", "analytics", "data analyst", "data engineer", "bi analyst"]],
    ["engineering", ["software", "backend", "frontend", "full-stack", "fullstack", "devops", "sre", "platform engineer", "cloud engineer", "mobile", "qa engineer", "developer", "golang", "python", "typescript"]],
    ["product", ["product manager", "product owner", "head of product", "group pm"]],
    ["design", ["product designer", "ux", "ui designer", "brand designer", "graphic designer", "design lead"]],
    ["marketing", ["marketing", "seo", "content strategist", "growth manager", "demand gen", "social media"]],
    ["sales", ["account executive", "sales", "sdr", "bdr", "partnerships", "business development"]],
    ["finance", ["finance", "accountant", "controller", "fp&a", "financial analyst", "audit"]],
    ["hr", ["recruiter", "talent acquisition", "people ops", "human resources", "hrbp"]],
    ["support", ["customer support", "customer success", "technical support", "support specialist"]],
    ["operations", ["operations", "program manager", "project manager", "supply chain", "chief of staff"]],
  ];

  for (const [cat, terms] of rules) {
    if (terms.some((t) => titleLower.includes(t))) return cat;
  }
  for (const [cat, terms] of rules) {
    if (terms.some((t) => textLower.includes(t))) return cat;
  }
  return "other";
}

export function computeJobQuality(input: {
  applyMode?: string;
  salaryMin?: number | null;
  salaryMax?: number | null;
  descriptionText: string;
  postedAt: string | null;
}): { qualityScore: number; freshnessBadge: string } {
  let score = input.applyMode === "direct" ? 45 : 20;
  if (input.salaryMin || input.salaryMax) score += 20;
  if (input.descriptionText.split(/\s+/).length >= 80) score += 20;

  let freshnessBadge = "Active";
  if (input.postedAt) {
    const ageHours = (Date.now() - new Date(input.postedAt).getTime()) / (1000 * 60 * 60);
    if (ageHours <= 24) {
      score += 15;
      freshnessBadge = "Posted today";
    } else if (ageHours <= 24 * 7) {
      score += 10;
      freshnessBadge = "This week";
    } else if (ageHours <= 24 * 14) {
      score += 5;
      freshnessBadge = "Recent";
    } else {
      freshnessBadge = "Older";
    }
  }
  return { qualityScore: Math.min(100, score), freshnessBadge };
}
