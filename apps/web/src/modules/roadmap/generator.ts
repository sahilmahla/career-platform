export interface RoadmapItem {
  id: string;
  skill: string;
  level: "beginner" | "intermediate" | "advanced";
  goal: string;
  projectIdea: string;
  resources: Array<{ label: string; url: string; cost: "Free" }>;
}

const RESOURCE_CATALOG: Record<string, { label: string; url: string }[]> = {
  go: [
    { label: "A Tour of Go (official)", url: "https://go.dev/tour/" },
    { label: "Go Documentation & Effective Go", url: "https://go.dev/doc/effective_go" },
  ],
  python: [
    { label: "Official Python Tutorial", url: "https://docs.python.org/3/tutorial/" },
    { label: "FastAPI User Guide", url: "https://fastapi.tiangolo.com/tutorial/" },
  ],
  typescript: [
    { label: "TypeScript Handbook (official)", url: "https://www.typescriptlang.org/docs/handbook/" },
  ],
  react: [
    { label: "React Official Learn Guide", url: "https://react.dev/learn" },
  ],
  "next.js": [
    { label: "Next.js Official Learn Course", url: "https://nextjs.org/learn" },
  ],
  postgresql: [
    { label: "PostgreSQL Official Tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html" },
  ],
  sql: [
    { label: "SQLBolt Interactive Lessons", url: "https://sqlbolt.com/" },
  ],
  docker: [
    { label: "Docker Get Started Guide", url: "https://docs.docker.com/get-started/" },
  ],
  kubernetes: [
    { label: "Kubernetes Interactive Tutorials", url: "https://kubernetes.io/docs/tutorials/" },
  ],
  "ci/cd": [
    { label: "GitHub Actions Quickstart", url: "https://docs.github.com/en/actions/get-started/quickstart" },
  ],
  "github actions": [
    { label: "GitHub Actions Docs", url: "https://docs.github.com/en/actions" },
  ],
  redis: [
    { label: "Redis University (Free)", url: "https://redis.io/learn/" },
  ],
  "system design": [
    { label: "roadmap.sh System Design", url: "https://roadmap.sh/system-design" },
  ],
  aws: [
    { label: "AWS Skill Builder (Free tier courses)", url: "https://skillbuilder.aws/" },
  ],
  "rest api": [
    { label: "MDN HTTP & Web APIs", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP" },
  ],
  playwright: [
    { label: "Playwright Getting Started", url: "https://playwright.dev/docs/intro" },
  ],
};

function findResources(skill: string): Array<{ label: string; url: string; cost: "Free" }> {
  const key = skill.toLowerCase().trim();
  const matched = RESOURCE_CATALOG[key];
  if (matched && matched.length > 0) {
    return matched.map((r) => ({ ...r, cost: "Free" }));
  }
  return [
    {
      label: `roadmap.sh — search "${skill}"`,
      url: `https://roadmap.sh/`,
      cost: "Free",
    },
    {
      label: `MDN / official docs for ${skill}`,
      url: `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(skill)}`,
      cost: "Free",
    },
  ];
}

export function buildLearningRoadmap(targetRole: string, gapSkills: string[]): RoadmapItem[] {
  const cleaned = [...new Set(gapSkills.map((s) => s.trim()).filter((s) => s.length >= 2))].slice(0, 9);
  const skills = cleaned.length > 0
    ? cleaned
    : ["PostgreSQL", "Docker", "CI/CD", "System Design", "Testing", "Security"];

  return skills.map((skill, index) => {
    const level: RoadmapItem["level"] =
      index < Math.ceil(skills.length / 3)
        ? "beginner"
        : index < Math.ceil((skills.length * 2) / 3)
          ? "intermediate"
          : "advanced";

    const goalMap = {
      beginner: `Master core syntax, concepts, and common pitfalls of ${skill} so you can use it confidently in interviews.`,
      intermediate: `Apply ${skill} inside a real working feature with automated tests, error handling, and clean structure.`,
      advanced: `Operate ${skill} with production discipline: performance tuning, security boundaries, failure recovery, and trade-offs.`,
    };

    const projectMap = {
      beginner: `Build a small focused CLI or sandbox exercise demonstrating ${skill} fundamentals with unit tests.`,
      intermediate: `Add ${skill} to an existing portfolio project for ${targetRole || "your target role"} and document your design decision in README.md.`,
      advanced: `Benchmark, secure, and deploy a service using ${skill}, including monitoring notes and a failure/rollback walkthrough.`,
    };

    return {
      id: `rm-${index + 1}-${skill.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      skill,
      level,
      goal: goalMap[level],
      projectIdea: projectMap[level],
      resources: findResources(skill),
    };
  });
}
