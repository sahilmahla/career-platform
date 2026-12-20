"use client";

import { useEffect, useState } from "react";

interface UserInfo {
  id: string;
  email: string;
  displayName: string | null;
  plan: string;
}

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

export function AccountPanel() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [dbConfigured, setDbConfigured] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setDbConfigured(Boolean(data.dbConfigured));
      setUser(data.user ?? null);
    } catch {
      setDbConfigured(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
    const payload =
      mode === "register" ? { email, password, displayName: displayName || undefined } : { email, password };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data?.error?.message ?? "Authentication failed.");
      return;
    }
    setUser(data.user as UserInfo);
    setPassword("");
    setMessage(mode === "register" ? "Account created." : "Signed in.");
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMessage("Signed out.");
  }

  async function handleDeleteAccount() {
    if (!window.confirm("Permanently delete your account, resumes, and tracked applications?")) {
      return;
    }
    const res = await fetch("/api/auth/account", { method: "DELETE" });
    if (res.ok) {
      setUser(null);
      setMessage("Account and associated data deleted.");
    } else {
      setError("Could not delete account right now.");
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
          try { data[k] = JSON.parse(raw); } catch { data[k] = raw; }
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

  return (
    <div className="max-w-lg space-y-5">
      <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[13px] font-semibold text-[#111110]">Data portability (GDPR / DPDP)</p>
          <p className="text-xs text-[#5c5c57]">Download all local resumes, tracker items, stories, and notes.</p>
        </div>
        <button
          type="button"
          onClick={exportWorkspaceBundle}
          className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
        >
          Export JSON
        </button>
      </div>
      {dbConfigured === false && (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-950">
          PostgreSQL is not connected yet (<code className="font-mono text-xs">DATABASE_URL</code> unset).
          The ATS checker, job board, resume studio, tailorer, and local tracker all work without an
          account. Set <code className="font-mono text-xs">DATABASE_URL</code> and run migrations to
          enable synced accounts.
        </div>
      )}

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
            <p className="mt-2 inline-block rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#163a2e]">
              Plan: {user.plan}
            </p>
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
            className="w-full rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e]"
          >
            {mode === "register" ? "Create free account" : "Sign in"}
          </button>
        </form>
      )}

      {message && <p className="text-[13px] font-medium text-[#163a2e]">{message}</p>}
      {error && <p className="text-[13px] font-medium text-rose-700">{error}</p>}
    </div>
  );
}
