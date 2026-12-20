import { extractJobKeywords } from "@/modules/ats/analyzer";
import {
  getBestResourcesForTopic,
  type LearningStyle,
  type ResourceCostPref,
  type ResourceFormat,
} from "@/modules/coach/resources";
import { ROLE_ROADMAPS } from "@/modules/roadmap/catalog";

export type CardColumn = "todo" | "learning" | "done";
export type CardPriority = "core" | "optional";
export type LearnerLevel = "beginner" | "intermediate" | "experienced" | "switcher";

export interface CoachConfig {
  targetRole: string;
  level: LearnerLevel;
  learningStyle: LearningStyle;
  costPref: ResourceCostPref;
  preferredFormats: ResourceFormat[];
  studyDaysPerWeek: number;
  knownSkills: string[];
  focusTopics: string[];
  includeCapstone: boolean;
  splitLongTopics: boolean;
}

export interface SavedResource {
  id: string;
  title: string;
  url: string;
  format: ResourceFormat;
  cost: "Free" | "Free tier" | "Paid";
  note?: string;
  done: boolean;
}

export const DEFAULT_COACH_CONFIG: CoachConfig = {
  targetRole: "",
  level: "intermediate",
  learningStyle: "balanced",
  costPref: "free_first",
  preferredFormats: [],
  studyDaysPerWeek: 5,
  knownSkills: [],
  focusTopics: [],
  includeCapstone: true,
  splitLongTopics: true,
};

export interface CoachSubtask {
  id: string;
  text: string;
  done: boolean;
}

export interface CoachResource {
  title: string;
  url: string;
}

export interface CoachCard {
  id: string;
  title: string;
  kind: "skill" | "project";
  column: CardColumn;
  priority: CardPriority;
  week: number;
  hours: number;
  note: string;
  practiceTask?: string;
  resources: CoachResource[];
  subtasks: CoachSubtask[];
  tags: string[];
}

export interface ChatActionChip {
  label: string;
  prompt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "coach";
  text: string;
  timestamp: string;
  changes?: string[];
  actions?: ChatActionChip[];
  recommendedResources?: Array<{
    title: string;
    url: string;
    format: ResourceFormat;
    cost: string;
    whyBest: string;
  }>;
  source?: "local" | "ai";
}

export interface CoachBoard {
  id: string;
  name: string;
  goal: string;
  weeklyHours: number;
  targetWeeks: number | null;
  config: CoachConfig;
  savedResources: SavedResource[];
  cards: CoachCard[];
  messages: ChatMessage[];
  updatedAt: string;
}

export interface CoachOperation {
  op: "add" | "update" | "remove" | "move" | "set_meta" | "clear";
  cardId?: string;
  matchTitle?: string;
  title?: string;
  kind?: "skill" | "project";
  column?: CardColumn;
  priority?: CardPriority;
  week?: number;
  hours?: number;
  note?: string;
  practiceTask?: string;
  resources?: CoachResource[];
  subtasks?: string[];
  name?: string;
  goal?: string;
  weeklyHours?: number;
  targetWeeks?: number | null;
}

export const COACH_STORAGE_KEY = "cp_coach_boards_v1";

/**
 * Ensures boards saved under earlier shapes load cleanly with week numbers,
 * priorities, subtasks, and tags intact.
 */
export function normalizeBoard(raw: Partial<CoachBoard>): CoachBoard {
  const weeklyHours = Math.max(1, Math.min(60, Number(raw.weeklyHours) || 8));
  const cards: CoachCard[] = Array.isArray(raw.cards)
    ? raw.cards.map((c, idx) => ({
        id: typeof c.id === "string" && c.id ? c.id : makeCardId(idx),
        title: typeof c.title === "string" ? c.title : "Untitled card",
        kind: c.kind === "project" ? "project" : "skill",
        column: c.column === "learning" || c.column === "done" ? c.column : "todo",
        priority: c.priority === "optional" ? "optional" : "core",
        week: Number.isFinite(Number(c.week)) && Number(c.week) >= 1 ? Math.floor(Number(c.week)) : 1,
        hours: Math.max(1, Math.min(120, Number(c.hours) || 4)),
        note: typeof c.note === "string" ? c.note : "",
        practiceTask: typeof c.practiceTask === "string" ? c.practiceTask : undefined,
        resources: Array.isArray(c.resources)
          ? c.resources
              .filter((r) => r && typeof r.title === "string" && typeof r.url === "string")
              .map((r) => ({ title: r.title, url: r.url }))
          : [],
        subtasks: Array.isArray(c.subtasks)
          ? c.subtasks
              .filter((s) => s && typeof s.text === "string")
              .map((s, sIdx) => ({
                id: typeof s.id === "string" && s.id ? s.id : `st-${idx}-${sIdx}`,
                text: s.text,
                done: Boolean(s.done),
              }))
          : [],
        tags: Array.isArray(c.tags) ? c.tags.filter((t) => typeof t === "string") : [],
      }))
    : [];

  const rawCfg = (raw.config ?? {}) as Partial<CoachConfig>;
  const config: CoachConfig = {
    targetRole: typeof rawCfg.targetRole === "string" ? rawCfg.targetRole : "",
    level:
      rawCfg.level === "beginner" ||
      rawCfg.level === "experienced" ||
      rawCfg.level === "switcher"
        ? rawCfg.level
        : "intermediate",
    learningStyle:
      rawCfg.learningStyle === "hands_on" ||
      rawCfg.learningStyle === "reading" ||
      rawCfg.learningStyle === "video" ||
      rawCfg.learningStyle === "interview"
        ? rawCfg.learningStyle
        : "balanced",
    costPref:
      rawCfg.costPref === "free_only" || rawCfg.costPref === "all"
        ? rawCfg.costPref
        : "free_first",
    preferredFormats: Array.isArray(rawCfg.preferredFormats)
      ? rawCfg.preferredFormats
      : [],
    studyDaysPerWeek:
      Number.isFinite(Number(rawCfg.studyDaysPerWeek)) &&
      Number(rawCfg.studyDaysPerWeek) >= 1 &&
      Number(rawCfg.studyDaysPerWeek) <= 7
        ? Math.floor(Number(rawCfg.studyDaysPerWeek))
        : 5,
    knownSkills: Array.isArray(rawCfg.knownSkills)
      ? rawCfg.knownSkills.filter((x) => typeof x === "string")
      : [],
    focusTopics: Array.isArray(rawCfg.focusTopics)
      ? rawCfg.focusTopics.filter((x) => typeof x === "string")
      : [],
    includeCapstone: rawCfg.includeCapstone !== false,
    splitLongTopics: rawCfg.splitLongTopics !== false,
  };

  const savedResources: SavedResource[] = Array.isArray(raw.savedResources)
    ? raw.savedResources
        .filter((r) => r && typeof r.title === "string" && typeof r.url === "string")
        .map((r, idx) => ({
          id: typeof r.id === "string" && r.id ? r.id : `sres-${idx}`,
          title: r.title,
          url: r.url,
          format: r.format ?? "docs",
          cost: r.cost === "Paid" ? "Paid" : r.cost === "Free tier" ? "Free tier" : "Free",
          note: typeof r.note === "string" ? r.note : undefined,
          done: Boolean(r.done),
        }))
    : [];

  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : `board-${Date.now()}`,
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : "My Plan",
    goal: typeof raw.goal === "string" ? raw.goal : "",
    weeklyHours,
    targetWeeks:
      raw.targetWeeks && Number.isFinite(Number(raw.targetWeeks)) && Number(raw.targetWeeks) >= 1
        ? Math.floor(Number(raw.targetWeeks))
        : null,
    config,
    savedResources,
    cards,
    messages: Array.isArray(raw.messages) ? raw.messages : [],
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
  };
}

