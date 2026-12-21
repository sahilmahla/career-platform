"use client";

import {
  Check,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRegion } from "@/components/RegionProvider";
import {
  PLAN_DURATION_DAYS,
  effectivePlan,
  formatPlanLabel,
  getEntitlements,
  normalizePlan,
  type PlanEntitlements,
  type UserPlan,
} from "@/modules/billing/entitlements";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  plan: UserPlan;
  planExpiresAt: string | null;
  isPreview?: boolean;
}

const LOCAL_AUTH_KEY = "cp_local_auth_v1";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  dbConfigured: boolean;
  billingConfigured: boolean;
  activePlan: UserPlan;
  entitlements: PlanEntitlements;
  usageVersion: number;
  bumpUsage: () => void;
  refreshAuth: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (
    email: string,
    password: string,
    displayName?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  setPreviewPlan: (plan: UserPlan) => void;
  openAuthModal: (mode?: "login" | "register", reason?: string) => void;
  openUpgradeModal: (reason?: string, defaultPlan?: Exclude<UserPlan, "free">) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

function readLocalUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (!parsed || typeof parsed.email !== "string" || !parsed.email) return null;
    return {
      id: typeof parsed.id === "string" ? parsed.id : "local-user",
      email: parsed.email,
      displayName: typeof parsed.displayName === "string" ? parsed.displayName : null,
      plan: normalizePlan(parsed.plan),
      planExpiresAt: typeof parsed.planExpiresAt === "string" ? parsed.planExpiresAt : null,
      isPreview: true,
    };
  } catch {
    return null;
  }
}

