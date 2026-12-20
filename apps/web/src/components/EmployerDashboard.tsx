"use client";

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  FileSpreadsheet,
  Inbox,
  PlusSquare,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

interface SavedApplicant {
  id: string;
  fullName: string;
  roleTitle?: string;
  matchScore: number;
  stage: string;
  savedAt?: string;
}

interface WorkspaceProfile {
  companyName?: string;
  slug?: string;
  domain?: string;
  defaultRubric?: string;
  blindDefault?: boolean;
}

export function EmployerDashboard() {
  const [applicants, setApplicants] = useState<SavedApplicant[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceProfile>({});
  const [postedJobsCount, setPostedJobsCount] = useState(0);

  useEffect(() => {
    try {
      const rawInbox = localStorage.getItem("cp_employer_inbox");
      if (rawInbox) {
        const parsed = JSON.parse(rawInbox);
        if (Array.isArray(parsed)) setApplicants(parsed as SavedApplicant[]);
      }
      const rawWs = localStorage.getItem("cp_employer_workspace");
      if (rawWs) {
        setWorkspace(JSON.parse(rawWs) as WorkspaceProfile);
      }
      const rawJobs = localStorage.getItem("cp_employer_jobs");
      if (rawJobs) {
        const parsed = JSON.parse(rawJobs);
        if (Array.isArray(parsed)) setPostedJobsCount(parsed.length);
      }
    } catch {
      // ignore invalid local storage
    }
  }, []);

  const total = applicants.length;
  const shortlisted = applicants.filter((a) => a.stage === "shortlisted").length;
  const interviews = applicants.filter((a) => a.stage === "interview").length;
  const offers = applicants.filter((a) => a.stage === "offer").length;
  const avgScore = total > 0 ? Math.round(applicants.reduce((acc, a) => acc + (a.matchScore || 0), 0) / total) : 0;

  const checklist = [
    { done: Boolean(workspace.companyName), label: "Configure company name, slug & hiring domain", href: "/employer/onboarding" },
    { done: Boolean(workspace.defaultRubric), label: "Select default role screening rubric", href: "/employer/onboarding" },
    { done: total > 0, label: "Run first bulk PDF/DOCX shortlist & save to Inbox", href: "/employer/shortlist" },
    { done: postedJobsCount > 0, label: `Publish a direct-apply role (${postedJobsCount} posted)`, href: postedJobsCount > 0 ? "/employer/jobs" : "/employer/post-job" },
    { done: false, label: "Review blind-screening & retention settings", href: "/privacy" },
  ];
  const checklistDone = checklist.filter((c) => c.done).length;

  const buckets = [
    { label: "80–100", count: applicants.filter((a) => a.matchScore >= 80).length, color: "bg-[#163a2e]" },
    { label: "60–79", count: applicants.filter((a) => a.matchScore >= 60 && a.matchScore < 80).length, color: "bg-[#5f8273]" },
    { label: "40–59", count: applicants.filter((a) => a.matchScore >= 40 && a.matchScore < 60).length, color: "bg-amber-600" },
    { label: "0–39", count: applicants.filter((a) => a.matchScore < 40).length, color: "bg-[#cfcec6]" },
  ];
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Candidates in inbox", value: total, meta: `${avgScore}% avg evidence score` },
          { label: "Shortlisted", value: shortlisted, meta: "Ready for HM review" },
          { label: "Interviews", value: interviews, meta: "Active hiring loops" },
          { label: "Offers", value: offers, meta: "Closing stage" },
        ].map((kpi) => (
          <div key={kpi.label} className="panel p-5">
            <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-[#5c5c57]">
              {kpi.label}
            </div>
            <div className="mt-1.5 font-serif text-4xl text-[#111110] tabular-nums">{kpi.value}</div>
            <div className="mt-1 text-xs text-[#5c5c57]">{kpi.meta}</div>
          </div>
        ))}
      </section>

      {/* Quick actions */}
      <section className="grid gap-3 sm:grid-cols-3">
        <Link href="/employer/shortlist" className="panel group flex items-start justify-between gap-3 p-5 transition hover:border-[#163a2e]">
          <div>
            <FileSpreadsheet className="h-5 w-5 text-[#163a2e]" />
            <h2 className="mt-3 font-serif text-xl text-[#111110]">Screen CV Batch</h2>
            <p className="mt-1 text-xs text-[#5c5c57]">Upload up to 30 PDFs/DOCXs with blind screening & Claim-vs-Proof checks.</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#8c8c85] transition group-hover:translate-x-0.5 group-hover:text-[#163a2e]" />
        </Link>
        <Link href="/employer/post-job" className="panel group flex items-start justify-between gap-3 p-5 transition hover:border-[#163a2e]">
          <div>
            <PlusSquare className="h-5 w-5 text-[#163a2e]" />
            <h2 className="mt-3 font-serif text-xl text-[#111110]">Post Direct Role</h2>
            <p className="mt-1 text-xs text-[#5c5c57]">Zero middleman redirects. Add knockout questions & live card preview.</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#8c8c85] transition group-hover:translate-x-0.5 group-hover:text-[#163a2e]" />
        </Link>
        <Link href="/employer/applicants" className="panel group flex items-start justify-between gap-3 p-5 transition hover:border-[#163a2e]">
          <div>
            <Inbox className="h-5 w-5 text-[#163a2e]" />
            <h2 className="mt-3 font-serif text-xl text-[#111110]">Applicant Inbox</h2>
            <p className="mt-1 text-xs text-[#5c5c57]">Filter stages, send email templates, and export clean CSV shortlists.</p>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#8c8c85] transition group-hover:translate-x-0.5 group-hover:text-[#163a2e]" />
        </Link>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Onboarding checklist */}
        <section className="panel p-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl text-[#111110]">Workspace readiness</h2>
              <p className="text-xs text-[#5c5c57]">
                {workspace.companyName ? `${workspace.companyName} · ` : ""}{checklistDone}/{checklist.length} setup steps complete
              </p>
            </div>
            <Link href="/employer/onboarding" className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1 text-xs font-medium text-[#111110] hover:border-[#163a2e]">
              Configure →
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-[#e2e1dc]">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <span className="flex items-center gap-2.5 text-[#111110]">
                  {item.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#163a2e]" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[#cfcec6]" />
                  )}
                  <span className={item.done ? "text-[#5c5c57] line-through" : ""}>{item.label}</span>
                </span>
                <Link href={item.href} className="shrink-0 font-mono text-[10px] text-[#163a2e] hover:underline">
                  Open
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Score distribution histogram */}
        <section className="panel p-5 lg:col-span-6">
          <h2 className="font-serif text-2xl text-[#111110]">Score distribution</h2>
          <p className="text-xs text-[#5c5c57]">
            Quick sanity check across saved candidates (pure rule-based scoring, zero external AI calls).
          </p>
          <div className="mt-5 grid grid-cols-4 gap-3 pt-2">
            {buckets.map((b) => {
              const heightPct = total > 0 ? Math.max(8, Math.round((b.count / maxBucket) * 100)) : 8;
              return (
                <div key={b.label} className="flex flex-col items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#111110] tabular-nums">{b.count}</span>
                  <div className="flex h-28 w-full items-end rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-1.5">
                    <div className={`w-full rounded-[3px] transition-all ${b.color}`} style={{ height: `${heightPct}%` }} />
                  </div>
                  <span className="font-mono text-[10px] text-[#5c5c57]">{b.label}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e1dc] pt-3 text-[11px] text-[#5c5c57]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#163a2e]" />
              Zero candidate PII sent to consumer AI APIs
            </span>
            <Link href="/companies/demo" className="inline-flex items-center gap-1 text-[#163a2e] hover:underline">
              <Users className="h-3 w-3" /> Public page preview
            </Link>
          </div>
        </section>
      </div>

      {/* Recent candidates */}
      <section className="panel p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl text-[#111110]">Recent inbox candidates</h2>
          <Link href="/employer/applicants" className="text-xs font-medium text-[#163a2e] hover:underline">
            View full inbox →
          </Link>
        </div>
        {applicants.length === 0 ? (
          <p className="mt-3 text-sm text-[#5c5c57]">
            No saved candidates yet. Run a demo or upload CVs in{" "}
            <Link href="/employer/shortlist" className="font-medium text-[#163a2e] underline">
              Bulk Shortlists
            </Link>{" "}
            and click <strong>Save to Inbox</strong>.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e2e1dc] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
                  <th className="py-2 pr-3">Candidate</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e1dc]">
                {applicants.slice(0, 6).map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-medium text-[#111110]">{a.fullName}</td>
                    <td className="py-2.5 pr-3 text-[#5c5c57]">{a.roleTitle ?? "—"}</td>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#163a2e] tabular-nums">{a.matchScore}%</td>
                    <td className="py-2.5">
                      <span className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-0.5 font-mono text-[10px] capitalize text-[#111110]">
                        {a.stage}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