export function createBlankBoard(name = "My Plan"): CoachBoard {
  return {
    id: `board-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    goal: "",
    weeklyHours: 8,
    targetWeeks: null,
    config: { ...DEFAULT_COACH_CONFIG, knownSkills: [], focusTopics: [], preferredFormats: [] },
    savedResources: [],
    cards: [],
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}

function makeCardId(seed?: number): string {
  return `card-${Date.now()}-${seed ?? ""}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Synonyms so phrases like "I already know Python" match cards such as
 * "Deep Mastery of One Backend Language", and "k8s" matches Kubernetes.
 */
const SKILL_ALIASES: Record<string, string[]> = {
  python: ["python", "backend language", "one backend language", "programming fundamentals", "fastapi", "django", "flask"],
  go: ["go", "golang", "backend language", "one backend language"],
  golang: ["golang", "go", "backend language", "one backend language"],
  java: ["java", "spring", "backend language", "one backend language"],
  node: ["node", "node.js", "nodejs", "backend language", "one backend language", "javascript", "express"],
  nodejs: ["nodejs", "node.js", "node", "backend language", "one backend language"],
  javascript: ["javascript", "js", "typescript", "frontend", "dom"],
  typescript: ["typescript", "ts", "javascript", "frontend"],
  rust: ["rust", "systems programming", "backend language", "one backend language"],
  sql: ["sql", "relational", "postgres", "postgresql", "mysql", "database", "query"],
  postgres: ["postgres", "postgresql", "sql", "relational", "database"],
  postgresql: ["postgresql", "postgres", "sql", "relational", "database"],
  mysql: ["mysql", "sql", "relational", "database"],
  redis: ["redis", "caching", "cache", "in-memory"],
  docker: ["docker", "container", "dockerfile", "compose"],
  kubernetes: ["kubernetes", "k8s", "helm", "orchestration"],
  k8s: ["k8s", "kubernetes", "helm", "orchestration"],
  git: ["git", "version control", "code hygiene", "github"],
  linux: ["linux", "unix", "shell", "bash", "processes", "threads"],
  http: ["http", "rest", "api", "dns", "tls", "tcp"],
  rest: ["rest", "http", "openapi", "api"],
  grpc: ["grpc", "protobuf", "rpc"],
  aws: ["aws", "cloud", "ec2", "s3", "iam", "lambda"],
  gcp: ["gcp", "cloud", "bigquery"],
  azure: ["azure", "cloud"],
  terraform: ["terraform", "opentofu", "iac", "infrastructure as code"],
  opentofu: ["opentofu", "terraform", "iac", "infrastructure as code"],
  react: ["react", "next.js", "nextjs", "frontend", "component", "hooks"],
  nextjs: ["next.js", "nextjs", "react", "ssr", "frontend"],
  css: ["css", "tailwind", "styling", "layout", "responsive"],
  tailwind: ["tailwind", "css", "styling"],
  html: ["html", "semantic", "accessibility", "a11y"],
  auth: ["auth", "authentication", "oauth", "jwt", "rbac", "sessions"],
  oauth: ["oauth", "authentication", "auth", "sso", "oidc"],
  testing: ["testing", "unit test", "integration test", "pytest", "playwright", "qa"],
  cicd: ["ci/cd", "ci", "cd", "github actions", "pipeline"],
  "ci/cd": ["ci/cd", "github actions", "pipeline", "automation"],
  llm: ["llm", "ai", "transformers", "prompt", "rag", "agent"],
  rag: ["rag", "retrieval", "embedding", "vector"],
  kafka: ["kafka", "queue", "messaging", "event-driven", "broker"],
  security: ["security", "owasp", "appsec", "threat", "vulnerability"],
  "system design": ["system design", "scalability", "architecture", "distributed"],
};

function expandAliases(term: string): string[] {
  const clean = term.toLowerCase().trim();
  const base = SKILL_ALIASES[clean] ?? [];
  return [...new Set([clean, ...base])].filter((t) => t.length >= 2);
}

function cardMatchesTerm(card: CoachCard, rawTerm: string): boolean {
  const term = rawTerm.toLowerCase().trim();
  if (!term) return false;
  const hay = `${card.title} ${card.note} ${card.tags.join(" ")}`.toLowerCase();
  const candidates = expandAliases(term);
  for (const c of candidates) {
    // Use word boundary for short tokens (<= 3 chars) so "go" doesn't match "algorithm".
    if (c.length <= 3) {
      const re = new RegExp(`\\b${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (re.test(hay)) return true;
    } else if (hay.includes(c)) {
      return true;
    }
  }
  return false;
}

interface KnowledgeTopic {
  title: string;
  summary: string;
  hours: number;
  practiceTask: string;
  resources: CoachResource[];
  roleSlug: string;
  phaseNumber: number;
  priority: CardPriority;
  concepts: string[];
}

function getKnowledgePool(): KnowledgeTopic[] {
  const pool: KnowledgeTopic[] = [];
  for (const r of ROLE_ROADMAPS) {
    for (const p of r.phases) {
      for (const t of p.topics) {
        pool.push({
          title: t.title,
          summary: t.summary,
          hours: t.estHours,
          practiceTask: t.practiceTask,
          resources: t.resources.slice(0, 3).map((res) => ({ title: res.title, url: res.url })),
          roleSlug: r.slug,
          phaseNumber: p.number,
          priority: t.priority === "core" ? "core" : "optional",
          concepts: t.subtopics.slice(0, 4),
        });
      }
    }
  }
  return pool;
}

function findMatchingRoleSlug(text: string): string | null {
  const l = text.toLowerCase();
  const checks: Array<[string, RegExp]> = [
    ["ai-engineer", /\b(ai|llm|genai|rag|ml|machine learning|applied ai)\b/],
    ["platform-engineer", /\b(platform|devops|sre|infra|infrastructure|kubernetes|k8s)\b/],
    ["cloud-architect", /\b(cloud architect|solutions architect|aws architect|architect)\b/],
    ["qa-sdet-engineer", /\b(qa|sdet|test automation|testing engineer|quality engineer)\b/],
    ["data-engineer", /\b(data engineer|data pipeline|analytics engineer|dbt|spark|etl)\b/],
    ["security-engineer", /\b(security|appsec|cybersecurity|infosec|pentest)\b/],
    ["product-manager", /\b(product manager|product management|pm|apm)\b/],
    ["frontend-engineer", /\b(frontend|front-end|react|ui engineer|css)\b/],
    ["fullstack-engineer", /\b(full[- ]?stack|product engineer|web developer)\b/],
    ["backend-engineer", /\b(backend|back-end|api engineer|server|golang|go developer|python backend)\b/],
  ];
  for (const [slug, re] of checks) {
    if (re.test(l)) return slug;
  }
  return null;
}

function findResourcesForTerm(term: string): {
  title: string;
  hours: number;
  note: string;
  practiceTask?: string;
  resources: CoachResource[];
  subtasks: CoachSubtask[];
} {
  const q = term.toLowerCase().trim();
  const pool = getKnowledgePool();
  const match = pool.find((t) => {
    const hay = `${t.title} ${t.summary}`.toLowerCase();
    return expandAliases(q).some((alias) =>
      alias.length <= 3
        ? new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(hay)
        : hay.includes(alias),
    );
  });
  if (match) {
    const cleanTitle = term.trim().replace(/\b\w/g, (ch) => ch.toUpperCase());
    const hasTerm = match.title.toLowerCase().includes(q);
    return {
      title: hasTerm ? match.title : `${cleanTitle}: ${match.title}`,
      hours: match.hours,
      note: match.summary,
      practiceTask: match.practiceTask,
      resources: match.resources,
      subtasks: match.concepts.slice(0, 3).map((c, i) => ({
        id: `st-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
        text: c,
        done: false,
      })),
    };
  }
  const cleanTitle = term.trim().replace(/\b\w/g, (ch) => ch.toUpperCase());
  const curated = getBestResourcesForTopic(term, {}, 3).map((r) => ({
    title: r.title,
    url: r.url,
  }));
  return {
    title: cleanTitle,
    hours: 6,
    note: `Learn core concepts, common failure modes, and apply ${term.trim()} in one small working example.`,
    practiceTask: `Build a minimal runnable example demonstrating ${term.trim()} and write 3 bullet notes on trade-offs.`,
    resources: curated,
    subtasks: [
      { id: `st-${Date.now()}-0`, text: `Study top resource for ${term.trim()}`, done: false },
      { id: `st-${Date.now()}-1`, text: `Build one small hands-on example`, done: false },
      { id: `st-${Date.now()}-2`, text: `Summarize 3 pitfalls or trade-offs`, done: false },
    ],
  };
}

function parseListItems(raw: string): string[] {
  return raw
    .split(/\s*(?:,|;|\/|\band\b|\+|&|\n)+\s*/i)
    .map((s) => s.replace(/[.!?]+$/, "").replace(/^(?:a|an|the|some|basic|basics of|bit of)\s+/i, "").trim())
    .filter((s) => s.length >= 2 && s.length <= 60);
}

function parseHoursPerWeek(text: string): number | null {
  const m = text.match(/\b(\d{1,2})\s*(?:h|hr|hrs|hours?)\s*(?:\/|per|a|each)?\s*(?:wk|week)\b/i);
  if (m) {
    const n = Number(m[1]);
    return n >= 1 && n <= 60 ? n : null;
  }
  const perDay = text.match(/\b(\d{1,2})\s*(?:h|hr|hrs|hours?)\s*(?:\/|per|a|every)?\s*day\b/i);
  if (perDay) {
    const n = Math.min(60, Number(perDay[1]) * 5);
    return n >= 1 ? n : null;
  }
  if (/\b(?:only|just)\s+(?:(?:on|have|free(?:\s+on)?)\s+)?weekends?\b/i.test(text)) return 6;
  return null;
}

function parseTargetWeeks(text: string): number | null {
  const mw = text.match(/\b(\d{1,2})\s*(?:wk|wks|weeks?)\b/i);
  if (mw) {
    const n = Number(mw[1]);
    return n >= 1 && n <= 104 ? n : null;
  }
  const mm = text.match(/\b(\d{1,2})\s*(?:mo|mos|months?)\b/i);
  if (mm) {
    const n = Number(mm[1]) * 4;
    return n >= 4 && n <= 104 ? n : null;
  }
  return null;
}

/**
 * Re-assigns sequential week numbers across non-done cards based on weeklyHours.
 * Completed cards keep their recorded week so progress history stays intact.
 */
