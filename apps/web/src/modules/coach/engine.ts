import { extractJobKeywords } from "@/modules/ats/analyzer";
import { ROLE_ROADMAPS } from "@/modules/roadmap/catalog";

export type CardColumn = "todo" | "learning" | "done";

export interface CoachCard {
  id: string;
  title: string;
  kind: "skill" | "project";
  column: CardColumn;
  hours: number;
  note: string;
  resources: Array<{ title: string; url: string }>;
  practiceTask?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "coach";
  text: string;
  timestamp: string;
  changes?: string[];
}

export interface CoachBoard {
  id: string;
  name: string;
  goal: string;
  weeklyHours: number;
  targetWeeks: number | null;
  cards: CoachCard[];
  messages: ChatMessage[];
  updatedAt: string;
}

export const COACH_STORAGE_KEY = "cp_coach_boards_v1";

export function createBlankBoard(name = "My Learning Board"): CoachBoard {
  return {
    id: `board-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    goal: "",
    weeklyHours: 8,
    targetWeeks: null,
    cards: [],
    messages: [],
    updatedAt: new Date().toISOString(),
  };
}

interface KnowledgeTopic {
  title: string;
  summary: string;
  hours: number;
  practiceTask: string;
  resources: Array<{ title: string; url: string }>;
  roleSlug: string;
  phaseNumber: number;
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
  resources: Array<{ title: string; url: string }>;
} {
  const q = term.toLowerCase().trim();
  const pool = getKnowledgePool();
  const match = pool.find(
    (t) => t.title.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q),
  );
  if (match) {
    return {
      title: match.title,
      hours: match.hours,
      note: match.summary,
      practiceTask: match.practiceTask,
      resources: match.resources,
    };
  }
  return {
    title: term.trim(),
    hours: 6,
    note: `Learn core concepts, common pitfalls, and build one small example using ${term.trim()}.`,
    resources: [],
  };
}

function parseListItems(raw: string): string[] {
  return raw
    .split(/\s*(?:,|;|\/|\band\b|\n)+\s*/i)
    .map((s) => s.replace(/[.!?]+$/, "").trim())
    .filter((s) => s.length >= 2 && s.length <= 60);
}

function parseHoursPerWeek(text: string): number | null {
  const m = text.match(/\b(\d{1,2})\s*(?:h|hr|hrs|hours?)\s*(?:\/|per|a|each)?\s*(?:wk|week)\b/i);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 60 ? n : null;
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

function makeCardId(): string {
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function exportBoardMarkdown(board: CoachBoard): string {
  const totalHours = board.cards.filter((c) => c.column !== "done").reduce((a, c) => a + c.hours, 0);
  const lines = [
    `# ${board.name}`,
    board.goal ? `\n> Goal: ${board.goal}` : "",
    `\n- Pace: ${board.weeklyHours}h/week · ~${totalHours}h remaining (~${Math.max(0, Math.ceil(totalHours / Math.max(1, board.weeklyHours)))} wks)`,
    "",
  ];
  for (const [col, heading] of [
    ["learning", "In Progress"],
    ["todo", "Up Next"],
    ["done", "Done"],
  ] as const) {
    const subset = board.cards.filter((c) => c.column === col);
    if (subset.length === 0) continue;
    lines.push(`## ${heading} (${subset.length})`, "");
    for (const c of subset) {
      const box = col === "done" ? "[x]" : "[ ]";
      lines.push(`- ${box} **${c.title}** (${c.hours}h${c.kind === "project" ? ", project" : ""})`);
      if (c.note) lines.push(`  - ${c.note}`);
      for (const r of c.resources) lines.push(`  - [${r.title}](${r.url})`);
    }
    lines.push("");
  }
  return lines.join("\n").trim() + "\n";
}

/**
 * Deterministic natural-language command engine that updates a user's personal
 * learning board immediately with zero external LLM spend.
 */
