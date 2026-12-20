import { ROLE_ROADMAPS_1 } from "./roles-data-1";
import { ROLE_ROADMAPS_2 } from "./roles-data-2";
import { ROLE_ROADMAPS_3 } from "./roles-data-3";
import { ROLE_ROADMAPS_4 } from "./roles-data-4";
import type {
  RoadmapStoreState,
  RoadmapTopic,
  RoleRoadmap,
  StudyLogEntry,
  TopicProgressRecord,
  TopicStatus,
} from "./types";

export const ROLE_ROADMAPS: RoleRoadmap[] = [
  ...ROLE_ROADMAPS_1,
  ...ROLE_ROADMAPS_2,
  ...ROLE_ROADMAPS_3,
  ...ROLE_ROADMAPS_4,
];

export const ROADMAP_STORAGE_KEY = "cp_roadmap_v2_state";

export const DEFAULT_ROADMAP_STATE: RoadmapStoreState = {
  version: 2,
  activeRole: "backend-engineer",
  weeklyHours: 8,
  topics: {},
  projectsDone: {},
  studyLogs: [],
};

export const EMPTY_TOPIC_PROGRESS: TopicProgressRecord = {
  status: "not_started",
  subtopicsDone: [],
  note: "",
  proofUrl: "",
  updatedAt: "",
};

export function getRoleRoadmap(slug: string): RoleRoadmap {
  return ROLE_ROADMAPS.find((r) => r.slug === slug) ?? ROLE_ROADMAPS[0]!;
}

export function flattenRoleTopics(roadmap: RoleRoadmap): Array<RoadmapTopic & { phaseId: string; phaseNumber: number; phaseTitle: string }> {
  return roadmap.phases.flatMap((phase) =>
    phase.topics.map((topic) => ({
      ...topic,
      phaseId: phase.id,
      phaseNumber: phase.number,
      phaseTitle: phase.title,
    }))
  );
}

export function getTopicProgress(state: RoadmapStoreState, topicId: string): TopicProgressRecord {
  return state.topics[topicId] ?? EMPTY_TOPIC_PROGRESS;
}

export interface RoadmapStats {
  totalTopics: number;
  activeTopics: number; // excludes skipped
  totalHours: number;
  remainingHours: number;
  estimatedWeeks: number;
  targetDateLabel: string;
  counts: Record<TopicStatus, number>;
  completionPct: number; // mastered + practiced weighted
  masteredPct: number;
  projectsTotal: number;
  projectsDone: number;
  subtopicsTotal: number;
  subtopicsDone: number;
}

export function computeRoadmapStats(roadmap: RoleRoadmap, state: RoadmapStoreState, now = new Date()): RoadmapStats {
  const topics = flattenRoleTopics(roadmap);
  const counts: Record<TopicStatus, number> = {
    not_started: 0,
    learning: 0,
    practiced: 0,
    mastered: 0,
    skipped: 0,
  };

  let totalHours = 0;
  let remainingHours = 0;
  let weightedDone = 0;
  let subtopicsTotal = 0;
  let subtopicsDone = 0;

  for (const topic of topics) {
    const rec = getTopicProgress(state, topic.id);
    counts[rec.status] += 1;
    subtopicsTotal += topic.subtopics.length;
    subtopicsDone += Math.min(topic.subtopics.length, rec.subtopicsDone.length);

    if (rec.status === "skipped") continue;
    totalHours += topic.estHours;

    if (rec.status === "mastered") {
      weightedDone += 1;
    } else if (rec.status === "practiced") {
      weightedDone += 0.75;
      remainingHours += Math.round(topic.estHours * 0.25);
    } else if (rec.status === "learning") {
      weightedDone += 0.3;
      remainingHours += Math.round(topic.estHours * 0.7);
    } else {
      remainingHours += topic.estHours;
    }
  }

  const activeTopics = topics.length - counts.skipped;
  const weekly = Math.max(1, state.weeklyHours || 8);
  const estimatedWeeks = remainingHours > 0 ? Math.max(1, Math.ceil(remainingHours / weekly)) : 0;

  const target = new Date(now.getTime() + estimatedWeeks * 7 * 24 * 60 * 60 * 1000);
  const targetDateLabel =
    estimatedWeeks === 0
      ? "Complete"
      : target.toLocaleDateString("en-US", { month: "short", year: "numeric" });

  const projectsTotal = roadmap.phases.length;
  const projectsDone = roadmap.phases.filter((p) => state.projectsDone[p.id]).length;

  return {
    totalTopics: topics.length,
    activeTopics,
    totalHours,
    remainingHours,
    estimatedWeeks,
    targetDateLabel,
    counts,
    completionPct: activeTopics > 0 ? Math.round((weightedDone / activeTopics) * 100) : 0,
    masteredPct: activeTopics > 0 ? Math.round((counts.mastered / activeTopics) * 100) : 0,
    projectsTotal,
    projectsDone,
    subtopicsTotal,
    subtopicsDone,
  };
}