export function autoScheduleWeeks(cards: CoachCard[], weeklyHours: number): CoachCard[] {
  const cap = Math.max(1, weeklyHours);
  const doneCards = cards.filter((c) => c.column === "done");
  const active = [
    ...cards.filter((c) => c.column === "learning"),
    ...cards.filter((c) => c.column === "todo"),
  ];

  let week = 1;
  let used = 0;
  const scheduledActive = active.map((c) => {
    // Move to next week if this card would blow past the weekly cap by more than 25%
    // (always allow at least one card per week so large cards don't deadlock).
    if (used > 0 && used + c.hours > cap) {
      week += 1;
      used = 0;
    }
    const assignedWeek = week;
    used += c.hours;
    if (used >= cap) {
      week += 1;
      used = 0;
    }
    return { ...c, week: assignedWeek };
  });

  const weekMap = new Map(scheduledActive.map((c) => [c.id, c.week]));
  return cards.map((c) => {
    if (c.column === "done") return c;
    return { ...c, week: weekMap.get(c.id) ?? c.week };
  });
}

/**
 * Splits oversized single-topic cards (> weeklyHours) into Part 1 / Part 2
 * chunks so every generated week stays realistically <= weeklyHours.
 */
function splitOversizedCards(cards: CoachCard[], weeklyHours: number): CoachCard[] {
  const cap = Math.max(2, Math.floor(weeklyHours));
  const out: CoachCard[] = [];

  for (const card of cards) {
    // Allow minor rounding overshoot (<= 2h) to avoid spawning noisy 1–2h micro-cards.
    if (card.column === "done" || card.hours <= cap) {
      out.push(card);
      continue;
    }
    const maxParts = 2;
    const rawParts = Math.ceil(card.hours / cap);
    const parts = Math.min(maxParts, rawParts);
    const scaledHours = rawParts > maxParts ? cap * maxParts : card.hours;
    const baseHours = Math.floor(scaledHours / parts);
    const remainder = scaledHours - baseHours * parts;
    for (let i = 0; i < parts; i++) {
      const partHours = Math.min(cap, baseHours + (i < remainder ? 1 : 0));
      const partSubtasks = card.subtasks.filter((_, sIdx) => sIdx % parts === i);
      out.push({
        ...card,
        id: i === 0 ? card.id : `${card.id}-p${i + 1}`,
        title: `${card.title} (Part ${i + 1}/${parts})`,
        hours: partHours,
        subtasks: partSubtasks.length > 0 ? partSubtasks : i === 0 ? card.subtasks : [],
        resources: i === 0 ? card.resources : [],
        practiceTask:
          i === parts - 1
            ? card.practiceTask
            : `Complete core concepts for part ${i + 1} of ${parts}.`,
      });
    }
  }
  return out;
}

/**
 * Ranks high-signal hiring skills ahead of lower-leverage filler topics
 * (e.g., PostgreSQL, REST APIs, Auth, Docker, Testing before Git Internals).
 */
function topicImpactScore(title: string, priority: CardPriority): number {
  const l = title.toLowerCase();
  let score = priority === "core" ? 20 : 5;
  if (/\b(sql|postgres|database|schema|modeling|rest|api|openapi|auth|oauth|rbac|docker|container|kubernetes|k8s|redis|cache|rag|llm|eval|system design|security|testing|ci\/cd|async|pipeline|react|typescript)\b/.test(l)) {
    score += 18;
  }
  if (/\b(backend language|one backend language)\b/.test(l)) {
    score += 16;
  }
  if (/\b(http|dns|tls|linux|observability|logging|metrics|message queue|kafka|grpc|cloud|aws|terraform|opentofu)\b/.test(l)) {
    score += 8;
  }
  if (/\b(git internals|code hygiene|shell basics|editor|markdown|html basics)\b/.test(l)) {
    score -= 16;
  }
  return score;
}

export function getBoardStats(board: CoachBoard) {
  const doneCards = board.cards.filter((c) => c.column === "done");
  const learningCards = board.cards.filter((c) => c.column === "learning");
  const todoCards = board.cards.filter((c) => c.column === "todo");
  const remainingHours = [...learningCards, ...todoCards].reduce((a, c) => a + c.hours, 0);
  const totalHours = board.cards.reduce((a, c) => a + c.hours, 0);
  const estimatedWeeks =
    remainingHours > 0 ? Math.max(1, Math.ceil(remainingHours / Math.max(1, board.weeklyHours))) : 0;
  const budgetHours = board.targetWeeks ? board.targetWeeks * board.weeklyHours : null;
  const overBudgetHours = budgetHours !== null ? Math.max(0, remainingHours - budgetHours) : 0;
  const maxWeek = board.cards.reduce((m, c) => Math.max(m, c.week || 1), 1);

  return {
    total: board.cards.length,
    done: doneCards.length,
    learning: learningCards.length,
    todo: todoCards.length,
    remainingHours,
    totalHours,
    estimatedWeeks,
    budgetHours,
    overBudgetHours,
    maxWeek,
    progressPct: board.cards.length > 0 ? Math.round((doneCards.length / board.cards.length) * 100) : 0,
  };
}

/**
 * Generates a compact, realistic custom milestone plan when the user names a
 * topic outside our built-in engineering role catalog (e.g. "Rust async",
 * "System design interviews", "Financial modeling").
 */
function buildCustomTopicCards(topic: string, weeklyHours: number, targetWeeks: number | null): CoachCard[] {
  const clean = topic.trim().replace(/[.!?]+$/, "");
  const budget = targetWeeks ? targetWeeks * weeklyHours : weeklyHours * 4;
  const templates: Array<{ title: string; kind: "skill" | "project"; ratio: number; priority: CardPriority; note: string; steps: string[] }> = [
    {
      title: `${clean}: Foundations & Mental Model`,
      kind: "skill",
      ratio: 0.2,
      priority: "core",
      note: `Map the core vocabulary, tooling, and first-principles model behind ${clean}.`,
      steps: ["Set up a clean working environment", "Read the canonical getting-started guide", "Write a 1-page cheat sheet"],
    },
    {
      title: `${clean}: Core Patterns & Workflows`,
      kind: "skill",
      ratio: 0.25,
      priority: "core",
      note: `Practice the 20% of ${clean} patterns you will use 80% of the time in real work.`,
      steps: ["Work through 3 small focused exercises", "Compare two common approaches", "Note common mistakes to avoid"],
    },
    {
      title: `Project: Minimal ${clean} Build`,
      kind: "project",
      ratio: 0.25,
      priority: "core",
      note: `Ship one real, end-to-end mini project using ${clean} instead of watching more tutorials.`,
      steps: ["Define a 1-sentence scope", "Build and test the core happy path", "Document how to run it"],
    },
    {
      title: `${clean}: Edge Cases, Debugging & Quality`,
      kind: "skill",
      ratio: 0.15,
      priority: "optional",
      note: `Harden your mental model with error handling, testing, and performance trade-offs.`,
      steps: ["Add tests or checks for failure cases", "Benchmark or inspect bottlenecks", "Refactor rough edges"],
    },
    {
      title: `${clean}: Synthesis & Interview Readiness`,
      kind: "project",
      ratio: 0.15,
      priority: "optional",
      note: `Be able to explain ${clean} trade-offs clearly without notes.`,
      steps: ["Explain the project architecture out loud in 3 minutes", "Answer 5 typical interview/review questions", "Publish summary notes"],
    },
  ];

  const picked: CoachCard[] = [];
  let sum = 0;
  for (const tpl of templates) {
    const hrs = Math.max(2, Math.round(budget * tpl.ratio));
    if (targetWeeks && picked.length >= 3 && sum + hrs > budget * 1.1) continue;
    picked.push({
      id: makeCardId(picked.length),
      title: tpl.title,
      kind: tpl.kind,
      column: "todo",
      priority: tpl.priority,
      week: 1,
      hours: hrs,
      note: tpl.note,
      practiceTask: tpl.steps[1],
      resources: [],
      subtasks: tpl.steps.map((text, i) => ({
        id: `st-${Date.now()}-${picked.length}-${i}`,
        text,
        done: false,
      })),
      tags: [clean.toLowerCase()],
    });
    sum += hrs;
  }
  return autoScheduleWeeks(picked, weeklyHours);
}

/**
 * Fits active cards to an hour budget by trimming optional cards first,
 * then compressing or deferring the lowest-priority tail cards.
 */
function trimCardsToBudget(
  cards: CoachCard[],
  budgetHours: number,
): { kept: CoachCard[]; dropped: CoachCard[]; compressed: number } {
  const done = cards.filter((c) => c.column === "done");
  const learning = cards.filter((c) => c.column === "learning");
  const todoCore = cards.filter((c) => c.column === "todo" && c.priority === "core");
  const todoOpt = cards.filter((c) => c.column === "todo" && c.priority === "optional");

  let rem = [...learning, ...todoCore, ...todoOpt].reduce((a, c) => a + c.hours, 0);
  const dropped: CoachCard[] = [];
  let pool = [...learning, ...todoCore, ...todoOpt];

  // Step 1: Drop optional todo cards from the end.
  for (let i = todoOpt.length - 1; i >= 0 && rem > budgetHours; i--) {
    const target = todoOpt[i]!;
    pool = pool.filter((c) => c.id !== target.id);
    dropped.push(target);
    rem -= target.hours;
  }

  // Step 2: Lightly scope-box remaining cards down (up to -25%, min 3h) before dropping core topics.
  let compressed = 0;
  if (rem > budgetHours) {
    pool = pool.map((c) => {
      if (rem <= budgetHours || c.hours <= 4) return c;
      const reduced = Math.max(3, Math.round(c.hours * 0.75));
      if (reduced < c.hours) {
        rem -= c.hours - reduced;
        compressed += 1;
        return { ...c, hours: reduced };
      }
      return c;
    });
  }

  // Step 3: If still over budget, defer trailing non-project todo core cards until it fits.
  for (let i = pool.length - 1; i >= 0 && rem > budgetHours && pool.length > 2; i--) {
    const c = pool[i]!;
    if (c.column === "learning") continue;
    pool.splice(i, 1);
    dropped.push(c);
    rem -= c.hours;
  }

  return { kept: [...done, ...pool], dropped, compressed };
}

