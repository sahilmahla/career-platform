"use client";

import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ThemeSegment } from "@/components/ThemeProvider";
import {
  formatPlanLabel,
  getLocalUsage,
  type UserPlan,
} from "@/modules/billing/entitlements";

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

const PLAN_OPTIONS: UserPlan[] = ["free", "sprint_7d", "pass_90d", "pro_monthly"];

export function AccountPanel() {
  const {
    user,
    dbConfigured,
    activePlan,
    entitlements,
    usageVersion,
    signIn,
    register,
    signOut,
    deleteAccount,
    setPreviewPlan,
    openUpgradeModal,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [counts, setCounts] = useState({
    ats: 0,
    tailor: 0,
    interview: 0,
    coachBoards: 0,
    trackerApps: 0,
  });

  useEffect(() => {
    try {
      const boards = JSON.parse(localStorage.getItem("cp_coach_boards_v1") || "[]");
      const apps = JSON.parse(localStorage.getItem("cp_local_applications") || "[]");
      setCounts({
        ats: getLocalUsage("ats_checks"),
        tailor: getLocalUsage("tailor_drafts"),
        interview: getLocalUsage("interview_sessions"),
        coachBoards: Array.isArray(boards) ? boards.length : 0,
        trackerApps: Array.isArray(apps) ? apps.length : 0,
      });
    } catch {
      // ignore
    }
  }, [usageVersion, activePlan]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    const res =
      mode === "register"
        ? await register(email, password, displayName)
        : await signIn(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Authentication failed.");
      return;
    }
    setPassword("");
    setMessage(mode === "register" ? "Account created." : "Signed in.");
  }

  async function handleLogout() {
    await signOut();
    setMessage("Signed out.");
  }

  async function handleDeleteAccount() {
    if (!window.confirm("Permanently delete your account, resumes, and tracked applications?")) {
      return;
    }
    const res = await deleteAccount();
    if (res.ok) {
      setMessage("Account and associated data deleted.");
    } else {
      setError(res.error ?? "Could not delete account right now.");
    }
  }

  function exportWorkspaceBundle() {
    const keys = [
      "cp_resume_studio_v3_versions",
      "cp_resume_draft",
      "cp_local_applications",
      "cp_offer_compare",
      "cp_job_alerts",
      "cp_interview_story_bank",
      "cp_interview_readiness",
      "cp_coach_boards_v1",
      "cp_roadmap_v2_state",
      "cp_roadmap_done",
      "cp_roadmap_notes",
      "cp_employer_inbox",
      "cp_employer_jobs",
      "cp_employer_workspace",
    ];
    const data: Record<string, unknown> = { exportedAt: new Date().toISOString() };
    for (const k of keys) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          try {
            data[k] = JSON.parse(raw);
          } catch {
            data[k] = raw;
          }
        }
      } catch {
        // ignore
      }
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prooffit-workspace-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage("Exported portable JSON backup of your browser workspace.");
  }

  const meters: Array<{ label: string; used: number; limit: number | null }> = [
    { label: "ATS checks (this month)", used: counts.ats, limit: entitlements.atsChecksPerMonth },
    { label: "Coach boards", used: counts.coachBoards, limit: entitlements.coachBoards },
    { label: "Tracked applications", used: counts.trackerApps, limit: entitlements.trackerApps },
    { label: "Tailor drafts (this month)", used: counts.tailor, limit: entitlements.tailorDraftsPerMonth },
    { label: "Interview rounds (this month)", used: counts.interview, limit: entitlements.interviewSessionsPerMonth },
  ];

  return (
    <div className="max-w-2xl space-y-5">
      {!dbConfigured && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-950">
          PostgreSQL is not connected yet (<code className="font-mono text-xs">DATABASE_URL</code> unset).
          Accounts and plan switching below run in <strong>local preview mode</strong> inside your browser so you can test sign-in and every Free vs. Paid gate immediately.
        </div>
      )}

      {/* Active Plan & Usage Meters */}
      <div className="panel space-y-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Current plan
            </p>
            <div className="mt-1 flex items-center gap-2">
              <p className="font-serif text-3xl leading-none text-[#111110]">
                {formatPlanLabel(activePlan)}
              </p>
              {user?.isPreview && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] text-amber-900">
                  preview
                </span>
              )}
            </div>
            {user?.planExpiresAt && activePlan !== "free" && (
              <p className="mt-1 text-xs text-[#5c5c57]">
                Active until {new Date(user.planExpiresAt).toLocaleDateString()}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/pricing"
              className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              Compare plans
            </Link>
            {!entitlements.isPaid && (
              <button
                type="button"
                onClick={() => openUpgradeModal("Choose a pass to unlock unlimited tools.")}
                className="inline-flex items-center gap-1 rounded-md bg-[#163a2e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
              >
                <Sparkles className="h-3.5 w-3.5" /> Upgrade
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-3 border-t border-[#e2e1dc] pt-4 sm:grid-cols-2">
          {meters.map((m) => {
            const pct = m.limit ? Math.min(100, Math.round((m.used / m.limit) * 100)) : 100;
            const hit = m.limit !== null && m.used >= m.limit;
            return (
              <div key={m.label} className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#5c5c57]">{m.label}</span>
                  <span className={`font-mono text-[11px] font-semibold tabular-nums ${hit ? "text-amber-700" : "text-[#111110]"}`}>
                    {m.limit === null ? `${m.used} / ∞` : `${m.used} / ${m.limit}`}
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e2e1dc]">
                  <div
                    className={`h-full rounded-full ${hit ? "bg-amber-600" : m.limit === null ? "bg-[#163a2e]/40" : "bg-[#163a2e]"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {!dbConfigured && (
          <div className="border-t border-[#e2e1dc] pt-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
              Test Free vs Paid (local preview only — disabled when PostgreSQL is connected)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PLAN_OPTIONS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPreviewPlan(p);
                    setMessage(`Previewing ${formatPlanLabel(p)} plan locally.`);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    activePlan === p
                      ? "border-[#163a2e] bg-[#163a2e] text-white"
                      : "border-[#e2e1dc] bg-white text-[#111110] hover:bg-[#f2f2ee]"
                  }`}
                >
                  {formatPlanLabel(p)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Account Card / Auth Form */}
      {user ? (
        <div className="panel space-y-4 p-6">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Signed in as
            </p>
            <p className="mt-1 font-serif text-2xl text-[#111110]">
              {user.displayName || user.email}
            </p>
            <p className="text-[13px] text-[#5c5c57]">{user.email}</p>
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-[#e2e1dc] pt-4">
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-[13px] font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteAccount()}
              className="rounded-md border border-rose-300 bg-white px-4 py-2 text-[13px] font-medium text-rose-700 hover:bg-rose-50"
            >
              Delete account &amp; data
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="panel space-y-4 p-6">
          <div className="grid grid-cols-2 rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`rounded-[4px] py-1.5 transition ${
                mode === "register" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
              }`}
            >
              Create account
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`rounded-[4px] py-1.5 transition ${
                mode === "login" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
              }`}
            >
              Sign in
            </button>
          </div>

          {mode === "register" && (
            <label className="block">
              <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
                Name
              </span>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className={INPUT_CLS} />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Email
            </span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT_CLS} />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
              Password
            </span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT_CLS}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-50"
          >
            {busy ? "Please wait…" : mode === "register" ? "Create free account" : "Sign in"}
          </button>
        </form>
      )}

      {/* Appearance */}
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[13px] font-semibold text-[#111110]">Appearance</p>
          <p className="text-xs text-[#5c5c57]">Switch between Day mode, Night mode, or follow your OS.</p>
        </div>
        <ThemeSegment />
      </div>

      {/* GDPR Portability */}
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[13px] font-semibold text-[#111110]">Data portability (GDPR / DPDP)</p>
          <p className="text-xs text-[#5c5c57]">Download all local resumes, tracker items, Coach boards, stories, and notes.</p>
        </div>
        <button
          type="button"
          onClick={exportWorkspaceBundle}
          className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
        >
          Export JSON
        </button>
      </div>

      {message && <p className="text-[13px] font-medium text-[#163a2e]">{message}</p>}
      {error && <p className="text-[13px] font-medium text-rose-700">{error}</p>}
    </div>
  );
}
