import { ROLE_ROADMAPS } from "@/modules/roadmap/catalog";

export type ResourceFormat = "docs" | "course" | "video" | "book" | "guide" | "lab" | "spec";
export type ResourceCost = "Free" | "Free tier" | "Paid";
export type ResourceLevel = "beginner" | "intermediate" | "advanced";

export interface CuratedResource {
  id: string;
  title: string;
  url: string;
  format: ResourceFormat;
  cost: ResourceCost;
  level: ResourceLevel;
  category: string;
  topics: string[];
  whyBest: string;
  source: string;
  quality: number; // 1–10 curator rank for sorting
}

export interface ResourceFilterOptions {
  cost?: "all" | "free" | "paid";
  format?: "all" | ResourceFormat;
  level?: "all" | ResourceLevel;
  category?: string;
  limit?: number;
}

const ROLE_TO_CATEGORY: Record<string, string> = {
  "backend-engineer": "Backend",
  "frontend-engineer": "Frontend",
  "fullstack-engineer": "Fullstack",
  "ai-engineer": "AI / LLM",
  "platform-engineer": "DevOps & Cloud",
  "cloud-architect": "DevOps & Cloud",
  "data-engineer": "Data",
  "security-engineer": "Security",
  "qa-sdet-engineer": "QA / Testing",
  "product-manager": "Product",
};