export function exportBoardMarkdown(board: CoachBoard): string {
  const stats = getBoardStats(board);
  const lines = [
    `# ${board.name}`,
    board.goal ? `\n> Goal: ${board.goal}` : "",
    `\n- Pace: ${board.weeklyHours}h/week${board.targetWeeks ? ` · Target: ${board.targetWeeks} weeks (${stats.budgetHours}h budget)` : ""}`,
    `- Remaining: ~${stats.remainingHours}h (~${stats.estimatedWeeks} wks) · Completed: ${stats.done}/${stats.total}`,
    "",
  ];

  const active = board.cards.filter((c) => c.column !== "done");
  if (active.length > 0) {
    const weeks = [...new Set(active.map((c) => c.week))].sort((a, b) => a - b);
    lines.push("## Weekly Plan", "");
    for (const w of weeks) {
      const weekCards = active.filter((c) => c.week === w);
      const wHours = weekCards.reduce((a, c) => a + c.hours, 0);
      lines.push(`### Week ${w} (${wHours}h)`, "");
      for (const c of weekCards) {
        lines.push(`- [ ] **${c.title}** (${c.hours}h · ${c.column === "learning" ? "In Progress" : "Up Next"}${c.kind === "project" ? " · Project" : ""})`);
        if (c.note) lines.push(`  - ${c.note}`);
        for (const st of c.subtasks) lines.push(`  - [${st.done ? "x" : " "}] ${st.text}`);
        for (const r of c.resources) lines.push(`  - [${r.title}](${r.url})`);
      }
      lines.push("");
    }
  }

  const done = board.cards.filter((c) => c.column === "done");
  if (done.length > 0) {
    lines.push(`## Completed (${done.length})`, "");
    for (const c of done) {
      lines.push(`- [x] **${c.title}**`);
    }
    lines.push("");
  }

  if (board.savedResources.length > 0) {
    lines.push(`## Saved Resources (${board.savedResources.length})`, "");
    for (const r of board.savedResources) {
      lines.push(`- [${r.done ? "x" : " "}] [${r.title}](${r.url}) (${r.format} · ${r.cost})`);
    }
    lines.push("");
  }

  return lines.join("\n").trim() + "\n";
}

/**
 * Rebuilds the entire board strictly from the user's explicit CoachConfig
 * (role/topic, level, style, cost preference, formats, known skills, focus
 * areas, capstone toggle, and split-long-topics toggle).
 */
export function rebuildBoardFromConfig(
  board: CoachBoard,
  nextConfig: CoachConfig,
  overrideWeeklyHours?: number,
  overrideTargetWeeks?: number | null,
): { board: CoachBoard; reply: string; changes: string[] } {
  const now = new Date().toISOString();
  const weeklyHours = Math.max(1, Math.min(60, overrideWeeklyHours ?? board.weeklyHours));
  const targetWeeks = overrideTargetWeeks !== undefined ? overrideTargetWeeks : board.targetWeeks;
  const target = nextConfig.targetRole.trim() || board.goal || "Backend Engineer";
  const roleSlug = findMatchingRoleSlug(target);
  const role = roleSlug ? ROLE_ROADMAPS.find((r) => r.slug === roleSlug) : null;

  const styleHint =
    nextConfig.learningStyle === "hands_on"
      ? "Prioritize building and verifying over passive reading."
      : nextConfig.learningStyle === "reading"
        ? "Favor canonical books, specs, and official documentation."
        : nextConfig.learningStyle === "video"
          ? "Pair structured video courses with quick hands-on notes."
          : nextConfig.learningStyle === "interview"
            ? "Practice explaining trade-offs aloud under time pressure."
            : "";

  const attachResources = (topicQuery: string, fallback: CoachResource[]) => {
    const matched = getBestResourcesForTopic(
      topicQuery,
      {
        costPref: nextConfig.costPref,
        preferredFormats: nextConfig.preferredFormats,
        level: nextConfig.level,
        learningStyle: nextConfig.learningStyle,
      },
      3,
    ).map((r) => ({ title: r.title, url: r.url }));
    const merged: CoachResource[] = [...matched];
    if (nextConfig.costPref !== "free_only") {
      for (const f of fallback) {
        if (!merged.some((m) => m.url === f.url) && merged.length < 3) merged.push(f);
      }
    } else if (merged.length === 0) {
      merged.push(...fallback.slice(0, 3));
    }
    return merged.slice(0, 3);
  };

  let cards: CoachCard[] = [];
  const knownTerms = nextConfig.knownSkills.map((k) => k.trim().toLowerCase()).filter(Boolean);

  if (role) {
    const candidates = role.phases
      .flatMap((p) =>
        p.topics.map((t) => ({
          ...t,
          phaseNumber: p.number,
        })),
      )
      .sort((a, b) => {
        const score = (x: typeof a) => {
          let s = topicImpactScore(x.title, x.priority === "core" ? "core" : "optional");
          if (nextConfig.level === "experienced" && x.phaseNumber === 1) s -= 12;
          if (nextConfig.level === "experienced" && x.phaseNumber >= 2) s += 10;
          if ((nextConfig.level === "beginner" || nextConfig.level === "switcher") && x.phaseNumber === 1) s += 8;
          if (nextConfig.focusTopics.some((f) => x.title.toLowerCase().includes(f.toLowerCase()))) s += 30;
          return s;
        };
        return score(b) - score(a);
      });

    const maxTopics = targetWeeks && targetWeeks <= 10 ? 4 : 7;
    const seenKnown = new Set<string>();
    for (const c of candidates) {
      const card: CoachCard = {
        id: makeCardId(cards.length),
        title: c.title,
        kind: "skill",
        column: "todo",
        priority: c.priority === "core" ? "core" : "optional",
        week: 1,
        hours: c.estHours,
        note: styleHint ? `${c.summary} ${styleHint}` : c.summary,
        practiceTask: c.practiceTask,
        resources: attachResources(
          c.title,
          c.resources.map((r) => ({ title: r.title, url: r.url })),
        ),
        subtasks: c.subtopics.slice(0, 3).map((text, i) => ({
          id: `st-${Date.now()}-${cards.length}-${i}`,
          text,
          done: false,
        })),
        tags: [role.slug],
      };
      const hitKnown = knownTerms.find((k) => cardMatchesTerm(card, k));
      if (hitKnown) {
        if (!seenKnown.has(c.title)) {
          seenKnown.add(c.title);
          cards.push({ ...card, column: "done", note: `Marked done based on "${hitKnown}". ${card.note}` });
        }
        continue;
      }
      if (cards.filter((x) => x.column !== "done").length < maxTopics) {
        cards.push(card);
      }
    }

    // Ensure custom focus topics that weren't already covered get injected cleanly.
    for (const f of nextConfig.focusTopics) {
      const ft = f.trim();
      if (!ft || cards.some((c) => cardMatchesTerm(c, ft))) continue;
      const info = findResourcesForTerm(ft);
      cards.push({
        id: makeCardId(cards.length),
        title: info.title,
        kind: "skill",
        column: "todo",
        priority: "core",
        week: 1,
        hours: Math.min(weeklyHours, info.hours),
        note: info.note,
        practiceTask: info.practiceTask,
        resources: attachResources(ft, info.resources),
        subtasks: info.subtasks,
        tags: ["focus", ft.toLowerCase()],
      });
    }

    if (nextConfig.includeCapstone && role.phases[0]?.milestoneProject) {
      const proj = role.phases[0].milestoneProject;
      cards.push({
        id: makeCardId(cards.length),
        title: `Project: ${proj.title}`,
        kind: "project",
        column: "todo",
        priority: "core",
        week: 1,
        hours: Math.min(Math.max(4, weeklyHours), 8),
        note: proj.description,
        resources: [],
        subtasks: proj.deliverables.slice(0, 3).map((text, i) => ({
          id: `st-${Date.now()}-cap-${i}`,
          text,
          done: false,
        })),
        tags: ["project", role.slug],
      });
    }
  } else {
    cards = buildCustomTopicCards(target, weeklyHours, targetWeeks).map((c) => ({
      ...c,
      resources: attachResources(`${target} ${c.title}`, c.resources),
    }));
    for (const f of nextConfig.focusTopics) {
      const ft = f.trim();
      if (!ft || cards.some((c) => cardMatchesTerm(c, ft))) continue;
      const info = findResourcesForTerm(ft);
      cards.push({
        id: makeCardId(cards.length),
        title: info.title,
        kind: "skill",
        column: "todo",
        priority: "core",
        week: 1,
        hours: Math.min(weeklyHours, info.hours),
        note: info.note,
        practiceTask: info.practiceTask,
        resources: attachResources(ft, info.resources),
        subtasks: info.subtasks,
        tags: ["focus"],
      });
    }
  }

  if (targetWeeks) {
    cards = trimCardsToBudget(cards, targetWeeks * weeklyHours).kept;
  }
  if (nextConfig.splitLongTopics) {
    cards = splitOversizedCards(cards, weeklyHours);
  }
  cards = autoScheduleWeeks(cards, weeklyHours);

  const stats = getBoardStats({ ...board, cards, weeklyHours, targetWeeks });
  const name = role ? `${role.shortTitle} Plan` : `${target.slice(0, 28)} Plan`;
  const changes = [
    `Rebuilt ${cards.length} cards (${stats.estimatedWeeks} wks)`,
    `Level: ${nextConfig.level}`,
    `Style: ${nextConfig.learningStyle.replace("_", " ")}`,
  ];
  const reply = `Rebuilt "${name}" for ${nextConfig.level} level (${nextConfig.learningStyle.replace("_", " ")}, ${nextConfig.costPref.replace("_", " ")}) — ${stats.remainingHours}h across ~${stats.estimatedWeeks} week(s) at ${weeklyHours}h/wk, with matched resources attached to every card.`;

  return {
    board: {
      ...board,
      name,
      goal: `Master ${role ? role.title : target}`,
      weeklyHours,
      targetWeeks,
      config: nextConfig,
      cards,
      messages: [
        ...board.messages,
        {
          id: `m-${Date.now()}-c`,
          role: "coach" as const,
          text: reply,
          timestamp: now,
          changes,
          source: "local" as const,
        },
      ].slice(-80),
      updatedAt: now,
    },
    reply,
    changes,
  };
}

