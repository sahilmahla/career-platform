import { Lock, Server, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured, query } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Operations Console",
  robots: { index: false, follow: false },
};

interface OpsSnapshot {
  pendingOrgs: number;
  activeDirectJobs: number;
  queuedJobs: number;
  failedJobs: number;
  recentAudit: Array<{
    id: string;
    action: string;
    targetType: string;
    createdAt: string;
  }>;
}

async function loadOpsSnapshot(): Promise<OpsSnapshot> {
  const [orgRes, jobRes, queueRes, auditRes] = await Promise.all([
    query<{ count: string }>(
      `select count(*)::text as count from companies where verification_status = 'unverified'`,
    ),
    query<{ count: string }>(
      `select count(*)::text as count from jobs where is_active = true and apply_mode = 'direct'`,
    ),
    query<{ status: string; count: string }>(
      `select status, count(*)::text as count from background_jobs where status in ('queued', 'failed') group by status`,
    ),
    query<{ id: string; action: string; target_type: string | null; created_at: Date }>(
      `select id::text, action, target_type, created_at from audit_logs order by created_at desc limit 10`,
    ),
  ]);

  let queuedJobs = 0;
  let failedJobs = 0;
  for (const row of queueRes.rows) {
    if (row.status === "queued") queuedJobs += Number(row.count);
    else failedJobs += Number(row.count);
  }

  return {
    pendingOrgs: Number(orgRes.rows[0]?.count ?? 0),
    activeDirectJobs: Number(jobRes.rows[0]?.count ?? 0),
    queuedJobs,
    failedJobs,
    recentAudit: auditRes.rows.map((r) => ({
      id: r.id,
      action: r.action,
      targetType: r.target_type ?? "—",
      createdAt: r.created_at.toISOString(),
    })),
  };
}

export default async function AdminPage() {
  const dbReady = isDatabaseConfigured();
  const user = dbReady ? await getCurrentUser() : null;
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isAuthorized = Boolean(user && adminEmails.includes(user.email.toLowerCase()));

  if (!dbReady) {
    return (
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-10">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
            Operations
          </p>
          <h1 className="mt-2 font-serif text-4xl text-[#111110]">Admin console</h1>
        </div>
        <div className="panel space-y-4 p-8">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-medium text-amber-900">
            <Server className="h-4 w-4" />
            Guarded — PostgreSQL &amp; admin allowlist not configured
          </div>
          <p className="max-w-2xl text-[14px] leading-relaxed text-[#5c5c57]">
            This console stays locked until <code className="font-mono text-xs text-[#111110]">DATABASE_URL</code>{" "}
            and <code className="font-mono text-xs text-[#111110]">ADMIN_EMAILS</code> are set in
            the runtime environment. Once active, it surfaces employer verification queues,
            moderation reports, <code className="font-mono text-xs text-[#111110]">background_jobs</code>{" "}
            health, and recent audit logs.
          </p>
          <div className="grid gap-px overflow-hidden rounded-[8px] border border-[#e2e1dc] bg-[#e2e1dc] sm:grid-cols-3">
            {[
              { label: "Employer Verification", detail: "Domain + business review before public Direct Apply badges." },
              { label: "Worker Queue Health", detail: "Monitor pending, retrying, and dead-letter CV parse tasks." },
              { label: "Audit Trail", detail: "Inspect immutable access, export, and moderation records." },
            ].map((item) => (
              <div key={item.label} className="bg-[#fafaf8] p-4">
                <p className="text-xs font-semibold text-[#111110]">{item.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#5c5c57]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="mx-auto max-w-4xl px-5 py-16">
        <div className="panel space-y-4 p-8">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-medium text-rose-800">
            <Lock className="h-4 w-4" />
            Administrator access required
          </div>
          <h1 className="font-serif text-3xl text-[#111110]">Restricted operations console</h1>
          <p className="text-[14px] text-[#5c5c57]">
            Sign in with an allowlisted operator account to review employer verification queues,
            moderation flags, and background worker health.
          </p>
          <Link
            href="/settings"
            className="inline-block rounded-md bg-[#111110] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#2a2a28]"
          >
            Go to sign in
          </Link>
        </div>
      </main>
    );
  }

  const snapshot = await loadOpsSnapshot();

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e2e1dc] pb-6">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Operations · {user?.email}
          </p>
          <h1 className="mt-2 font-serif text-4xl text-[#111110]">Admin console</h1>
        </div>
        <Link
          href="/employer/shortlist"
          className="rounded-md border border-[#e2e1dc] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
        >
          Open HR Desk →
        </Link>
      </div>

      <section className="panel grid grid-cols-2 divide-x divide-y divide-[#e2e1dc] overflow-hidden md:grid-cols-4 md:divide-y-0">
        {[
          { label: "Pending Orgs", value: snapshot.pendingOrgs },
          { label: "Active Direct Jobs", value: snapshot.activeDirectJobs },
          { label: "Queued Worker Jobs", value: snapshot.queuedJobs },
          { label: "Failed / Dead Jobs", value: snapshot.failedJobs },
        ].map((metric) => (
          <div key={metric.label} className="p-5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              {metric.label}
            </p>
            <p className="mt-1 font-mono text-3xl font-semibold text-[#111110] tabular-nums">
              {metric.value}
            </p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl text-[#111110]">Recent audit events</h2>
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              <tr>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Timestamp (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e1dc]">
              {snapshot.recentAudit.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-[#5c5c57]">
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                snapshot.recentAudit.map((evt) => (
                  <tr key={evt.id}>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#111110]">{evt.action}</td>
                    <td className="px-4 py-2.5 text-[#5c5c57]">{evt.targetType}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#5c5c57] tabular-nums">
                      {evt.createdAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