const SUPPLEMENTAL_RESOURCES: Array<Omit<CuratedResource, "id">> = [
  {
    title: "The Rust Programming Language (The Book)",
    url: "https://doc.rust-lang.org/book/",
    format: "book",
    cost: "Free",
    level: "beginner",
    category: "Backend",
    topics: ["rust", "ownership", "lifetimes", "systems programming", "async"],
    whyBest: "Official, remarkably clear textbook covering ownership, traits, concurrency, and idiomatic Rust.",
    source: "Rust Foundation",
    quality: 10,
  },
  {
    title: "Tokio Tutorial — Async Rust",
    url: "https://tokio.rs/tokio/tutorial",
    format: "docs",
    cost: "Free",
    level: "intermediate",
    category: "Backend",
    topics: ["rust", "async", "tokio", "concurrency", "networking"],
    whyBest: "Step-by-step official guide to async runtimes, channels, framing, and production I/O in Rust.",
    source: "Tokio",
    quality: 9,
  },
  {
    title: "MIT Missing Semester of Your CS Education",
    url: "https://missing.csail.mit.edu/",
    format: "course",
    cost: "Free",
    level: "beginner",
    category: "Fundamentals",
    topics: ["shell", "linux", "git", "debugging", "cli", "productivity", "tooling"],
    whyBest: "Covers practical command-line, shell scripting, Git internals, and debugging workflows most classes skip.",
    source: "MIT CSAIL",
    quality: 10,
  },
  {
    title: "Harvard CS50x — Introduction to Computer Science",
    url: "https://cs50.harvard.edu/x/",
    format: "course",
    cost: "Free",
    level: "beginner",
    category: "Fundamentals",
    topics: ["computer science", "c", "python", "sql", "algorithms", "web", "fundamentals"],
    whyBest: "World-class free CS foundation with problem sets, lecture videos, and real projects.",
    source: "Harvard University",
    quality: 10,
  },
  {
    title: "System Design Primer",
    url: "https://github.com/donnemartin/system-design-primer",
    format: "guide",
    cost: "Free",
    level: "intermediate",
    category: "System Design",
    topics: ["system design", "scalability", "caching", "load balancing", "sharding", "distributed systems"],
    whyBest: "Most thorough free visual reference for distributed systems trade-offs and interview architecture.",
    source: "GitHub",
    quality: 10,
  },
  {
    title: "Designing Data-Intensive Applications",
    url: "https://dataintensive.net/",
    format: "book",
    cost: "Paid",
    level: "advanced",
    category: "System Design",
    topics: ["system design", "databases", "replication", "partitioning", "consistency", "streaming", "kafka"],
    whyBest: "The industry benchmark book on how storage engines, consensus, replication, and stream processing actually work.",
    source: "Martin Kleppmann / O'Reilly",
    quality: 10,
  },
  {
    title: "NeetCode Roadmap & Practice",
    url: "https://neetcode.io/roadmap",
    format: "lab",
    cost: "Free tier",
    level: "intermediate",
    category: "DSA & Interviews",
    topics: ["dsa", "algorithms", "data structures", "leetcode", "coding interviews", "graphs", "dp"],
    whyBest: "Pattern-ordered problem roadmap with clear video explanations so you don't grind random problems.",
    source: "NeetCode",
    quality: 10,
  },
  {
    title: "Tech Interview Handbook",
    url: "https://www.techinterviewhandbook.org/",
    format: "guide",
    cost: "Free",
    level: "beginner",
    category: "DSA & Interviews",
    topics: ["interviews", "dsa", "behavioral", "resume", "negotiation", "system design"],
    whyBest: "Practical, concise preparation guide covering algorithms, behavioral STAR stories, and offer negotiation.",
    source: "Tech Interview Handbook",
    quality: 9,
  },
  {
    title: "Use The Index, Luke — SQL Indexing Guide",
    url: "https://use-the-index-luke.com/",
    format: "book",
    cost: "Free",
    level: "intermediate",
    category: "Databases",
    topics: ["sql", "postgres", "postgresql", "indexing", "databases", "performance", "query tuning"],
    whyBest: "Teaches B-trees, execution plans, and slow-query tuning better than most paid database courses.",
    source: "Markus Winand",
    quality: 10,
  },
  {
    title: "SQLBolt — Interactive SQL Lessons",
    url: "https://sqlbolt.com/",
    format: "lab",
    cost: "Free",
    level: "beginner",
    category: "Databases",
    topics: ["sql", "databases", "joins", "queries", "beginner"],
    whyBest: "Fast interactive browser exercises covering SELECT, JOINs, aggregations, and schema updates.",
    source: "SQLBolt",
    quality: 9,
  },
  {
    title: "PostgreSQL Official Tutorial",
    url: "https://www.postgresql.org/docs/current/tutorial.html",
    format: "docs",
    cost: "Free",
    level: "beginner",
    category: "Databases",
    topics: ["postgresql", "postgres", "sql", "transactions", "databases"],
    whyBest: "Primary source documentation with clean SQL examples, transactions, views, and inheritance.",
    source: "PostgreSQL Global Dev Group",
    quality: 9,
  },
  {
    title: "A Tour of Go",
    url: "https://go.dev/tour/",
    format: "lab",
    cost: "Free",
    level: "beginner",
    category: "Backend",
    topics: ["go", "golang", "concurrency", "goroutines", "channels", "backend"],
    whyBest: "Interactive official sandbox to learn Go syntax, interfaces, and goroutines in one afternoon.",
    source: "Go Team",
    quality: 10,
  },
  {
    title: "Effective Go",
    url: "https://go.dev/doc/effective_go",
    format: "docs",
    cost: "Free",
    level: "intermediate",
    category: "Backend",
    topics: ["go", "golang", "idioms", "error handling", "interfaces"],
    whyBest: "Canonical style and concurrency guide written by the Go authors.",
    source: "Go Team",
    quality: 9,
  },
  {
    title: "Official Python 3 Tutorial",
    url: "https://docs.python.org/3/tutorial/",
    format: "docs",
    cost: "Free",
    level: "beginner",
    category: "Backend",
    topics: ["python", "syntax", "modules", "data structures", "exceptions"],
    whyBest: "Concise, accurate, zero-fluff official Python reference walkthrough.",
    source: "Python Software Foundation",
    quality: 9,
  },
  {
    title: "FastAPI User Guide",
    url: "https://fastapi.tiangolo.com/tutorial/",
    format: "docs",
    cost: "Free",
    level: "beginner",
    category: "Backend",
    topics: ["python", "fastapi", "rest", "api", "pydantic", "openapi", "backend"],
    whyBest: "Hands-on tutorial that builds typed APIs, validation, auth, and OpenAPI docs simultaneously.",
    source: "FastAPI",
    quality: 10,
  },
  {
    title: "TypeScript Handbook",
    url: "https://www.typescriptlang.org/docs/handbook/",
    format: "docs",
    cost: "Free",
    level: "intermediate",
    category: "Frontend",
    topics: ["typescript", "types", "generics", "javascript", "frontend"],
    whyBest: "Official guide to narrowing, generics, utility types, and type-safe application design.",
    source: "Microsoft / TypeScript",
    quality: 10,
  },
  {
    title: "React Official Learn Guide",
    url: "https://react.dev/learn",
    format: "docs",
    cost: "Free",
    level: "beginner",
    category: "Frontend",
    topics: ["react", "hooks", "state", "components", "frontend"],
    whyBest: "Modern hooks-first official React curriculum with interactive CodeSandboxes and mental models.",
    source: "Meta / React",
    quality: 10,
  },
  {
    title: "Next.js Official Learn Course",
    url: "https://nextjs.org/learn",
    format: "course",
    cost: "Free",
    level: "intermediate",
    category: "Fullstack",
    topics: ["nextjs", "react", "app router", "ssr", "fullstack", "web"],
    whyBest: "Project-based official course covering App Router, streaming, caching, auth, and deployment.",
    source: "Vercel / Next.js",
    quality: 9,
  },
  {
    title: "Full Stack Open",
    url: "https://fullstackopen.com/en/",
    format: "course",
    cost: "Free",
    level: "intermediate",
    category: "Fullstack",
    topics: ["fullstack", "react", "nodejs", "typescript", "graphql", "testing", "docker", "cicd"],
    whyBest: "University of Helsinki's rigorous, project-heavy modern full-stack curriculum.",
    source: "University of Helsinki",
    quality: 10,
  },
  {
    title: "The Odin Project",
    url: "https://www.theodinproject.com/",
    format: "course",
    cost: "Free",
    level: "beginner",
    category: "Fullstack",
    topics: ["html", "css", "javascript", "react", "nodejs", "sql", "web development"],
    whyBest: "Best self-directed beginner-to-job-ready web curriculum built entirely around real projects.",
    source: "The Odin Project",
    quality: 10,
  },
  {
    title: "fast.ai — Practical Deep Learning for Coders",
    url: "https://course.fast.ai/",
    format: "course",
    cost: "Free",
    level: "intermediate",
    category: "AI / LLM",
    topics: ["ai", "ml", "deep learning", "pytorch", "neural networks", "python"],
    whyBest: "Top-down practical ML course where you train real models in lesson one and dig into theory after.",
    source: "fast.ai",
    quality: 10,
  },
  {
    title: "Hugging Face LLM Course",
    url: "https://huggingface.co/learn/llm-course",
    format: "course",
    cost: "Free",
    level: "intermediate",
    category: "AI / LLM",
    topics: ["llm", "ai", "transformers", "fine-tuning", "tokenizers", "rag"],
    whyBest: "Up-to-date practical reference on transformers, datasets, fine-tuning, and inference.",
    source: "Hugging Face",
    quality: 10,
  },
  {
    title: "DeepLearning.AI Short Courses",
    url: "https://www.deeplearning.ai/short-courses/",
    format: "course",
    cost: "Free tier",
    level: "intermediate",
    category: "AI / LLM",
    topics: ["ai", "llm", "agents", "rag", "evals", "prompt engineering"],
    whyBest: "Focused 1–2 hour hands-on courses on RAG, agent workflows, evaluation, and structured outputs.",
    source: "DeepLearning.AI",
    quality: 9,
  },
  {
    title: "Docker Official Get Started Guide",
    url: "https://docs.docker.com/get-started/",
    format: "docs",
    cost: "Free",
    level: "beginner",
    category: "DevOps & Cloud",
    topics: ["docker", "containers", "dockerfile", "compose", "devops"],
    whyBest: "Clear official walkthrough covering images, multi-stage builds, volumes, and Docker Compose.",
    source: "Docker",
    quality: 9,
  },
  {
    title: "Kubernetes Official Tutorials",
    url: "https://kubernetes.io/docs/tutorials/",
    format: "docs",
    cost: "Free",
    level: "intermediate",
    category: "DevOps & Cloud",
    topics: ["kubernetes", "k8s", "pods", "deployments", "services", "platform"],
    whyBest: "Canonical interactive walkthroughs covering cluster basics, scaling, rollouts, and stateful apps.",
    source: "CNCF / Kubernetes",
    quality: 9,
  },
  {
    title: "OpenTofu Official Documentation",
    url: "https://opentofu.org/docs/",
    format: "docs",
    cost: "Free",
    level: "intermediate",
    category: "DevOps & Cloud",
    topics: ["opentofu", "terraform", "iac", "infrastructure", "cloud", "state"],
    whyBest: "Open-source Terraform-compatible IaC docs covering providers, modules, remote state, and locking.",
    source: "Linux Foundation / OpenTofu",
    quality: 9,
  },
  {
    title: "Google Site Reliability Engineering (SRE) Book",
    url: "https://sre.google/sre-book/table-of-contents/",
    format: "book",
    cost: "Free",
    level: "advanced",
    category: "DevOps & Cloud",
    topics: ["sre", "reliability", "slo", "slis", "incident response", "monitoring", "on-call"],
    whyBest: "Classic free engineering book defining SLOs, error budgets, postmortems, and production readiness.",
    source: "Google",
    quality: 10,
  },
  {
    title: "PortSwigger Web Security Academy",
    url: "https://portswigger.net/web-security",
    format: "lab",
    cost: "Free",
    level: "intermediate",
    category: "Security",
    topics: ["security", "appsec", "xss", "sqli", "csrf", "auth", "owasp", "pentest"],
    whyBest: "Best free hands-on security labs covering real exploitation and defense techniques.",
    source: "PortSwigger",
    quality: 10,
  },
  {
    title: "Redis University & Docs",
    url: "https://redis.io/learn/",
    format: "course",
    cost: "Free",
    level: "beginner",
    category: "Databases",
    topics: ["redis", "caching", "data structures", "streams", "performance"],
    whyBest: "Free structured labs on caching patterns, TTLs, pub/sub, rate limiting, and streams.",
    source: "Redis",
    quality: 9,
  },
  {
    title: "Refactoring Guru — Design Patterns",
    url: "https://refactoring.guru/design-patterns",
    format: "guide",
    cost: "Free",
    level: "intermediate",
    category: "Fundamentals",
    topics: ["design patterns", "oop", "refactoring", "architecture", "clean code"],
    whyBest: "Crisp visual explanations of classic patterns with practical code examples in multiple languages.",
    source: "Refactoring Guru",
    quality: 9,
  },
  {
    title: "Kaggle Learn — Data & ML Micro-Courses",
    url: "https://www.kaggle.com/learn",
    format: "lab",
    cost: "Free",
    level: "beginner",
    category: "Data",
    topics: ["data", "pandas", "sql", "machine learning", "python", "feature engineering"],
    whyBest: "Bite-sized runnable notebooks for fast hands-on practice with pandas, SQL, and ML basics.",
    source: "Kaggle",
    quality: 9,
  },
  {
    title: "Playwright Official Documentation",
    url: "https://playwright.dev/docs/intro",
    format: "docs",
    cost: "Free",
    level: "beginner",
    category: "QA / Testing",
    topics: ["playwright", "e2e", "testing", "automation", "qa", "browser"],
    whyBest: "Clean official guide to resilient browser testing, locators, fixtures, and trace debugging.",
    source: "Microsoft / Playwright",
    quality: 9,
  },
  {
    title: "Google Cloud Architecture Center",
    url: "https://cloud.google.com/architecture",
    format: "guide",
    cost: "Free",
    level: "advanced",
    category: "DevOps & Cloud",
    topics: ["cloud", "gcp", "architecture", "multi-region", "security", "cost"],
    whyBest: "Battle-tested reference architectures useful across AWS, GCP, and hybrid deployments.",
    source: "Google Cloud",
    quality: 9,
  },
  {
    title: "roadmap.sh Interactive Skill Paths",
    url: "https://roadmap.sh/",
    format: "guide",
    cost: "Free",
    level: "beginner",
    category: "Fundamentals",
    topics: ["roadmap", "career", "overview", "backend", "frontend", "devops", "ai", "system design"],
    whyBest: "High-level visual maps for spotting unknown unknowns across almost any software role.",
    source: "roadmap.sh",
    quality: 8,
  },
];