function writeLocalUser(user: AuthUser | null) {
  try {
    if (!user) {
      localStorage.removeItem(LOCAL_AUTH_KEY);
    } else {
      localStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(user));
    }
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(false);
  const [billingConfigured, setBillingConfigured] = useState(false);
  const [usageVersion, setUsageVersion] = useState(0);

  const [authModal, setAuthModal] = useState<{ open: boolean; mode: "login" | "register"; reason?: string }>({
    open: false,
    mode: "register",
  });
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    reason?: string;
    plan: Exclude<UserPlan, "free">;
  }>({
    open: false,
    plan: "pass_90d",
  });

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) {
        setDbConfigured(false);
        setUser(readLocalUser());
        setLoading(false);
        return;
      }
      const data = (await res.json()) as {
        dbConfigured?: boolean;
        billingConfigured?: boolean;
        user?: AuthUser | null;
      };
      const hasDb = Boolean(data.dbConfigured);
      setDbConfigured(hasDb);
      setBillingConfigured(Boolean(data.billingConfigured));
      if (hasDb) {
        setUser(
          data.user
            ? {
                ...data.user,
                plan: normalizePlan(data.user.plan),
                isPreview: false,
              }
            : null,
        );
      } else {
        setUser(readLocalUser());
      }
    } catch {
      setDbConfigured(false);
      setUser(readLocalUser());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const bumpUsage = useCallback(() => setUsageVersion((v) => v + 1), []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: "Email and password are required." };
      }

      if (!dbConfigured) {
        const existing = readLocalUser();
        const next: AuthUser = {
          id: existing?.email === cleanEmail ? existing.id : `local-${Date.now()}`,
          email: cleanEmail,
          displayName:
            existing?.email === cleanEmail && existing.displayName
              ? existing.displayName
              : cleanEmail.split("@")[0] ?? "Candidate",
          plan: existing?.email === cleanEmail ? existing.plan : "free",
          planExpiresAt: existing?.email === cleanEmail ? existing.planExpiresAt : null,
          isPreview: true,
        };
        writeLocalUser(next);
        setUser(next);
        return { ok: true };
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: { message?: string } };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error?.message ?? "Invalid email or password." };
      }
      setUser({ ...data.user, plan: normalizePlan(data.user.plan), isPreview: false });
      return { ok: true };
    },
    [dbConfigured],
  );

  const register = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || password.length < 8) {
        return { ok: false, error: "Use a valid email and a password of at least 8 characters." };
      }

      if (!dbConfigured) {
        const next: AuthUser = {
          id: `local-${Date.now()}`,
          email: cleanEmail,
          displayName: displayName?.trim() || cleanEmail.split("@")[0] || "Candidate",
          plan: "free",
          planExpiresAt: null,
          isPreview: true,
        };
        writeLocalUser(next);
        setUser(next);
        return { ok: true };
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          displayName: displayName?.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: { message?: string } };
      if (!res.ok || !data.user) {
        return { ok: false, error: data.error?.message ?? "Could not create account." };
      }
      setUser({ ...data.user, plan: normalizePlan(data.user.plan), isPreview: false });
      return { ok: true };
    },
    [dbConfigured],
  );

  const signOut = useCallback(async () => {
    if (dbConfigured) {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    } else {
      writeLocalUser(null);
    }
    setUser(null);
  }, [dbConfigured]);

  const deleteAccount = useCallback(async () => {
    if (!dbConfigured) {
      writeLocalUser(null);
      setUser(null);
      return { ok: true };
    }
    const res = await fetch("/api/auth/account", { method: "DELETE" });
    if (!res.ok) {
      return { ok: false, error: "Could not delete account right now." };
    }
    setUser(null);
    return { ok: true };
  }, [dbConfigured]);

  // STRICT SAFETY: Only changes local preview state when no PostgreSQL DB is attached.
  const setPreviewPlan = useCallback(
    (plan: UserPlan) => {
      if (dbConfigured) return;
      const safePlan = normalizePlan(plan);
      const base: AuthUser =
        user ?? {
          id: `local-${Date.now()}`,
          email: "preview@local.test",
          displayName: "Local Preview",
          plan: "free",
          planExpiresAt: null,
          isPreview: true,
        };
      const expiresAt =
        safePlan === "free"
          ? null
          : new Date(Date.now() + PLAN_DURATION_DAYS[safePlan] * 86_400_000).toISOString();
      const next: AuthUser = { ...base, plan: safePlan, planExpiresAt: expiresAt, isPreview: true };
      writeLocalUser(next);
      setUser(next);
    },
    [dbConfigured, user],
  );

  const openAuthModal = useCallback((mode: "login" | "register" = "register", reason?: string) => {
    setUpgradeModal((s) => ({ ...s, open: false }));
    setAuthModal({ open: true, mode, reason });
  }, []);

  const openUpgradeModal = useCallback(
    (reason?: string, defaultPlan: Exclude<UserPlan, "free"> = "pass_90d") => {
      setAuthModal((s) => ({ ...s, open: false }));
      setUpgradeModal({ open: true, reason, plan: defaultPlan });
    },
    [],
  );

  const activePlan = effectivePlan(user?.plan ?? "free", user?.planExpiresAt ?? null);
  const entitlements = getEntitlements(user?.plan ?? "free", user?.planExpiresAt ?? null);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        dbConfigured,
        billingConfigured,
        activePlan,
        entitlements,
        usageVersion,
        bumpUsage,
        refreshAuth,
        signIn,
        register,
        signOut,
        deleteAccount,
        setPreviewPlan,
        openAuthModal,
        openUpgradeModal,
      }}
    >
      {children}
      {authModal.open && (
        <AuthModalDialog
          initialMode={authModal.mode}
          reason={authModal.reason}
          onClose={() => setAuthModal((s) => ({ ...s, open: false }))}
        />
      )}
      {upgradeModal.open && (
        <UpgradeModalDialog
          initialPlan={upgradeModal.plan}
          reason={upgradeModal.reason}
          onClose={() => setUpgradeModal((s) => ({ ...s, open: false }))}
        />
      )}
    </AuthContext.Provider>
  );
}

