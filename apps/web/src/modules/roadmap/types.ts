export type TopicStatus = "not_started" | "learning" | "practiced" | "mastered" | "skipped";
export type TopicPriority = "core" | "recommended" | "optional";
export type ResourceType = "docs" | "course" | "book" | "guide" | "lab" | "video" | "spec";

export interface RoadmapResource {
  title: string;
  url: string;
  type: ResourceType;
  cost: "Free" | "Free tier" | "Paid";
  note?: string;
}

export interface RoadmapTopic {
  id: string;
  title: string;
  summary: string;
  priority: TopicPriority;
  estHours: number;
  subtopics: string[];
  practiceTask: string;
  interviewCheck: string;
  resources: RoadmapResource[];
}

export interface MilestoneProject {
  title: string;
  description: string;
  deliverables: string[];
}

export interface RoadmapPhase {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  estWeeks: string;
  milestoneProject: MilestoneProject;
  topics: RoadmapTopic[];
}

export interface RoleRoadmap {
  slug: string;
  title: string;
  shortTitle: string;
  category: "Engineering" | "AI & Data" | "Infrastructure" | "Security & Product";
  tagline: string;
  levelRange: string;
  overview: string;
  targetRoles: string[];
  coreStack: string[];
  interviewSlug?: string;
  jobQuery: string;
  phases: RoadmapPhase[];
}

export interface StudyLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  roleSlug: string;
  topicId?: string;
  topicTitle: string;
  hours: number;
  note: string;
}

export interface TopicProgressRecord {
  status: TopicStatus;
  subtopicsDone: string[]; // indices or exact strings
  note: string;
  proofUrl: string;
  updatedAt: string;
}

export interface RoadmapStoreState {
  version: 2;
  activeRole: string;
  weeklyHours: number;
  topics: Record<string, TopicProgressRecord>;
  projectsDone: Record<string, boolean>;
  studyLogs: StudyLogEntry[];
}
