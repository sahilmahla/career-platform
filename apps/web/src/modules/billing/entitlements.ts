export type UserPlan = "free" | "sprint_7d" | "pro_monthly" | "pass_90d" | "lifetime";

export type UsageMetric =
  | "ats_checks"
  | "tailor_drafts"
  | "interview_sessions";

export interface PlanEntitlements {
  isPaid: boolean;
  label: string;
  shortLabel: string;
  coachBoards: number | null; // null = unlimited
  coachCardsPerBoard: number | null;
  coachServerAi: boolean;
  atsChecksPerMonth: number | null;
  resumeVersions: number | null;
  resumeTemplatesFreeCount: number | null;
  resumeDocxExport: boolean;
  trackerApps: number | null;
  tailorDraftsPerMonth: number | null;
  interviewSessionsPerMonth: number | null;
  csvExport: boolean;
}

const PAID_ENTITLEMENTS = {
  isPaid: true,
  coachBoards: null,
  coachCardsPerBoard: null,
  coachServerAi: true,
  atsChecksPerMonth: null,
  resumeVersions: null,
  resumeTemplatesFreeCount: null,
  resumeDocxExport: true,
  trackerApps: null,
  tailorDraftsPerMonth: null,
  interviewSessionsPerMonth: null,
  csvExport: true,
} as const;

export const FREE_ENTITLEMENTS: PlanEntitlements = {
  isPaid: false,
  label: "Free",
  shortLabel: "Free",
  coachBoards: 1,
  coachCardsPerBoard: 10,
  coachServerAi: false,
  atsChecksPerMonth: 3,
  resumeVersions: 1,
  resumeTemplatesFreeCount: 12,
  resumeDocxExport: false,
  trackerApps: 15,
  tailorDraftsPerMonth: 2,
  interviewSessionsPerMonth: 3,
  csvExport: false,
};

export const PLAN_DURATION_DAYS: Record<Exclude<UserPlan, "free">, number> = {
  sprint_7d: 7,
  pro_monthly: 30,
  pass_90d: 90,
  lifetime: 36_500,
};

export function normalizePlan(raw: unknown): UserPlan {
  if (raw === "sprint_7d" || raw === "pro_monthly" || raw === "pass_90d" || raw === "lifetime") {
    return raw;
  }
  return "free";
}

export function isPlanActive(
  plan: UserPlan,
  planExpiresAt: string | null | undefined,
  nowMs = Date.now(),
): boolean {
  if (plan === "free") return false;
  if (!planExpiresAt) return true;
  const exp = Date.parse(planExpiresAt);
  if (Number.isNaN(exp)) return true;
  return exp > nowMs;
}

export function effectivePlan(
  plan: UserPlan,
  planExpiresAt?: string | null,
  nowMs = Date.now(),
): UserPlan {
  return isPlanActive(plan, planExpiresAt, nowMs) ? plan : "free";
}

export function formatPlanLabel(plan: UserPlan, short = false): string {
  switch (plan) {
    case "sprint_7d":
      return short ? "Sprint" : "7-Day Sprint";
    case "pass_90d":
      return short ? "90d Pass" : "90-Day Pass";
    case "pro_monthly":
      return short ? "Pro" : "Pro Monthly";
    case "lifetime":
      return short ? "Lifetime" : "Lifetime Access";
    default:
      return "Free";
  }
}

export function getEntitlements(
  plan: UserPlan,
  planExpiresAt?: string | null,
  nowMs = Date.now(),
): PlanEntitlements {
  const active = effectivePlan(plan, planExpiresAt, nowMs);
  if (active === "free") return FREE_ENTITLEMENTS;
  return {
    ...PAID_ENTITLEMENTS,
    label: formatPlanLabel(active, false),
    shortLabel: formatPlanLabel(active, true),
  };
}

export function checkNumericLimit(
  limit: number | null,
  used: number,
): { allowed: boolean; limit: number | null; used: number; remaining: number | null } {
  if (limit === null) {
    return { allowed: true, limit: null, used, remaining: null };
  }
  return {
    allowed: used < limit,
    limit,
    used,
    remaining: Math.max(0, limit - used),
  };
}

export function currentPeriodYm(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const USAGE_STORAGE_KEY = "cp_monthly_usage_v1";

type UsageMap = Record<string, Partial<Record<UsageMetric, number>>>;

export function getLocalUsage(metric: UsageMetric, period = currentPeriodYm()): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(USAGE_STORAGE_KEY);
    if (!raw) return 0;
    const map = JSON.parse(raw) as UsageMap;
    const val = map[period]?.[metric];
    return typeof val === "number" && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function incrementLocalUsage(metric: UsageMetric, period = currentPeriodYm()): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(USAGE_STORAGE_KEY);
    const map: UsageMap = raw ? (JSON.parse(raw) as UsageMap) : {};
    const bucket = map[period] ?? {};
    const next = (bucket[metric] ?? 0) + 1;
    bucket[metric] = next;
    // Keep only the current period and one previous month to avoid storage bloat.
    const nextMap: UsageMap = { [period]: bucket };
    window.localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(nextMap));
    return next;
  } catch {
    return 0;
  }
}