export function matchGapSkillsToRoadmap(roadmap: RoleRoadmap, gapSkills: string[]): Record<string, string[]> {
  const cleaned = [...new Set(gapSkills.map((s) => s.trim().toLowerCase()).filter((s) => s.length >= 2))];
  const matches: Record<string, string[]> = {};
  if (cleaned.length === 0) return matches;

  for (const phase of roadmap.phases) {
    for (const topic of phase.topics) {
      const haystack = [topic.title, topic.summary, ...topic.subtopics, topic.practiceTask].join(" ").toLowerCase();
      const hit = cleaned.filter((skill) => {
        const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = skill.length <= 3 ? new RegExp(`\\b${escaped}\\b`, "i") : new RegExp(escaped, "i");
        return re.test(haystack);
      });
      if (hit.length > 0) matches[topic.id] = hit;
    }
  }
  return matches;
}

export function computeStudyStreak(logs: StudyLogEntry[], todayIso?: string): { totalHours: number; activeDays: number; currentStreak: number } {
  const totalHours = Math.round(logs.reduce((acc, l) => acc + (Number(l.hours) || 0), 0) * 10) / 10;
  const daySet = new Set(logs.map((l) => l.date).filter(Boolean));
  const activeDays = daySet.size;
  if (activeDays === 0) return { totalHours: 0, activeDays: 0, currentStreak: 0 };

  const today = todayIso ? new Date(`${todayIso}T00:00:00Z`) : new Date();
  const toIso = (d: Date) => d.toISOString().slice(0, 10);

  let cursor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  if (!daySet.has(toIso(cursor))) {
    cursor = new Date(cursor.getTime() - 86400000);
  }
  let currentStreak = 0;
  while (daySet.has(toIso(cursor))) {
    currentStreak += 1;
    cursor = new Date(cursor.getTime() - 86400000);
  }

  return { totalHours, activeDays, currentStreak };
}

export function exportRoadmapMarkdown(roadmap: RoleRoadmap, state: RoadmapStoreState): string {
  const stats = computeRoadmapStats(roadmap, state);
  const lines: string[] = [
    `# ${roadmap.title} — Learning Roadmap`,
    "",
    `> ${roadmap.tagline}`,
    "",
    `- **Progress:** ${stats.completionPct}% weighted (${stats.counts.mastered}/${stats.activeTopics} mastered, ${stats.counts.practiced} practiced, ${stats.counts.learning} learning)`,
    `- **Remaining Effort:** ~${stats.remainingHours}h (~${stats.estimatedWeeks} wks at ${state.weeklyHours}h/wk, target ${stats.targetDateLabel})`,
    `- **Core Stack:** ${roadmap.coreStack.join(" · ")}`,
    "",
  ];

  for (const phase of roadmap.phases) {
    lines.push(`## Phase ${phase.number}: ${phase.title} (${phase.estWeeks})`);
    lines.push("");
    lines.push(phase.subtitle);
    lines.push("");
    for (const topic of phase.topics) {
      const rec = getTopicProgress(state, topic.id);
      const box = rec.status === "mastered" ? "[x]" : rec.status === "skipped" ? "[-]" : "[ ]";
      lines.push(`### ${box} ${topic.title} (${topic.priority}, ~${topic.estHours}h, status: ${rec.status})`);
      lines.push("");
      lines.push(topic.summary);
      lines.push("");
      lines.push("**Topics to know:**");
      for (const sub of topic.subtopics) {
        const subDone = rec.subtopicsDone.includes(sub) ? "[x]" : "[ ]";
        lines.push(`- ${subDone} ${sub}`);
      }
      lines.push("");
      lines.push(`**Hands-on task:** ${topic.practiceTask}`);
      lines.push(`**Interview check:** ${topic.interviewCheck}`);
      if (rec.proofUrl) lines.push(`**Proof of work:** ${rec.proofUrl}`);
      if (rec.note) lines.push(`**Notes:** ${rec.note}`);
      lines.push("**Resources:**");
      for (const r of topic.resources) {
        lines.push(`- [${r.title}](${r.url}) (${r.type}, ${r.cost})`);
      }
      lines.push("");
    }
    const pDone = state.projectsDone[phase.id] ? "[x]" : "[ ]";
    lines.push(`#### ${pDone} Phase ${phase.number} Capstone: ${phase.milestoneProject.title}`);
    lines.push(phase.milestoneProject.description);
    for (const d of phase.milestoneProject.deliverables) lines.push(`- ${d}`);
    lines.push("");
  }

  return lines.join("\n");
}