function normalizeUrl(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, "");
}

function inferLevelFromPhase(phaseNumber: number): ResourceLevel {
  if (phaseNumber <= 1) return "beginner";
  if (phaseNumber === 2) return "intermediate";
  return "advanced";
}

const STOPWORDS = new Set([
  "and", "the", "for", "with", "from", "that", "this", "into", "about", "learn",
  "best", "top", "good", "free", "paid", "how", "what", "are", "you", "your",
  "course", "courses", "book", "books", "resource", "resources", "guide", "guides",
  "docs", "documentation", "tutorial", "tutorials", "video", "videos", "links",
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

let cachedPool: CuratedResource[] | null = null;

export function getAllCuratedResources(): CuratedResource[] {
  if (cachedPool) return cachedPool;

  const seen = new Set<string>();
  const out: CuratedResource[] = [];

  // Supplemental high-signal cross-role resources first (rich curator notes).
  for (let i = 0; i < SUPPLEMENTAL_RESOURCES.length; i++) {
    const r = SUPPLEMENTAL_RESOURCES[i]!;
    const key = normalizeUrl(r.url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...r, id: `sup-${i}` });
  }

  // Pull every verified resource from ROLE_ROADMAPS.
  for (const role of ROLE_ROADMAPS) {
    const category = ROLE_TO_CATEGORY[role.slug] ?? "Fundamentals";
    for (const phase of role.phases) {
      const level = inferLevelFromPhase(phase.number);
      for (const topic of phase.topics) {
        const topicTokens = [
          ...new Set([
            ...tokenize(topic.title),
            ...tokenize(role.shortTitle),
            ...tokenize(topic.summary).slice(0, 6),
          ]),
        ].slice(0, 10);

        for (let rIdx = 0; rIdx < topic.resources.length; rIdx++) {
          const res = topic.resources[rIdx]!;
          if (!/^https:\/\//i.test(res.url)) continue;
          const key = normalizeUrl(res.url);
          if (seen.has(key)) continue;
          seen.add(key);

          let hostname = "Official source";
          try {
            hostname = new URL(res.url).hostname.replace(/^www\./, "");
          } catch {
            // keep default
          }

          out.push({
            id: `cat-${role.slug}-${topic.id}-${rIdx}`,
            title: res.title,
            url: res.url,
            format: res.type as ResourceFormat,
            cost: res.cost === "Free tier" ? "Free tier" : "Free",
            level,
            category,
            topics: topicTokens,
            whyBest: `Recommended for ${topic.title} (${role.shortTitle} track).`,
            source: hostname,
            quality: res.type === "docs" || res.type === "book" || res.type === "course" ? 8 : 7,
          });
        }
      }
    }
  }

  cachedPool = out;
  return out;
}

export function getResourceCategories(): string[] {
  const cats = new Set<string>(["All"]);
  for (const r of getAllCuratedResources()) cats.add(r.category);
  return [...cats];
}

export function searchResources(
  query: string,
  opts: ResourceFilterOptions = {},
): CuratedResource[] {
  const pool = getAllCuratedResources();
  const q = query.trim().toLowerCase();
  const qTokens = tokenize(q);

  const scored: Array<{ r: CuratedResource; score: number }> = [];
  for (const r of pool) {
    if (opts.cost === "free" && r.cost === "Paid") continue;
    if (opts.cost === "paid" && r.cost !== "Paid") continue;
    if (opts.format && opts.format !== "all" && r.format !== opts.format) continue;
    if (opts.level && opts.level !== "all" && r.level !== opts.level) continue;
    if (opts.category && opts.category !== "All" && r.category !== opts.category) continue;

    let score = r.quality;
    if (qTokens.length > 0) {
      const titleLower = r.title.toLowerCase();
      const topicsLower = r.topics.map((t) => t.toLowerCase());
      const hay = `${titleLower} ${r.category.toLowerCase()} ${topicsLower.join(" ")} ${r.source.toLowerCase()}`;
      let titleOrTopicHits = 0;

      // Boost exact multi-word phrase match (e.g. "system design")
      if (q.includes(" ") && `${titleLower} ${topicsLower.join(" ")}`.includes("system design") && q.includes("system design")) {
        score += 24;
        titleOrTopicHits += 2;
      }

      for (const tok of qTokens) {
        if (titleLower.includes(tok)) {
          score += 14;
          titleOrTopicHits += 1;
        } else if (topicsLower.some((t) => t === tok || (tok.length >= 3 && t.includes(tok)))) {
          score += 11;
          titleOrTopicHits += 1;
        } else if (hay.includes(tok)) {
          score += 5;
        }
      }
      if (titleOrTopicHits === 0) continue;
    }
    scored.push({ r, score });
  }

  scored.sort((a, b) => b.score - a.score || b.r.quality - a.r.quality);
  return scored.slice(0, opts.limit ?? 80).map((s) => s.r);
}

export type LearningStyle = "balanced" | "hands_on" | "reading" | "video" | "interview";
export type ResourceCostPref = "free_only" | "free_first" | "all";

export function getBestResourcesForTopic(
  topic: string,
  prefs: {
    costPref?: ResourceCostPref;
    preferredFormats?: ResourceFormat[];
    level?: "beginner" | "intermediate" | "experienced" | "switcher";
    learningStyle?: LearningStyle;
  } = {},
  limit = 4,
): CuratedResource[] {
  const pool = searchResources(topic, {
    cost: prefs.costPref === "free_only" ? "free" : "all",
    limit: 30,
  });

  const targetLevel: ResourceLevel | null =
    prefs.level === "beginner" || prefs.level === "switcher"
      ? "beginner"
      : prefs.level === "intermediate"
        ? "intermediate"
        : prefs.level === "experienced"
          ? "advanced"
          : null;

  const styleFormats: ResourceFormat[] =
    prefs.learningStyle === "hands_on"
      ? ["lab", "course", "docs"]
      : prefs.learningStyle === "reading"
        ? ["book", "docs", "guide", "spec"]
        : prefs.learningStyle === "video"
          ? ["video", "course"]
          : prefs.learningStyle === "interview"
            ? ["guide", "lab", "book"]
            : [];

  const desired = new Set<ResourceFormat>([...(prefs.preferredFormats ?? []), ...styleFormats]);

  const ranked = pool.map((r) => {
    let bonus = 0;
    if (prefs.costPref !== "all" && r.cost === "Free") bonus += 4;
    if (targetLevel && r.level === targetLevel) bonus += 3;
    if (desired.has(r.format)) bonus += 5;
    return { r, score: r.quality + bonus };
  });

  ranked.sort((a, b) => b.score - a.score);
  return ranked.slice(0, limit).map((x) => x.r);
}
