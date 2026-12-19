"use client";

import { useEffect, useState } from "react";

interface UserInfo {
  id: string;
  email: string;
  displayName: string | null;
  plan: string;
}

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

  return (
    <div className="max-w-lg space-y-5">
      {dbConfigured === false && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          PostgreSQL is not connected yet (<code>DATABASE_URL</code> unset). The ATS checker, job
          board, resume studio, tailorer, and local tracker all work without an account. Set{" "}
          <code>DATABASE_URL</code> and run <code>npm run db:migrate</code> to enable cloud-synced
          accounts.
        </div>
      )}

      {user ? (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Signed in as</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {user.displayName || user.email}
            </p>
            <p className="text-sm text-slate-600">{user.email}</p>
            <p className="mt-2 inline-block rounded-full bg-teal-50 px-3 py-0.5 text-xs font-medium text-teal-800">
              Plan: {user.plan}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteAccount()}
              className="rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              Delete account &amp; data
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex gap-2 rounded-lg bg-slate-100 p-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => setMode("register")}
              className={`flex-1 rounded-md py-1.5 ${
                mode === "register" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              Create account
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              className={`flex-1 rounded-md py-1.5 ${
                mode === "login" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              Sign in
            </button>
          </div>

          {mode === "register" && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700">Name</span>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-700">Password</span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            {mode === "register" ? "Create free account" : "Sign in"}
          </button>
        </form>
      )}

      {message && <p className="text-sm font-medium text-teal-700">{message}</p>}
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}