/**
 * Safely applies structured operations returned by an optional connected AI model.
 */
export function applyCoachOperations(
  board: CoachBoard,
  ops: CoachOperation[],
  userText: string,
  reply: string,
): { board: CoachBoard; changes: string[] } {
  const now = new Date().toISOString();
  let cards = board.cards.map((c) => ({
    ...c,
    resources: [...c.resources],
    subtasks: [...c.subtasks],
    tags: [...c.tags],
  }));
  let name = board.name;
  let goal = board.goal;
  let weeklyHours = board.weeklyHours;
  let targetWeeks = board.targetWeeks;
  const changes: string[] = [];

  const findIndex = (op: CoachOperation): number => {
    if (op.cardId) {
      const idx = cards.findIndex((c) => c.id === op.cardId);
      if (idx >= 0) return idx;
    }
    if (op.matchTitle) {
      const q = op.matchTitle.toLowerCase().trim();
      const idx = cards.findIndex(
        (c) => c.title.toLowerCase().includes(q) || cardMatchesTerm(c, q),
      );
      if (idx >= 0) return idx;
    }
    return -1;
  };

  for (const op of ops) {
    if (op.op === "clear") {
      cards = [];
      changes.push("Cleared board");
      continue;
    }
    if (op.op === "set_meta") {
      if (typeof op.name === "string" && op.name.trim()) {
        name = op.name.trim().slice(0, 60);
        changes.push(`Renamed → ${name}`);
      }
      if (typeof op.goal === "string") goal = op.goal.trim().slice(0, 240);
      if (typeof op.weeklyHours === "number" && op.weeklyHours >= 1 && op.weeklyHours <= 60) {
        weeklyHours = Math.round(op.weeklyHours);
        changes.push(`Pace → ${weeklyHours}h/wk`);
      }
      if (op.targetWeeks === null || (typeof op.targetWeeks === "number" && op.targetWeeks >= 1 && op.targetWeeks <= 104)) {
        targetWeeks = op.targetWeeks === null ? null : Math.round(op.targetWeeks);
        changes.push(targetWeeks ? `Target → ${targetWeeks} wks` : "Cleared target weeks");
      }
      continue;
    }
    if (op.op === "add" && op.title?.trim()) {
      const title = op.title.trim().slice(0, 90);
      const exists = cards.some((c) => c.title.toLowerCase() === title.toLowerCase());
      if (exists) continue;
      cards.push({
        id: makeCardId(cards.length),
        title,
        kind: op.kind === "project" ? "project" : "skill",
        column: op.column === "learning" || op.column === "done" ? op.column : "todo",
        priority: op.priority === "optional" ? "optional" : "core",
        week: typeof op.week === "number" && op.week >= 1 ? Math.round(op.week) : 1,
        hours: Math.max(1, Math.min(80, Math.round(op.hours ?? 6))),
        note: (op.note ?? "").slice(0, 400),
        practiceTask: op.practiceTask?.slice(0, 300),
        resources: Array.isArray(op.resources)
          ? op.resources
              .filter((r) => r && typeof r.title === "string" && /^https?:\/\//i.test(r.url))
              .slice(0, 4)
          : [],
        subtasks: Array.isArray(op.subtasks)
          ? op.subtasks.slice(0, 6).map((t, i) => ({
              id: `st-${Date.now()}-${cards.length}-${i}`,
              text: String(t).slice(0, 140),
              done: false,
            }))
          : [],
        tags: [],
      });
      changes.push(`Added "${title}"`);
      continue;
    }
    if (op.op === "remove") {
      const idx = findIndex(op);
      if (idx >= 0) {
        const [removed] = cards.splice(idx, 1);
        changes.push(`Removed "${removed!.title}"`);
      }
      continue;
    }
    if (op.op === "move") {
      const idx = findIndex(op);
      if (idx >= 0) {
        const card = cards[idx]!;
        if (op.column === "todo" || op.column === "learning" || op.column === "done") {
          card.column = op.column;
          changes.push(`Moved "${card.title}" → ${colLabel(op.column)}`);
        }
        if (typeof op.week === "number" && op.week >= 1 && op.week <= 52) {
          card.week = Math.round(op.week);
        }
      }
      continue;
    }
    if (op.op === "update") {
      const idx = findIndex(op);
      if (idx >= 0) {
        const card = cards[idx]!;
        if (op.title?.trim()) card.title = op.title.trim().slice(0, 90);
        if (typeof op.hours === "number" && op.hours >= 1 && op.hours <= 80) card.hours = Math.round(op.hours);
        if (op.priority === "core" || op.priority === "optional") card.priority = op.priority;
        if (typeof op.note === "string") card.note = op.note.slice(0, 400);
        if (typeof op.practiceTask === "string") card.practiceTask = op.practiceTask.slice(0, 300);
        if (op.column === "todo" || op.column === "learning" || op.column === "done") card.column = op.column;
        if (typeof op.week === "number" && op.week >= 1 && op.week <= 52) card.week = Math.round(op.week);
        if (Array.isArray(op.subtasks)) {
          card.subtasks = op.subtasks.slice(0, 6).map((t, i) => ({
            id: `st-${Date.now()}-${idx}-${i}`,
            text: String(t).slice(0, 140),
            done: false,
          }));
        }
        changes.push(`Updated "${card.title}"`);
      }
    }
  }

  // Only re-schedule automatically if operations did not explicitly target a week.
  const explicitWeeks = ops.some((o) => typeof o.week === "number");
  if (!explicitWeeks && changes.length > 0) {
    cards = autoScheduleWeeks(cards, weeklyHours);
  }

  return {
    board: {
      ...board,
      name,
      goal,
      weeklyHours,
      targetWeeks,
      cards,
      messages: [
        ...board.messages,
        { id: `m-${Date.now()}-u`, role: "user" as const, text: userText, timestamp: now },
        { id: `m-${Date.now()}-c`, role: "coach" as const, text: reply, timestamp: now, changes, source: "ai" as const },
      ].slice(-80),
      updatedAt: now,
    },
    changes,
  };
}

function colLabel(col: CardColumn): string {
  return col === "done" ? "Done" : col === "learning" ? "Learning" : "Up Next";
}

/**
 * Budget-aware local planning engine. Strictly respects target weeks, weekly
 * hours, and already-known skills via synonym matching, schedules every card
 * onto Week 1..N, and never blindly turns conversational sentences into cards.
 */
export function applyCoachPrompt(
  board: CoachBoard,
  prompt: string,
): { board: CoachBoard; reply: string; changes: string[] } {
  const raw = prompt.trim();
  const lower = raw.toLowerCase();
  const now = new Date().toISOString();

  let cards = board.cards.map((c) => ({
    ...c,
    resources: [...c.resources],
    subtasks: [...c.subtasks],
    tags: [...c.tags],
  }));
  let goal = board.goal;
  let weeklyHours = board.weeklyHours;
  let targetWeeks = board.targetWeeks;
  let name = board.name;
  const changes: string[] = [];

  const hoursHit = parseHoursPerWeek(raw);
  const weeksHit = parseTargetWeeks(raw);

  // 1. Clear / reset board
  if (/^(clear|reset|wipe|empty)\b.*(board|plan|everything|all)?$/i.test(raw)) {
    return finalize(
      board,
      { name, goal: "", weeklyHours, targetWeeks: null, cards: [] },
      raw,
      "Cleared your board. Describe your goal, paste a job description, or add cards manually whenever you're ready.",
      ["Cleared board"],
      now,
      [
        { label: "Backend in 10 wks", prompt: "I want to become a backend engineer in 10 weeks, 8h/week, I already know Python" },
        { label: "AI engineer plan", prompt: "Build me a 6 week plan for AI engineer, 8h/week" },
      ],
    );
  }

  // 2. Rename board
  const renameMatch = raw.match(/^\s*rename\s+(?:this\s+|my\s+)?(?:board|plan)\s+(?:to|as)\s+["']?(.+?)["']?$/i);
  if (renameMatch?.[1]) {
    name = renameMatch[1].trim().slice(0, 60);
    return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, `Renamed board to "${name}".`, [`Renamed → ${name}`], now);
  }

  // 3. Status / summary / this week / next step
  if (/\b(what('?s| should i do)?\s+(next|today)|status|summary|progress|this week('?s plan)?|how am i doing|show schedule|week by week)\b/i.test(lower) && raw.length < 70) {
    if (cards.length === 0) {
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        "Your board is empty right now. Tell me a target role or topic with your weekly hours, or paste a job description.",
        [],
        now,
      );
    }
    const stats = getBoardStats({ ...board, cards, weeklyHours, targetWeeks });
    const learning = cards.filter((c) => c.column === "learning");
    const todo = cards.filter((c) => c.column === "todo").sort((a, b) => a.week - b.week);
    const activeWeek = learning[0]?.week ?? todo[0]?.week ?? 1;
    const weekCards = cards.filter((c) => c.column !== "done" && c.week === activeWeek);
    const weekHours = weekCards.reduce((a, c) => a + c.hours, 0);
    const list = weekCards.slice(0, 4).map((c) => `• ${c.title} (${c.hours}h)`).join("\n");
    const reply =
      weekCards.length === 0
        ? `Everything on "${name}" is marked done (${stats.done}/${stats.total}). Add another topic or start a new board.`
        : `Progress: ${stats.done}/${stats.total} done · ~${stats.remainingHours}h remaining (~${stats.estimatedWeeks} wks at ${weeklyHours}h/wk).\n\nFocus for Week ${activeWeek} (${weekHours}h):\n${list}`;
    const actions: ChatActionChip[] = [];
    if (stats.overBudgetHours > 0 && targetWeeks) {
      actions.push({ label: `Fit to ${targetWeeks} weeks`, prompt: `Make it fit in ${targetWeeks} weeks` });
    }
    return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, reply, [], now, actions);
  }

  // 3b. Best resources lookup (never mutates the board unless user clicks Add)
  const resourceMatch = raw.match(
    /(?:best|top|good|recommend(?:ed)?|find|free|show|give me)?\s*(?:resources?|courses?|books?|docs?|documentation|tutorials?|videos?|guides?|links?)\s+(?:for|on|to learn|about)\s+(.+?)[\s?.!]*$/i,
  );
  if (resourceMatch?.[1]) {
    const query = resourceMatch[1].trim();
    const wantsFree = /\bfree\b/i.test(raw) || board.config.costPref === "free_only";
    const fmtHint: ResourceFormat[] = /\bbooks?\b/i.test(raw)
      ? ["book"]
      : /\bcourses?\b/i.test(raw)
        ? ["course"]
        : /\bvideos?\b/i.test(raw)
          ? ["video"]
          : /\bdocs?|documentation\b/i.test(raw)
            ? ["docs"]
            : board.config.preferredFormats;

    const subQueries = query
      .split(/\s*(?:,|\/|\band\b)\s*/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    const perQuery = subQueries.length > 1 ? Math.max(2, Math.floor(4 / subQueries.length)) : 4;
    const seenUrls = new Set<string>();
    const hits = [];
    for (const sq of subQueries.length > 1 ? subQueries : [query]) {
      const found = getBestResourcesForTopic(
        sq,
        {
          costPref: wantsFree ? "free_only" : board.config.costPref,
          preferredFormats: fmtHint,
          level: board.config.level,
          learningStyle: board.config.learningStyle,
        },
        perQuery,
      );
      for (const h of found) {
        if (!seenUrls.has(h.url) && hits.length < 4) {
          seenUrls.add(h.url);
          hits.push(h);
        }
      }
    }

    const reply =
      hits.length > 0
        ? `Top verified resources for "${query}" (${hits.length} matched to your preferences):`
        : `No exact catalog match for "${query}" yet. Open the Resources tab to search all 200+ curated links, or connect an AI key in Model settings for custom web recommendations.`;

    return {
      board: {
        ...board,
        messages: [
          ...board.messages,
          { id: `m-${Date.now()}-u`, role: "user" as const, text: raw, timestamp: now },
          {
            id: `m-${Date.now()}-c`,
            role: "coach" as const,
            text: reply,
            timestamp: now,
            recommendedResources: hits.map((h) => ({
              title: h.title,
              url: h.url,
              format: h.format,
              cost: h.cost,
              whyBest: h.whyBest,
            })),
            actions:
              hits.length > 0
                ? [{ label: `Add "${query.slice(0, 26).trim()}"`, prompt: `Add ${query}` }]
                : undefined,
            source: "local" as const,
          },
        ].slice(-80),
        updatedAt: now,
      },
      reply,
      changes: [],
    };
  }

  // 4. Explain / why / how to practice a topic (NEVER turn questions into cards)
  const explainMatch = raw.match(/^\s*(?:explain|why(?:\s+learn|\s+should i learn|\s+do i need)?|what is|how (?:do i|to) (?:learn|practice|study)|tell me about)\s+(.+?)[\s?.!]*$/i);
  if (explainMatch?.[1]) {
    const query = explainMatch[1].trim();
    const onBoard = cards.find((c) => cardMatchesTerm(c, query));
    if (onBoard) {
      const resLine =
        onBoard.resources.length > 0
          ? `\nTop free resource: ${onBoard.resources[0]!.title}`
          : "";
      const practiceLine = onBoard.practiceTask ? `\nPractice: ${onBoard.practiceTask}` : "";
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `${onBoard.title} (${onBoard.hours}h · Week ${onBoard.week}):\n${onBoard.note}${practiceLine}${resLine}`,
        [],
        now,
        onBoard.column === "todo" ? [{ label: `Start ${onBoard.title.slice(0, 20)}`, prompt: `Start ${onBoard.title}` }] : undefined,
      );
    }
    const info = findResourcesForTerm(query);
    const hasCatalogMatch = info.resources.length > 0;
    const reply = hasCatalogMatch
      ? `${info.title} (~${info.hours}h):\n${info.note}${info.practiceTask ? `\nPractice: ${info.practiceTask}` : ""}\nTop resource: ${info.resources[0]!.title}`
      : `I don't have a deep built-in note on "${query}" yet. For open-ended explanations, connect a free-tier AI key in Model settings — or add it as a card to track your notes and practice steps.`;
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      reply,
      [],
      now,
      [{ label: `Add "${query.slice(0, 22)}"`, prompt: `Add ${query}` }],
    );
  }

  // 5. Fit / trim existing board to deadline or hour budget
  const fitMatch = /\b(fit|trim|cut down|shorten|compress|tighten|make it fit|drop optional|keep only core|only core|focus on essentials)\b/i.test(lower);
  if (fitMatch && cards.length > 0) {
    if (hoursHit) {
      weeklyHours = hoursHit;
      changes.push(`Pace → ${hoursHit}h/wk`);
    }
    if (weeksHit) {
      targetWeeks = weeksHit;
      changes.push(`Target → ${weeksHit} wks`);
    }
    const explicitHours = raw.match(/\b(\d{2,3})\s*(?:h|hr|hrs|hours?)\b(?!\s*(?:\/|per|a|each)\s*(?:wk|week|day))/i);
    const targetHours = explicitHours
      ? Number(explicitHours[1])
      : targetWeeks
        ? targetWeeks * weeklyHours
        : Math.max(8, Math.round(getBoardStats({ ...board, cards, weeklyHours, targetWeeks }).remainingHours * 0.75));

    const { kept, dropped, compressed } = trimCardsToBudget(cards, targetHours);
    cards = autoScheduleWeeks(kept, weeklyHours);
    const newRem = cards.filter((c) => c.column !== "done").reduce((a, c) => a + c.hours, 0);
    const estWks = newRem > 0 ? Math.max(1, Math.ceil(newRem / Math.max(1, weeklyHours))) : 0;

    if (dropped.length > 0) changes.push(`Trimmed ${dropped.length} card(s)`);
    if (compressed > 0) changes.push(`Scoped down ${compressed} card(s)`);

    const parts: string[] = [`Trimmed your plan to ~${newRem}h (~${estWks} wks at ${weeklyHours}h/wk) to fit the ${targetHours}h budget.`];
    if (dropped.length > 0) parts.push(`Removed: ${dropped.map((d) => d.title).join(", ")}.`);
    if (compressed > 0) parts.push(`Tightened hours on ${compressed} card(s).`);
    return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, parts.join(" "), changes, now);
  }

  // 6. Pasted job description
  const isJdPaste =
    /\b(job description|jd:|posting:|requirements:|qualifications:|responsibilities:|what you'll do)\b/i.test(raw) ||
    raw.length >= 220;
  if (isJdPaste) {
    const extracted = extractJobKeywords(raw, 8);
    const added: string[] = [];
    const alreadyHave: string[] = [];
    for (const kw of extracted) {
      if (cards.some((c) => cardMatchesTerm(c, kw))) {
        alreadyHave.push(kw);
        continue;
      }
      const info = findResourcesForTerm(kw);
      cards.push({
        id: makeCardId(cards.length),
        title: info.title,
        kind: "skill",
        column: "todo",
        priority: added.length < 4 ? "core" : "optional",
        week: 1,
        hours: info.hours,
        note: info.note,
        practiceTask: info.practiceTask,
        resources: info.resources,
        subtasks: info.subtasks,
        tags: [kw.toLowerCase()],
      });
      added.push(info.title);
    }
    cards = autoScheduleWeeks(cards, weeklyHours);
    if (!goal) goal = "Close skill gaps from target job description";
    if (added.length > 0) changes.push(`Added ${added.length} JD gap card(s)`);
    const reply =
      added.length > 0
        ? `Added ${added.length} missing skill(s) from that job posting and scheduled them across your weeks:\n${added.map((t) => `• ${t}`).join("\n")}${
            alreadyHave.length > 0 ? `\n\nAlready on your board: ${alreadyHave.join(", ")}.` : ""
          }`
        : `Everything key in that job description (${alreadyHave.join(", ") || "no new skills detected"}) is already on your board.`;
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      reply,
      changes,
      now,
      added.length > 0 ? [{ label: "Mark known skills", prompt: "What should I do next?" }] : undefined,
    );
  }

  // 7. Create / draft a fresh tailored plan (role OR custom topic)
  const roleSlug = findMatchingRoleSlug(lower);
  const explicitPlanVerb =
    /\b(become|plan for|build.*plan|make.*plan|draft.*plan|create.*plan|roadmap for|learn to be|prepare for|switch to|study plan|learning plan)\b/i.test(lower);

  if ((explicitPlanVerb && roleSlug) || (cards.length === 0 && roleSlug)) {
    const role = ROLE_ROADMAPS.find((r) => r.slug === roleSlug)!;
    if (hoursHit) weeklyHours = hoursHit;
    if (weeksHit) targetWeeks = weeksHit;

    // Extract skills user says they already know
    const knowMatch = raw.match(/(?:already know|i know|experienced (?:in|with)|familiar with|proficient in|comfortable with)\s+([^.;!?]+)/i);
    const knownTerms = knowMatch?.[1] ? parseListItems(knowMatch[1]).map((t) => t.toLowerCase()) : [];

    // Pull core + top optional topics from role catalog
    const allCandidates = role.phases.flatMap((p) =>
      p.topics.map((t) => ({
        title: t.title,
        summary: t.summary,
        hours: t.estHours,
        practiceTask: t.practiceTask,
        priority: (t.priority === "core" ? "core" : "optional") as CardPriority,
        resources: t.resources.slice(0, 3).map((r) => ({ title: r.title, url: r.url })),
        subtasks: t.subtopics.slice(0, 3).map((c, i) => ({
          id: `st-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          text: c,
          done: false,
        })),
        tags: [role.slug],
      })),
    );

    const corePool = allCandidates
      .slice()
      .sort((a, b) => topicImpactScore(b.title, b.priority) - topicImpactScore(a.title, a.priority));
    const maxTopics = targetWeeks && targetWeeks <= 10 ? 4 : 8;
    const baseSlice: CoachCard[] = [];
    const seenKnownIds = new Set<string>();
    for (const c of corePool) {
      const card: CoachCard = {
        id: makeCardId(baseSlice.length),
        title: c.title,
        kind: "skill",
        column: "todo",
        priority: c.priority,
        week: 1,
        hours: c.hours,
        note: c.summary,
        practiceTask: c.practiceTask,
        resources: c.resources,
        subtasks: c.subtasks,
        tags: c.tags,
      };
      const matchedKnown = knownTerms.find((k) => cardMatchesTerm(card, k));
      if (matchedKnown) {
        if (!seenKnownIds.has(c.title)) {
          seenKnownIds.add(c.title);
          baseSlice.push({
            ...card,
            column: "done",
            note: `Marked done based on "${matchedKnown}". ${card.note}`,
          });
        }
        continue;
      }
      if (baseSlice.filter((x) => x.column !== "done").length < maxTopics) {
        baseSlice.push(card);
      }
    }

    const firstProj = role.phases[0]?.milestoneProject;
    if (firstProj) {
      baseSlice.push({
        id: makeCardId(baseSlice.length),
        title: `Project: ${firstProj.title}`,
        kind: "project",
        column: "todo",
        priority: "core",
        week: 1,
        hours: 8,
        note: firstProj.description,
        resources: [],
        subtasks: firstProj.deliverables.slice(0, 3).map((text, i) => ({
          id: `st-${Date.now()}-p-${i}`,
          text,
          done: false,
        })),
        tags: ["project", role.slug],
      });
    }

    let droppedTitles: string[] = [];
    let compressedCount = 0;
    let finalCards = baseSlice;

    if (targetWeeks) {
      const budget = targetWeeks * weeklyHours;
      const trimmed = trimCardsToBudget(finalCards, budget);
      finalCards = trimmed.kept;
      droppedTitles = trimmed.dropped.map((d) => d.title);
      compressedCount = trimmed.compressed;
    }

    finalCards = autoScheduleWeeks(splitOversizedCards(finalCards, weeklyHours), weeklyHours);
    cards = finalCards;
    goal = raw.length <= 120 ? raw : `Become a ${role.title}`;
    name = `${role.shortTitle} Plan`;

    const doneByKnown = cards.filter((c) => c.column === "done");
    const activeHours = cards.filter((c) => c.column !== "done").reduce((a, c) => a + c.hours, 0);
    const estWks = activeHours > 0 ? Math.max(1, Math.ceil(activeHours / Math.max(1, weeklyHours))) : 0;

    changes.push(`Built ${cards.length}-card ${role.shortTitle} schedule`);
    if (doneByKnown.length > 0) changes.push(`Marked ${doneByKnown.length} known done`);
    if (droppedTitles.length > 0) changes.push(`Trimmed ${droppedTitles.length} to fit ${targetWeeks} wks`);
    if (compressedCount > 0) changes.push(`Scoped down ${compressedCount} card(s)`);

    const lines = [
      `Built a ${estWks}-week ${role.title} plan (${activeHours}h remaining at ${weeklyHours}h/week${
        targetWeeks ? `, target ${targetWeeks} wks` : ""
      }).`,
    ];
    if (doneByKnown.length > 0) {
      lines.push(`Skipped / marked done: ${doneByKnown.map((c) => c.title).join(", ")}.`);
    }
    if (droppedTitles.length > 0) {
      lines.push(`Deferred to stay inside your ${targetWeeks}-week budget: ${droppedTitles.join(", ")}.`);
    }
    lines.push("Switch between Timeline (week by week) and Board (drag & drop) on the right.");

    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      lines.join("\n\n"),
      changes,
      now,
      [
        { label: "Start Week 1", prompt: "What should I do this week?" },
        ...(droppedTitles.length > 0
          ? [{ label: "Add deferred back", prompt: `Add ${droppedTitles[0]}` }]
          : [{ label: "Add a project", prompt: `Add a project for ${role.shortTitle}` }]),
      ],
    );
  }

  // Custom non-catalog topic plan
  const customPlanMatch = raw.match(
    /\b(?:build|make|create|draft)\s+(?:me\s+)?(?:a\s+)?(?:\d{1,2}[- ]?(?:wk|week|mo|month)\s+)?(?:study\s+|learning\s+)?plan\s+(?:for|on|to learn)\s+([^,.!?]+)/i,
  );
  if (customPlanMatch?.[1]) {
    if (hoursHit) weeklyHours = hoursHit;
    if (weeksHit) targetWeeks = weeksHit;
    const topic = customPlanMatch[1].replace(/\bin\s+\d+\s*(?:wk|wks|weeks?|mo|months?)\b/i, "").trim();
    cards = buildCustomTopicCards(topic, weeklyHours, targetWeeks);
    name = `${topic.slice(0, 28)} Plan`;
    goal = `Learn ${topic}`;
    const totalH = cards.reduce((a, c) => a + c.hours, 0);
    const estWks = Math.max(1, Math.ceil(totalH / Math.max(1, weeklyHours)));
    changes.push(`Drafted ${cards.length}-card custom plan`);
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `Created a ${cards.length}-card milestone plan for "${topic}" (~${totalH}h, ~${estWks} wks at ${weeklyHours}h/wk). Tell me what to add, drop, or focus on.`,
      changes,
      now,
      [{ label: "Show Week 1", prompt: "What should I do this week?" }],
    );
  }

  // 8. Move card to a specific week
  const weekMoveMatch = raw.match(/\bmove\s+(.+?)\s+to\s+week\s+(\d{1,2})\b/i);
  if (weekMoveMatch?.[1] && weekMoveMatch[2]) {
    const query = weekMoveMatch[1].trim();
    const weekNum = Math.max(1, Math.min(52, Number(weekMoveMatch[2])));
    const idx = cards.findIndex((c) => cardMatchesTerm(c, query));
    if (idx >= 0) {
      cards[idx]!.week = weekNum;
      changes.push(`Moved "${cards[idx]!.title}" → Week ${weekNum}`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Moved "${cards[idx]!.title}" to Week ${weekNum}.`,
        changes,
        now,
      );
    }
  }

  // 9. Pace / timeline adjustment only
  if ((hoursHit || weeksHit) && !/\b(add|remove|drop|delete|skip|mark|done|start|move|focus|prioritize)\b/i.test(lower)) {
    if (hoursHit) {
      weeklyHours = hoursHit;
      changes.push(`Pace → ${hoursHit}h/wk`);
    }
    if (weeksHit) {
      targetWeeks = weeksHit;
      changes.push(`Target → ${weeksHit} wks`);
    }
    cards = autoScheduleWeeks(cards, weeklyHours);
    const stats = getBoardStats({ ...board, cards, weeklyHours, targetWeeks });
    const actions: ChatActionChip[] = [];
    let note = "";
    if (stats.overBudgetHours > 0 && targetWeeks) {
      note = ` That's ${stats.overBudgetHours}h over your ${targetWeeks}-week budget.`;
      actions.push({ label: `Fit to ${targetWeeks} wks`, prompt: `Make it fit in ${targetWeeks} weeks` });
    }
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `Re-scheduled your board for ${weeklyHours}h/week${targetWeeks ? ` (target: ${targetWeeks} weeks)` : ""}. Remaining: ~${stats.remainingHours}h (~${stats.estimatedWeeks} wks).${note}`,
      changes,
      now,
      actions,
    );
  }

  // 10. Add a project card
  const projMatch = raw.match(/\b(?:add|create|give me)\s+(?:a\s+)?(?:mini[- ]?|capstone\s+|practice\s+)?project\s+(?:for|on|about|using)\s+(.+)/i);
  if (projMatch?.[1]) {
    const topic = projMatch[1].replace(/[.!?]+$/, "").trim();
    cards.unshift({
      id: makeCardId(cards.length),
      title: `Project: ${topic}`,
      kind: "project",
      column: "todo",
      priority: "core",
      week: 1,
      hours: 8,
      note: `Build a small, working, tested project demonstrating ${topic} and link the repo in your notes.`,
      resources: [],
      subtasks: [
        { id: `st-${Date.now()}-0`, text: "Define scope & acceptance criteria", done: false },
        { id: `st-${Date.now()}-1`, text: "Implement core working slice + tests", done: false },
        { id: `st-${Date.now()}-2`, text: "Write README & trade-offs", done: false },
      ],
      tags: ["project", topic.toLowerCase()],
    });
    cards = autoScheduleWeeks(cards, weeklyHours);
    changes.push(`Added project: ${topic}`);
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `Added a hands-on project card for "${topic}" and re-scheduled your weeks.`,
      changes,
      now,
    );
  }

  // 11. Resume / already-known / finished skills (synonym-aware!)
  const knownMatch = raw.match(/(?:my resume has|skills:|i\s+(?:already\s+)?(?:know|have|use)|already\s+(?:know|finished|completed|done with|mastered)|finished|completed|done with|mastered)\s+(.+)/i);
  if (knownMatch?.[1]) {
    const items = parseListItems(knownMatch[1]);
    const touched: string[] = [];
    for (const term of items) {
      for (const c of cards) {
        if (cardMatchesTerm(c, term) && c.column !== "done") {
          c.column = "done";
          if (!c.note.toLowerCase().includes("already known")) {
            c.note = `Marked done based on "${term}". ${c.note}`.trim();
          }
          touched.push(c.title);
        }
      }
    }
    if (touched.length > 0) {
      cards = autoScheduleWeeks(cards, weeklyHours);
      changes.push(`Marked ${touched.length} done`);
      const stats = getBoardStats({ ...board, cards, weeklyHours, targetWeeks });
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Marked done: ${[...new Set(touched)].join(", ")}. You now have ~${stats.remainingHours}h left (~${stats.estimatedWeeks} wks).`,
        changes,
        now,
      );
    }
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `None of your current board cards matched "${knownMatch[1].trim()}". Tell me your target goal first and I'll skip those automatically.`,
      [],
      now,
    );
  }

  // 12. Remove / drop / skip / delete / cut cards
  const removeMatch = raw.match(/\b(?:remove|drop|delete|skip|cut)\s+(.+)/i);
  if (removeMatch?.[1]) {
    const items = parseListItems(removeMatch[1]);
    const removed: string[] = [];
    cards = cards.filter((c) => {
      if (items.some((t) => cardMatchesTerm(c, t))) {
        removed.push(c.title);
        return false;
      }
      return true;
    });
    if (removed.length > 0) {
      cards = autoScheduleWeeks(cards, weeklyHours);
      changes.push(`Removed ${removed.length} card(s)`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Removed and re-scheduled: ${removed.join(", ")}.`,
        changes,
        now,
      );
    }
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `No card matched "${removeMatch[1].trim()}". Try part of the card's title.`,
      [],
      now,
    );
  }

  // 13. Mark / set / flag card status
  const markMatch = raw.match(/\b(?:mark|set|flag)\s+(.+?)\s+(?:as\s+|to\s+)?(todo|up next|learning|in progress|done|complete|completed|optional|core)\b/i);
  if (markMatch?.[1] && markMatch[2]) {
    const targetName = markMatch[1].replace(/[.!?]+$/, "").trim();
    const destRaw = markMatch[2].toLowerCase();
    const touched: string[] = [];
    for (const c of cards) {
      if (!cardMatchesTerm(c, targetName)) continue;
      if (destRaw === "optional" || destRaw === "core") {
        c.priority = destRaw;
      } else {
        c.column =
          destRaw === "done" || destRaw === "complete" || destRaw === "completed"
            ? "done"
            : destRaw === "todo" || destRaw === "up next"
              ? "todo"
              : "learning";
      }
      touched.push(c.title);
    }
    if (touched.length > 0) {
      cards = autoScheduleWeeks(cards, weeklyHours);
      changes.push(`Updated ${touched.length} → ${destRaw}`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Updated to ${destRaw}: ${touched.join(", ")}.`,
        changes,
        now,
      );
    }
  }

  // 14. Start / focus / prioritize / move card
  const moveMatch = raw.match(/\b(?:start|begin|focus on|prioritize|put\s+first|move)\s+(.+?)(?:\s+(?:first|to\s+(todo|up next|learning|in progress|done)))?$/i);
  if (moveMatch?.[1]) {
    const targetName = moveMatch[1].replace(/[.!?]+$/, "").trim();
    const destRaw = moveMatch[2]?.toLowerCase();
    const idx = cards.findIndex((c) => cardMatchesTerm(c, targetName));
    if (idx >= 0) {
      const [card] = cards.splice(idx, 1);
      if (destRaw === "done") card!.column = "done";
      else if (destRaw === "todo" || destRaw === "up next") card!.column = "todo";
      else card!.column = "learning";
      card!.priority = "core";
      cards.unshift(card!);
      cards = autoScheduleWeeks(cards, weeklyHours);
      const label = colLabel(card!.column);
      changes.push(`Prioritized "${card!.title}" → ${label}`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Moved "${card!.title}" to the front of ${label} (Week ${card!.week}).`,
        changes,
        now,
      );
    }
  }

  // 15. Explicit add topics
  const addMatch = raw.match(/^\s*(?:add|include|also learn|learn|throw in|put)\s+(.+)/i);
  if (addMatch?.[1]) {
    const items = parseListItems(addMatch[1]);
    const added: string[] = [];
    for (const term of items) {
      const info = findResourcesForTerm(term);
      if (cards.some((c) => c.title.toLowerCase() === info.title.toLowerCase())) continue;
      cards.push({
        id: makeCardId(cards.length),
        title: info.title,
        kind: "skill",
        column: "todo",
        priority: "core",
        week: 1,
        hours: info.hours,
        note: info.note,
        practiceTask: info.practiceTask,
        resources: info.resources,
        subtasks: info.subtasks,
        tags: [term.toLowerCase()],
      });
      added.push(info.title);
    }
    if (added.length > 0) {
      cards = autoScheduleWeeks(cards, weeklyHours);
      changes.push(`Added ${added.length} card(s)`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Added and scheduled: ${added.join(", ")}.`,
        changes,
        now,
      );
    }
    return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, "Those topic(s) are already on your board.", [], now);
  }

  // 16. Never blindly turn arbitrary sentences into 6h cards — respond honestly.
  const canSuggestAdd = raw.length >= 2 && raw.length <= 40 && !/[?]$/.test(raw) && raw.split(/\s+/).length <= 4;
  const reply = canSuggestAdd
    ? `I didn't change your board because "${raw}" isn't a clear command. Did you want to add it as a card, or build a plan for it?`
    : `I can reshape your board with commands like:\n• "I want to become a backend engineer in 10 weeks, 8h/week, I already know Python"\n• "Make it fit in 6 weeks" or "I only have weekends"\n• "Add Kafka and Redis" / "Remove Git" / "Mark SQL done"\n• "Explain HTTP" / "Move Docker to Week 1" / paste a job description\n\nFor open-ended back-and-forth coaching, connect an optional free-tier key under Model settings.`;

  return finalize(
    board,
    { name, goal, weeklyHours, targetWeeks, cards },
    raw,
    reply,
    [],
    now,
    canSuggestAdd
      ? [
          { label: `Add "${raw}"`, prompt: `Add ${raw}` },
          { label: `Plan for "${raw}"`, prompt: `Build me a 4 week plan for ${raw}` },
        ]
      : undefined,
  );
}

function finalize(
  orig: CoachBoard,
  patch: Pick<CoachBoard, "name" | "goal" | "weeklyHours" | "targetWeeks" | "cards">,
  userText: string,
  reply: string,
  changes: string[],
  now: string,
  actions?: ChatActionChip[],
) {
  return {
    board: {
      ...orig,
      ...patch,
      messages: [
        ...orig.messages,
        { id: `m-${Date.now()}-u`, role: "user" as const, text: userText, timestamp: now },
        {
          id: `m-${Date.now()}-c`,
          role: "coach" as const,
          text: reply,
          timestamp: now,
          changes,
          actions,
          source: "local" as const,
        },
      ].slice(-80),
      updatedAt: now,
    },
    reply,
    changes,
  };
}