function AuthModalDialog({
  initialMode,
  reason,
  onClose,
}: {
  initialMode: "login" | "register";
  reason?: string;
  onClose: () => void;
}) {
  const { dbConfigured, signIn, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/30 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Account sign in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[12px] border border-[#e2e1dc] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-3xl leading-none text-[#111110]">
              {mode === "register" ? "Create account" : "Sign in"}
            </h2>
            {reason ? (
              <p className="mt-1.5 text-xs text-[#5c5c57]">{reason}</p>
            ) : (
              <p className="mt-1.5 text-xs text-[#5c5c57]">
                Track your free quota, saved plans, and paid pass across tools.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="rounded p-1 text-[#5c5c57] hover:bg-[#f2f2ee]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!dbConfigured && (
          <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
            Local preview mode: PostgreSQL (<code className="font-mono">DATABASE_URL</code>) is not attached yet. Accounts created here stay in your browser so you can test sign-in and free/paid gating immediately.
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`rounded-[4px] py-1.5 transition ${
              mode === "register" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
            }`}
          >
            Create account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-[4px] py-1.5 transition ${
              mode === "login" ? "bg-white text-[#111110]" : "text-[#5c5c57]"
            }`}
          >
            Sign in
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-4 space-y-3">
          {mode === "register" && (
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                Full name
              </span>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] outline-none focus:border-[#163a2e]"
              />
            </label>
          )}
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] outline-none focus:border-[#163a2e]"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              Password
            </span>
            <input
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "At least 8 characters" : "Your password"}
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] outline-none focus:border-[#163a2e]"
            />
          </label>

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-50"
          >
            {busy ? "Please wait…" : mode === "register" ? "Create free account" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}

function UpgradeModalDialog({
  initialPlan,
  reason,
  onClose,
}: {
  initialPlan: Exclude<UserPlan, "free">;
  reason?: string;
  onClose: () => void;
}) {
  const { region, pricing } = useRegion();
  const { user, dbConfigured, activePlan, setPreviewPlan, openAuthModal } = useAuth();
  const [selected, setSelected] = useState<Exclude<UserPlan, "free">>(initialPlan);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const options: Array<{
    id: Exclude<UserPlan, "free">;
    title: string;
    price: string;
    period: string;
    badge?: string;
  }> = [
    { id: "sprint_7d", title: "7-Day Sprint", price: pricing.b2c.sprint7d, period: "one-time" },
    { id: "pass_90d", title: "90-Day Pass", price: pricing.b2c.pass90d, period: "one-time", badge: "Best value" },
    { id: "pro_monthly", title: "Pro Monthly", price: pricing.b2c.proMonthly, period: "/ month" },
    { id: "lifetime", title: "Lifetime Access", price: pricing.b2c.lifetime, period: "one-time" },
  ];

  async function handleCheckout() {
    setNotice(null);
    if (!dbConfigured) {
      setPreviewPlan(selected);
      onClose();
      return;
    }
    if (!user) {
      openAuthModal("register", `Create an account to upgrade to ${formatPlanLabel(selected)}.`);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: selected, regionCode: region }),
      });
      const data = (await res.json()) as {
        configured?: boolean;
        checkoutUrl?: string;
        message?: string;
        error?: { message?: string };
      };
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      setNotice(data.message ?? data.error?.message ?? "Checkout is not configured yet.");
    } catch {
      setNotice("Could not reach billing service right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/30 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Upgrade plan"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-[12px] border border-[#e2e1dc] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#163a2e]">
              <Lock className="h-3 w-3" /> Upgrade · {pricing.label} ({pricing.currency})
            </p>
            <h2 className="mt-1 font-serif text-3xl leading-none text-[#111110]">
              Unlock the full toolkit
            </h2>
            {reason && <p className="mt-1.5 text-xs text-[#5c5c57]">{reason}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade dialog"
            className="rounded p-1 text-[#5c5c57] hover:bg-[#f2f2ee]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {options.map((opt) => {
            const active = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelected(opt.id)}
                className={`relative rounded-[10px] border p-3.5 text-left transition ${
                  active
                    ? "border-[#163a2e] bg-[#eef3f0]"
                    : "border-[#e2e1dc] bg-[#fafaf8] hover:border-[#cfcec6]"
                }`}
              >
                {opt.badge && (
                  <span className="absolute -top-2 right-2 rounded bg-[#163a2e] px-1.5 py-0.5 font-mono text-[9px] text-white">
                    {opt.badge}
                  </span>
                )}
                <p className="text-xs font-semibold text-[#111110]">{opt.title}</p>
                <p className="mt-1.5 font-mono text-xl font-semibold text-[#111110] tabular-nums">
                  {opt.price}
                </p>
                <p className="text-[10px] text-[#5c5c57]">{opt.period}</p>
              </button>
            );
          })}
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-1.5 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3.5 text-xs text-[#111110] sm:grid-cols-2">
          {[
            "Unlimited ATS checks + audits",
            "All 56 resume templates + DOCX",
            "Unlimited Coach boards & cards",
            "Built-in AI Coach access",
            "Unlimited JD tailoring & prep",
            "Unlimited tracker + CSV export",
          ].map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 shrink-0 text-[#163a2e]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        {!dbConfigured && (
          <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
            Local preview mode: real checkout is disabled until <code className="font-mono">DATABASE_URL</code> and payment provider keys are set. Clicking below activates <strong>{formatPlanLabel(selected)}</strong> locally in this browser to test paid features.
          </p>
        )}

        {notice && <p className="mt-3 text-xs font-medium text-amber-800">{notice}</p>}

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] text-[#8c8c85]">
            Current: {formatPlanLabel(activePlan)}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleCheckout()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {busy
              ? "Opening checkout…"
              : !dbConfigured
                ? `Preview ${formatPlanLabel(selected)}`
                : `Continue with ${formatPlanLabel(selected)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