export function applyCoachPrompt(
  board: CoachBoard,
  prompt: string,
): { board: CoachBoard; reply: string; changes: string[] } {
  const raw = prompt.trim();
  const lower = raw.toLowerCase();
  const now = new Date().toISOString();

  let cards = board.cards.map((c) => ({ ...c, resources: [...c.resources] }));
  let goal = board.goal;
  let weeklyHours = board.weeklyHours;
  let targetWeeks = board.targetWeeks;
  let name = board.name;
  const changes: string[] = [];

  const hoursHit = parseHoursPerWeek(raw);
  const weeksHit = parseTargetWeeks(raw);

  // 1. Clear / reset board
  if (/^(clear|reset|wipe|empty)\b.*(board|plan|everything|all)?/i.test(raw) && !/add|build|create|want/.test(lower)) {
    const reply = "Cleared your board. Describe what you want to learn next, or add cards directly.";
    return {
      board: {
        ...board,
        cards: [],
        goal: "",
        targetWeeks: null,
        messages: [
          ...board.messages,
          { id: `m-${Date.now()}-u`, role: "user", text: raw, timestamp: now },
          { id: `m-${Date.now()}-c`, role: "coach", text: reply, timestamp: now, changes: ["Cleared board"] },
        ],
        updatedAt: now,
      },
      reply,
      changes: ["Cleared board"],
    };
  }

  // 2. What should I do next / status summary
  if (/^(what('?s| should i do)? next|status|summary|progress|how am i doing)\??$/i.test(lower)) {
    const todo = cards.filter((c) => c.column === "todo");
    const learning = cards.filter((c) => c.column === "learning");
    const done = cards.filter((c) => c.column === "done");
    const remHours = [...todo, ...learning].reduce((a, c) => a + c.hours, 0);
    const estWks = remHours > 0 ? Math.max(1, Math.ceil(remHours / Math.max(1, weeklyHours))) : 0;
    const nextCard = learning[0] ?? todo[0];
    const reply =
      cards.length === 0
        ? "Your board is empty right now. Tell me your target role or paste a job description, and I'll draft a focused board for you."
        : `You have ${done.length} done, ${learning.length} in progress, and ${todo.length} up next (~${remHours}h left, ~${estWks} wks at ${weeklyHours}h/wk).${
            nextCard ? ` Best next step: "${nextCard.title}" (${nextCard.hours}h).` : " Everything on this board is done!"
          }`;
    return {
      board: {
        ...board,
        messages: [
          ...board.messages,
          { id: `m-${Date.now()}-u`, role: "user", text: raw, timestamp: now },
          { id: `m-${Date.now()}-c`, role: "coach", text: reply, timestamp: now },
        ],
        updatedAt: now,
      },
      reply,
      changes: [],
    };
  }

  // 3. Pasted job description intent (long text or explicit "JD:")
  const isJdPaste =
    /\b(job description|jd:|posting:|requirements:|qualifications:)\b/i.test(raw) || raw.length >= 220;
  if (isJdPaste) {
    const extracted = extractJobKeywords(raw, 8);
    const added: string[] = [];
    for (const kw of extracted) {
      const exists = cards.some((c) => c.title.toLowerCase().includes(kw) || c.note.toLowerCase().includes(kw));
      if (exists) continue;
      const info = findResourcesForTerm(kw);
      cards.push({
        id: makeCardId(),
        title: info.title === kw ? kw.replace(/\b\w/g, (ch) => ch.toUpperCase()) : info.title,
        kind: "skill",
        column: "todo",
        hours: info.hours,
        note: info.note,
        practiceTask: info.practiceTask,
        resources: info.resources,
      });
      added.push(kw);
    }
    if (!goal) goal = "Tailored to pasted job description";
    if (added.length > 0) changes.push(`Added ${added.length} skill(s) from JD`);
    const reply =
      added.length > 0
        ? `Extracted ${added.length} missing skill(s) from your job description and added them to Up Next: ${added.join(", ")}. Tell me which ones you already know so I can mark them done or remove them.`
        : "Every key skill from that job description is already on your board.";
    return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, reply, changes, now);
  }

  // 4. Create / draft a fresh tailored plan from a goal prompt
  const wantsNewPlan =
    (/\b(become|plan for|build.*plan|make.*plan|learn to be|prepare for|create.*plan|switch to|goal is|target)\b/i.test(lower) &&
      Boolean(findMatchingRoleSlug(lower))) ||
    (cards.length === 0 && Boolean(findMatchingRoleSlug(lower)));

  if (wantsNewPlan) {
    const slug = findMatchingRoleSlug(lower)!;
    const role = ROLE_ROADMAPS.find((r) => r.slug === slug)!;
    const knowMatch = raw.match(/(?:already know|know|experienced (?:in|with)|familiar with)\s+([^.;!?]+)/i);
    const knownTerms = knowMatch?.[1] ? parseListItems(knowMatch[1]).map((t) => t.toLowerCase()) : [];

    // Pick a tight, actionable 6–8 card plan (NOT a massive 18-item dump!) plus 1 starter project.
    const candidates = role.phases.flatMap((p) => p.topics.filter((t) => t.priority === "core"));
    const picked = candidates.slice(0, targetWeeks && targetWeeks <= 8 ? 6 : 8);

    const nextCards: CoachCard[] = picked.map((t) => {
      const hay = `${t.title} ${t.summary}`.toLowerCase();
      const alreadyKnown = knownTerms.some((k) => hay.includes(k));
      return {
        id: makeCardId(),
        title: t.title,
        kind: "skill",
        column: alreadyKnown ? "done" : "todo",
        hours: t.estHours,
        note: t.summary,
        practiceTask: t.practiceTask,
        resources: t.resources.slice(0, 3).map((r) => ({ title: r.title, url: r.url })),
      };
    });

    const firstProj = role.phases[0]?.milestoneProject;
    if (firstProj) {
      nextCards.push({
        id: makeCardId(),
        title: `Project: ${firstProj.title}`,
        kind: "project",
        column: "todo",
        hours: 8,
        note: firstProj.description,
        resources: [],
      });
    }

    cards = nextCards;
    goal = raw.length <= 120 ? raw : `Become a ${role.title}`;
    name = `${role.shortTitle} Plan`;
    if (hoursHit) weeklyHours = hoursHit;
    if (weeksHit) targetWeeks = weeksHit;

    const doneByKnown = cards.filter((c) => c.column === "done").length;
    const remHours = cards.filter((c) => c.column !== "done").reduce((a, c) => a + c.hours, 0);
    const estWks = Math.max(1, Math.ceil(remHours / Math.max(1, weeklyHours)));

    changes.push(`Drafted ${cards.length}-card ${role.shortTitle} board`);
    if (doneByKnown > 0) changes.push(`Marked ${doneByKnown} known topic(s) done`);

    const timelineWarning =
      targetWeeks && estWks > targetWeeks
        ? ` Note: at ${weeklyHours}h/wk that's ~${estWks} wks (longer than your ${targetWeeks}-week goal). Say "drop [topic]" or increase hours/week to trim it.`
        : ` At ${weeklyHours}h/wk you can finish in roughly ${estWks} weeks.`;

    const reply = `Drafted a focused ${cards.length}-card board for ${role.title}${
      doneByKnown > 0 ? ` and marked ${doneByKnown} topic(s) done based on what you already know` : ""
    }.${timelineWarning} Ask me to add, remove, prioritize, or swap anything.`;

    return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, reply, changes, now);
  }

  // 5. Pace / timeline adjustment only
  if ((hoursHit || weeksHit) && !/\b(add|remove|drop|delete|skip|mark|done|start|move|focus|prioritize)\b/i.test(lower)) {
    if (hoursHit) {
      weeklyHours = hoursHit;
      changes.push(`Pace → ${hoursHit}h/wk`);
    }
    if (weeksHit) {
      targetWeeks = weeksHit;
      changes.push(`Target → ${weeksHit} wks`);
    }
    const remHours = cards.filter((c) => c.column !== "done").reduce((a, c) => a + c.hours, 0);
    const estWks = remHours > 0 ? Math.max(1, Math.ceil(remHours / Math.max(1, weeklyHours))) : 0;
    const reply = `Updated your pace to ${weeklyHours}h/week${targetWeeks ? ` (target: ${targetWeeks} weeks)` : ""}. Remaining work: ~${remHours}h (~${estWks} weeks).${
      targetWeeks && estWks > targetWeeks
        ? ` That's ${estWks - targetWeeks} week(s) over target — want to drop or skip a topic?`
        : ""
    }`;
    return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, reply, changes, now);
  }

  // 6. Add a project card
  const projMatch = raw.match(/\b(?:add|create|give me)\s+(?:a\s+)?(?:mini[- ]?|capstone\s+|practice\s+)?project\s+(?:for|on|about|using)\s+(.+)/i);
  if (projMatch?.[1]) {
    const topic = projMatch[1].replace(/[.!?]+$/, "").trim();
    cards.unshift({
      id: makeCardId(),
      title: `Project: ${topic}`,
      kind: "project",
      column: "todo",
      hours: 8,
      note: `Build a small, working, tested project demonstrating ${topic} and publish the repo link in your notes.`,
      resources: [],
    });
    changes.push(`Added project: ${topic}`);
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `Added a hands-on project card for "${topic}" at the top of Up Next.`,
      changes,
      now,
    );
  }

  // 7. Mark already-known skills Done
  const knownMatch = raw.match(/(?:i\s+)?(?:already\s+)?(?:know|finished|completed|done with|mastered)\s+(.+)/i);
  if (knownMatch?.[1]) {
    const items = parseListItems(knownMatch[1]);
    const touched: string[] = [];
    for (const term of items) {
      const tl = term.toLowerCase();
      for (const c of cards) {
        if (c.title.toLowerCase().includes(tl) || c.note.toLowerCase().includes(tl)) {
          if (c.column !== "done") {
            c.column = "done";
            touched.push(c.title);
          }
        }
      }
    }
    if (touched.length > 0) {
      changes.push(`Marked ${touched.length} done`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Moved to Done: ${[...new Set(touched)].join(", ")}.`,
        changes,
        now,
      );
    }
  }

  // 8. Remove / drop / skip / delete cards
  const removeMatch = raw.match(/\b(?:remove|drop|delete|skip|cut)\s+(.+)/i);
  if (removeMatch?.[1]) {
    const items = parseListItems(removeMatch[1]);
    const removed: string[] = [];
    cards = cards.filter((c) => {
      const hit = items.some(
        (t) => c.title.toLowerCase().includes(t.toLowerCase()) || c.note.toLowerCase().includes(t.toLowerCase()),
      );
      if (hit) {
        removed.push(c.title);
        return false;
      }
      return true;
    });
    if (removed.length > 0) {
      changes.push(`Removed ${removed.length} card(s)`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Removed from your board: ${removed.join(", ")}.`,
        changes,
        now,
      );
    }
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `I couldn't find a card matching "${removeMatch[1].trim()}". Try naming part of the card title.`,
      [],
      now,
    );
  }

  // 9. Mark / set / start / move to Learning / Done / Todo
  const markMatch = raw.match(/\b(?:mark|set|flag)\s+(.+?)\s+(?:as\s+|to\s+)?(todo|up next|learning|in progress|done|complete|completed)\b/i);
  if (markMatch?.[1] && markMatch[2]) {
    const targetName = markMatch[1].replace(/[.!?]+$/, "").trim().toLowerCase();
    const destRaw = markMatch[2].toLowerCase();
    const dest: CardColumn =
      destRaw === "done" || destRaw === "complete" || destRaw === "completed"
        ? "done"
        : destRaw === "todo" || destRaw === "up next"
          ? "todo"
          : "learning";
    const touched: string[] = [];
    for (const c of cards) {
      if (c.title.toLowerCase().includes(targetName) || c.note.toLowerCase().includes(targetName)) {
        c.column = dest;
        touched.push(c.title);
      }
    }
    if (touched.length > 0) {
      const label = dest === "done" ? "Done" : dest === "todo" ? "Up Next" : "Learning";
      changes.push(`Marked ${touched.length} ${label}`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Moved to ${label}: ${touched.join(", ")}.`,
        changes,
        now,
      );
    }
  }

  const moveMatch = raw.match(/\b(?:start|begin|focus on|prioritize|move)\s+(.+?)(?:\s+to\s+(todo|up next|learning|in progress|done))?$/i);
  if (moveMatch?.[1]) {
    const targetName = moveMatch[1].replace(/[.!?]+$/, "").trim();
    const destRaw = moveMatch[2]?.toLowerCase() ?? "learning";
    const dest: CardColumn =
      destRaw === "done" ? "done" : destRaw === "todo" || destRaw === "up next" ? "todo" : "learning";
    const idx = cards.findIndex(
      (c) => c.title.toLowerCase().includes(targetName.toLowerCase()) || c.note.toLowerCase().includes(targetName.toLowerCase()),
    );
    if (idx >= 0) {
      const [card] = cards.splice(idx, 1);
      card!.column = dest;
      cards.unshift(card!);
      const label = dest === "done" ? "Done" : dest === "todo" ? "Up Next" : "Learning";
      changes.push(`Moved "${card!.title}" → ${label}`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Moved "${card!.title}" to the top of ${label}.`,
        changes,
        now,
      );
    }
  }

  // 10. Explicit add topics
  const addMatch = raw.match(/\b(?:add|include|also learn|throw in|put)\s+(.+)/i);
  if (addMatch?.[1]) {
    const items = parseListItems(addMatch[1]);
    const added: string[] = [];
    for (const term of items) {
      const info = findResourcesForTerm(term);
      const exists = cards.some((c) => c.title.toLowerCase() === info.title.toLowerCase());
      if (exists) continue;
      cards.push({
        id: makeCardId(),
        title: info.title,
        kind: "skill",
        column: "todo",
        hours: info.hours,
        note: info.note,
        practiceTask: info.practiceTask,
        resources: info.resources,
      });
      added.push(info.title);
    }
    if (added.length > 0) {
      changes.push(`Added ${added.length} card(s)`);
      return finalize(
        board,
        { name, goal, weeklyHours, targetWeeks, cards },
        raw,
        `Added to Up Next: ${added.join(", ")}.`,
        changes,
        now,
      );
    }
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      "Those topic(s) are already on your board.",
      [],
      now,
    );
  }

  // 11. Fallback: treat short unprefixed text as a custom card or coach hint
  if (raw.length <= 48 && !/\?$/.test(raw)) {
    const info = findResourcesForTerm(raw);
    cards.push({
      id: makeCardId(),
      title: info.title,
      kind: "skill",
      column: "todo",
      hours: info.hours,
      note: info.note,
      practiceTask: info.practiceTask,
      resources: info.resources,
    });
    changes.push(`Added "${info.title}"`);
    return finalize(
      board,
      { name, goal, weeklyHours, targetWeeks, cards },
      raw,
      `Added "${info.title}" to Up Next. You can also say things like "remove Docker", "mark SQL done", "I have 6h/week", or paste a full job description.`,
      changes,
      now,
    );
  }

  const helpReply =
    `I can update your board live. Try saying:\n• "I want to become a backend engineer in 10 weeks, 8h/week, I already know Python"\n• "Add Kafka and OpenTelemetry"\n• "Remove Git" or "Mark PostgreSQL done"\n• "Start Docker" or "I only have 5h/week"\n• "Add a project for Redis"\n• Or paste a full job description to add missing skills.`;
  return finalize(board, { name, goal, weeklyHours, targetWeeks, cards }, raw, helpReply, [], now);
}

function finalize(
  orig: CoachBoard,
  patch: Pick<CoachBoard, "name" | "goal" | "weeklyHours" | "targetWeeks" | "cards">,
  userText: string,
  reply: string,
  changes: string[],
  now: string,
) {
  return {
    board: {
      ...orig,
      ...patch,
      messages: [
        ...orig.messages,
        { id: `m-${Date.now()}-u`, role: "user" as const, text: userText, timestamp: now },
        { id: `m-${Date.now()}-c`, role: "coach" as const, text: reply, timestamp: now, changes },
      ].slice(-60),
      updatedAt: now,
    },
    reply,
    changes,
  };
}
