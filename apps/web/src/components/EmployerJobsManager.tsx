"use client";

import { Check, Copy, ExternalLink, Pause, Play, PlusSquare, Search, Trash2, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export interface ManagedJob {
  id: string;
  title: string;
  companyName: string;
  department?: string;
  location: string;
  workMode: "remote" | "hybrid" | "onsite";
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency: string;
  mustHaveSkills: string[];
  status: "live" | "paused" | "closed";
  url?: string;
  createdAt: string;
}

export const EMPLOYER_JOBS_KEY = "cp_employer_jobs";

const STATUS_STYLE = {
  live: "border-[#163a2e]/25 bg-[#eef3f0] text-[#163a2e]",
  paused: "border-amber-600/30 bg-amber-50 text-amber-900",
  closed: "border-[#e2e1dc] bg-[#f2f2ee] text-[#5c5c57]",
} as const;

export function EmployerJobsManager() {
  const [jobs, setJobs] = useState<ManagedJob[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | ManagedJob["status"]>("all");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [applicantCounts, setApplicantCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(EMPLOYER_JOBS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setJobs(parsed as ManagedJob[]);
      }
      const rawInbox = localStorage.getItem("cp_employer_inbox");
      if (rawInbox) {
        const inbox = JSON.parse(rawInbox) as Array<{ roleTitle?: string }>;
        const counts: Record<string, number> = {};
        for (const a of inbox) {
          const key = (a.roleTitle ?? "").toLowerCase().trim();
          if (key) counts[key] = (counts[key] ?? 0) + 1;
        }
        setApplicantCounts(counts);
      }
    } catch {
      // ignore
    }
  }, []);

  function persist(next: ManagedJob[]) {
    setJobs(next);
    try {
      localStorage.setItem(EMPLOYER_JOBS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function setStatus(id: string, status: ManagedJob["status"]) {
    persist(jobs.map((j) => (j.id === id ? { ...j, status } : j)));
  }

  function removeJob(id: string) {
    persist(jobs.filter((j) => j.id !== id));
  }

  function loadDemoRoles() {
    const sample: ManagedJob[] = [
      {
        id: `role-${Date.now()}-1`,
        title: "Senior Backend Engineer (Go)",
        companyName: "Northstar Labs",
        department: "Platform",
        location: "Remote (US / UK / EU)",
        workMode: "remote",
        salaryMin: 125000,
        salaryMax: 160000,
        salaryCurrency: "USD",
        mustHaveSkills: ["Go", "PostgreSQL", "Docker"],
        status: "live",
        url: "/jobs",
        createdAt: new Date().toISOString(),
      },
      {
        id: `role-${Date.now()}-2`,
        title: "Staff Data Analyst",
        companyName: "Northstar Labs",
        department: "Analytics",
        location: "London / Hybrid",
        workMode: "hybrid",
        salaryMin: 70000,
        salaryMax: 92000,
        salaryCurrency: "GBP",
        mustHaveSkills: ["SQL", "Python", "dbt"],
        status: "paused",
        url: "/jobs",
        createdAt: new Date(Date.now() - 86400000 * 6).toISOString(),
      },
    ];
    persist([...sample, ...jobs]);
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return jobs
      .filter((j) => (statusFilter === "all" ? true : j.status === statusFilter))
      .filter((j) => !q || `${j.title} ${j.department ?? ""} ${j.location} ${j.mustHaveSkills.join(" ")}`.toLowerCase().includes(q));
  }, [jobs, statusFilter, search]);

  const liveCount = jobs.filter((j) => j.status === "live").length;
  const pausedCount = jobs.filter((j) => j.status === "paused").length;
  const closedCount = jobs.filter((j) => j.status === "closed").length;

  return (
    <div className="space-y-4">
      <div className="panel grid grid-cols-3 divide-x divide-[#e2e1dc] overflow-hidden text-center">
        <div className="p-3.5">
          <p className="font-mono text-xl font-semibold text-[#163a2e] tabular-nums">{liveCount}</p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Live</p>
        </div>
        <div className="p-3.5">
          <p className="font-mono text-xl font-semibold text-amber-800 tabular-nums">{pausedCount}</p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Paused</p>
        </div>
        <div className="p-3.5">
          <p className="font-mono text-xl font-semibold text-[#5c5c57] tabular-nums">{closedCount}</p>
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Closed</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            {(["all", "live", "paused", "closed"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-[4px] px-2.5 py-1 capitalize ${statusFilter === st ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c8c85]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role or skill..."
              className="rounded-md border border-[#e2e1dc] bg-white py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-[#163a2e]"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {jobs.length === 0 && (
            <button
              type="button"
              onClick={loadDemoRoles}
              className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
            >
              Load sample roles
            </button>
          )}
          <Link
            href="/employer/post-job"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
          >
            <PlusSquare className="h-3.5 w-3.5" /> Post role
          </Link>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel space-y-2 p-8 text-sm text-[#5c5c57]">
          <p className="font-medium text-[#111110]">No direct-apply roles match your filter.</p>
          <p className="text-xs">
            Publish a role in <strong>Post Direct Job</strong> — it appears here automatically for pausing, closing, or sharing.
          </p>
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              <tr>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Compensation</th>
                <th className="px-4 py-2.5">Inbox</th>
                <th className="px-4 py-2.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e1dc]">
              {filtered.map((job) => {
                const count = applicantCounts[job.title.toLowerCase().trim()] ?? 0;
                const shareUrl = job.url ?? `/jobs?q=${encodeURIComponent(job.title)}`;
                return (
                  <tr key={job.id} className="hover:bg-[#fafaf8]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#111110]">{job.title}</p>
                      <p className="text-xs text-[#5c5c57]">
                        {job.companyName} · {job.location} · <span className="capitalize">{job.workMode}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] font-medium uppercase ${STATUS_STYLE[job.status]}`}>
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#3a3a36] tabular-nums">
                      {job.salaryMin || job.salaryMax
                        ? `${job.salaryCurrency} ${job.salaryMin?.toLocaleString() ?? "?"}–${job.salaryMax?.toLocaleString() ?? "?"}`
                        : "Unspecified"}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#111110] tabular-nums">
                      <Link href="/employer/applicants" className="text-[#163a2e] hover:underline">
                        {count} candidate{count === 1 ? "" : "s"}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {job.status === "live" ? (
                          <button
                            type="button"
                            onClick={() => setStatus(job.id, "paused")}
                            className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-white px-2 py-1 text-[11px] text-[#111110] hover:bg-[#f2f2ee]"
                            title="Pause role"
                          >
                            <Pause className="h-3 w-3" /> Pause
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setStatus(job.id, "live")}
                            className="inline-flex items-center gap-1 rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2 py-1 text-[11px] text-[#163a2e]"
                            title="Publish live"
                          >
                            <Play className="h-3 w-3" /> Live
                          </button>
                        )}
                        {job.status !== "closed" && (
                          <button
                            type="button"
                            onClick={() => setStatus(job.id, "closed")}
                            className="rounded border border-[#e2e1dc] bg-white p-1 text-[#5c5c57] hover:text-[#111110]"
                            title="Close role"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const full = shareUrl.startsWith("http") ? shareUrl : `${window.location.origin}${shareUrl}`;
                            void navigator.clipboard.writeText(full);
                            setCopiedId(job.id);
                            setTimeout(() => setCopiedId((cur) => (cur === job.id ? null : cur)), 1600);
                          }}
                          className="rounded border border-[#e2e1dc] bg-white p-1 text-[#5c5c57] hover:text-[#111110]"
                          title="Copy share link"
                        >
                          {copiedId === job.id ? <Check className="h-3.5 w-3.5 text-[#163a2e]" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                        <Link
                          href={shareUrl}
                          className="rounded border border-[#e2e1dc] bg-white p-1 text-[#5c5c57] hover:text-[#163a2e]"
                          title="View role"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeJob(job.id)}
                          className="rounded border border-[#e2e1dc] bg-white p-1 text-[#8c8c85] hover:text-rose-700"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
