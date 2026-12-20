"use client";

import { Calendar, Download, LayoutGrid, List, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { OfferComparePanel } from "@/components/OfferComparePanel";

type Status = "saved" | "applied" | "screening" | "interview" | "offer" | "rejected" | "archived";

interface ApplicationItem {
  id: string;
  companyName: string;
  roleTitle: string;
  jobUrl: string | null;
  status: Status;
  contactName?: string;
  salaryTarget?: string;
  resumeVersion?: string;
  followUpDate?: string;
  notes: string;
  updatedAt: string;
}

const STATUSES: Status[] = ["saved", "applied", "screening", "interview", "offer", "rejected", "archived"];
const STORAGE_KEY = "cp_local_applications";
const INPUT_CLS =
  "rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

function followUpState(dateStr?: string): "overdue" | "today" | "upcoming" | null {
  if (!dateStr) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (dateStr < today) return "overdue";
  if (dateStr === today) return "today";
  return "upcoming";
}

export function TrackerBoard() {
  const { entitlements, openUpgradeModal } = useAuth();
  const [items, setItems] = useState<ApplicationItem[]>([]);
  const [mode, setMode] = useState<"account" | "local">("local");
  const [view, setView] = useState<"table" | "kanban">("kanban");
  const [section, setSection] = useState<"pipeline" | "offers">("pipeline");
  const [weeklyGoal, setWeeklyGoal] = useState(5);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [contactName, setContactName] = useState("");
  const [salaryTarget, setSalaryTarget] = useState("");
  const [resumeVersion, setResumeVersion] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  function saveLocal(next: ApplicationItem[]) {
    setItems(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/applications");
        if (res.ok) {
          const data = await res.json();
          setItems(data.applications ?? []);
          setMode("account");
          return;
        }
      } catch {
        // fall through to local
      }
      setMode("local");
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) setItems(JSON.parse(raw) as ApplicationItem[]);
      } catch {
        // ignore
      }
    })();
  }, []);

  async function addItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (entitlements.trackerApps !== null && items.length >= entitlements.trackerApps) {
      openUpgradeModal(
        `Free plan tracks up to ${entitlements.trackerApps} applications. Upgrade for unlimited tracking and CSV export.`,
      );
      return;
    }

    if (mode === "account") {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          roleTitle,
          jobUrl: jobUrl || undefined,
          notes: [
            contactName ? `Contact: ${contactName}` : "",
            salaryTarget ? `Target: ${salaryTarget}` : "",
            resumeVersion ? `Resume: ${resumeVersion}` : "",
            followUpDate ? `Follow-up: ${followUpDate}` : "",
            notes,
          ]
            .filter(Boolean)
            .join(" | ") || undefined,
          status: "saved",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not add application.");
        return;
      }
      setItems((prev) => [{ ...(data.application as ApplicationItem), contactName, salaryTarget, resumeVersion, followUpDate }, ...prev]);
    } else {
      const item: ApplicationItem = {
        id: crypto.randomUUID(),
        companyName: companyName.trim(),
        roleTitle: roleTitle.trim(),
        jobUrl: jobUrl.trim() || null,
        status: "saved",
        contactName: contactName.trim() || undefined,
        salaryTarget: salaryTarget.trim() || undefined,
        resumeVersion: resumeVersion.trim() || undefined,
        followUpDate: followUpDate || undefined,
        notes: notes.trim(),
        updatedAt: new Date().toISOString(),
      };
      saveLocal([item, ...items]);
    }

    setCompanyName("");
    setRoleTitle("");
    setJobUrl("");
    setContactName("");
    setSalaryTarget("");
    setResumeVersion("");
    setFollowUpDate("");
    setNotes("");
  }

  async function updateStatus(id: string, status: Status) {
    if (mode === "account") {
      const res = await fetch(`/api/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) return;
      setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
    } else {
      saveLocal(items.map((it) => (it.id === id ? { ...it, status, updatedAt: new Date().toISOString() } : it)));
    }
  }

  async function removeItem(id: string) {
    if (mode === "account") {
      const res = await fetch(`/api/applications/${id}`, { method: "DELETE" });
      if (!res.ok) return;
      setItems((prev) => prev.filter((it) => it.id !== id));
    } else {
      saveLocal(items.filter((it) => it.id !== id));
    }
  }

  function exportCsv() {
    if (!entitlements.csvExport) {
      openUpgradeModal("CSV export is included on Sprint, 90-Day Pass, and Pro Monthly plans.");
      return;
    }
    const header = ["company", "role", "status", "contact", "salary", "resume_version", "follow_up", "url", "notes", "updated_at"];
    const escape = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const rows = items.map((it) =>
      [it.companyName, it.roleTitle, it.status, it.contactName ?? "", it.salaryTarget ?? "", it.resumeVersion ?? "", it.followUpDate ?? "", it.jobUrl ?? "", it.notes, it.updatedAt]
        .map(escape)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "applications.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "applications-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as ApplicationItem[];
      if (!Array.isArray(parsed)) return;
      saveLocal(parsed);
    } catch {
      setError("Invalid JSON backup file.");
    } finally {
      e.target.value = "";
    }
  }

  const filtered = useMemo(() => {
    const ql = search.toLowerCase().trim();
    return items.filter((it) => {
      if (statusFilter !== "all" && it.status !== statusFilter) return false;
      if (ql && !`${it.companyName} ${it.roleTitle} ${it.contactName ?? ""} ${it.notes}`.toLowerCase().includes(ql)) return false;
      return true;
    });
  }, [items, search, statusFilter]);

  const counts = STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = items.filter((i) => i.status === s).length;
    return acc;
  }, {});

  const appliedTotal = items.filter((i) => i.status !== "saved" && i.status !== "archived").length;
  const reachedScreening = items.filter((i) => ["screening", "interview", "offer"].includes(i.status)).length;
  const reachedInterview = items.filter((i) => ["interview", "offer"].includes(i.status)).length;
  const overdueCount = items.filter((i) => followUpState(i.followUpDate) === "overdue").length;
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const appliedThisWeek = items.filter((i) => i.status !== "saved" && i.status !== "archived" && i.updatedAt >= weekAgo).length;
  const goalPct = Math.min(100, Math.round((appliedThisWeek / Math.max(1, weeklyGoal)) * 100));

  return (
    <div className="space-y-5">
      {/* Top Section Switcher & Weekly Goal Meter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setSection("pipeline")}
            className={`rounded-[4px] px-3 py-1.5 ${section === "pipeline" ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
          >
            Application Pipeline
          </button>
          <button
            type="button"
            onClick={() => setSection("offers")}
            className={`rounded-[4px] px-3 py-1.5 ${section === "offers" ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
          >
            Offer Compare
          </button>
        </div>
        <div className="flex items-center gap-2.5 rounded-md border border-[#e2e1dc] bg-white px-3 py-1.5 text-xs">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Weekly goal</span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#f2f2ee]">
            <div className="h-full rounded-full bg-[#163a2e]" style={{ width: `${goalPct}%` }} />
          </div>
          <span className="font-mono text-[11px] font-semibold text-[#111110] tabular-nums">{appliedThisWeek}/</span>
          <input
            type="number"
            min={1}
            max={50}
            value={weeklyGoal}
            onChange={(e) => setWeeklyGoal(Math.max(1, Number(e.target.value) || 5))}
            aria-label="Weekly application goal"
            className="w-11 rounded border border-[#e2e1dc] bg-[#fafaf8] px-1 py-0.5 text-center font-mono text-[11px] tabular-nums"
          />
        </div>
      </div>

      {section === "offers" ? (
        <OfferComparePanel />
      ) : (
        <>
      {/* Conversion Funnel Analytics */}
      <div className="panel grid grid-cols-2 divide-x divide-y divide-[#e2e1dc] overflow-hidden sm:grid-cols-4 sm:divide-y-0">
        {[
          { label: "Active Pipeline", value: String(items.filter((i) => i.status !== "archived" && i.status !== "rejected").length) },
          { label: "Applied → Screen", value: appliedTotal ? `${Math.round((reachedScreening / appliedTotal) * 100)}%` : "—" },
          { label: "Applied → Interview", value: appliedTotal ? `${Math.round((reachedInterview / appliedTotal) * 100)}%` : "—" },
          { label: "Overdue Follow-ups", value: String(overdueCount), warn: overdueCount > 0 },
        ].map((kpi) => (
          <div key={kpi.label} className="p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">{kpi.label}</p>
            <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${kpi.warn ? "text-rose-700" : "text-[#111110]"}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Add Form */}
      <form onSubmit={addItem} className="panel grid gap-2.5 p-4 sm:grid-cols-12">
        <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company *" className={`${INPUT_CLS} sm:col-span-3`} />
        <input required value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Role title *" className={`${INPUT_CLS} sm:col-span-3`} />
        <input value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} placeholder="Job URL (optional)" className={`${INPUT_CLS} sm:col-span-4`} />
        <button type="submit" className="rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e] sm:col-span-2">
          Add role
        </button>
        <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Recruiter / contact" className={`${INPUT_CLS} sm:col-span-3`} />
        <input value={salaryTarget} onChange={(e) => setSalaryTarget(e.target.value)} placeholder="Salary target (e.g. $120k)" className={`${INPUT_CLS} sm:col-span-3`} />
        <input value={resumeVersion} onChange={(e) => setResumeVersion(e.target.value)} placeholder="Resume version used" className={`${INPUT_CLS} sm:col-span-3`} />
        <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} title="Next follow-up date" className={`${INPUT_CLS} sm:col-span-3`} />
        <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (referral, deadline, interview feedback)" className={`${INPUT_CLS} sm:col-span-12`} />
      </form>

      {error && <p className="text-[13px] text-rose-700">{error}</p>}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            <button type="button" onClick={() => setView("kanban")} className={`inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 ${view === "kanban" ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}>
              <LayoutGrid className="h-3.5 w-3.5" /> Board
            </button>
            <button type="button" onClick={() => setView("table")} className={`inline-flex items-center gap-1 rounded-[4px] px-2.5 py-1 ${view === "table" ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}>
              <List className="h-3.5 w-3.5" /> Table
            </button>
          </div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter company, role, contact..." className={`${INPUT_CLS} py-1 text-xs`} />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${INPUT_CLS} py-1 text-xs capitalize`}>
            <option value="all">All stages ({items.length})</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s} ({counts[s] ?? 0})</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5c5c57]">
          <span className="font-mono text-[10px]">
            {mode === "account" ? "PostgreSQL Sync" : "Local Browser"}
          </span>
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs text-[#111110] hover:bg-[#f2f2ee]">
            <Download className="h-3 w-3" /> CSV
          </button>
          <button type="button" onClick={exportJson} className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs text-[#111110] hover:bg-[#f2f2ee]">
            JSON
          </button>
          <input ref={importRef} type="file" accept=".json" onChange={(e) => void importJson(e)} className="sr-only" />
          <button type="button" onClick={() => importRef.current?.click()} className="inline-flex items-center gap-1 rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1 text-xs text-[#111110] hover:bg-[#f2f2ee]">
            <Upload className="h-3 w-3" /> Import
          </button>
        </div>
      </div>

      {view === "kanban" ? (
        <div className="grid gap-3 overflow-x-auto pb-2 md:grid-cols-3 lg:grid-cols-6">
          {(["saved", "applied", "screening", "interview", "offer", "rejected"] as Status[]).map((stage) => {
            const colItems = filtered.filter((it) => it.status === stage);
            return (
              <div key={stage} className="rounded-[10px] border border-[#e2e1dc] bg-[#f2f2ee]/60 p-2.5">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">{stage}</span>
                  <span className="font-mono text-[10px] text-[#8c8c85] tabular-nums">{colItems.length}</span>
                </div>
                <div className="space-y-2">
                  {colItems.length === 0 ? (
                    <p className="rounded border border-dashed border-[#cfcec6] p-3 text-center text-[11px] text-[#8c8c85]">Empty</p>
                  ) : (
                    colItems.map((it) => {
                      const fu = followUpState(it.followUpDate);
                      return (
                        <article key={it.id} className="rounded-md border border-[#e2e1dc] bg-white p-3">
                          <p className="text-[12.5px] font-semibold text-[#111110]">{it.companyName}</p>
                          <p className="text-[11px] text-[#5c5c57]">{it.roleTitle}</p>
                          {it.salaryTarget && (
                            <p className="mt-1 font-mono text-[10px] text-[#163a2e]">{it.salaryTarget}</p>
                          )}
                          {it.followUpDate && (
                            <p className={`mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                              fu === "overdue" ? "bg-rose-50 text-rose-700" : fu === "today" ? "bg-amber-50 text-amber-800" : "bg-[#f2f2ee] text-[#5c5c57]"
                            }`}>
                              <Calendar className="h-2.5 w-2.5" />
                              {fu === "overdue" ? "Overdue" : fu === "today" ? "Today" : it.followUpDate}
                            </p>
                          )}
                          <div className="mt-2 flex items-center justify-between gap-1">
                            <select
                              value={it.status}
                              onChange={(e) => void updateStatus(it.id, e.target.value as Status)}
                              className="w-full rounded border border-[#e2e1dc] bg-[#fafaf8] px-1.5 py-0.5 text-[10px] capitalize"
                            >
                              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <button type="button" onClick={() => void removeItem(it.id)} className="px-1 text-[10px] text-rose-700 hover:underline">×</button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              <tr>
                <th className="px-4 py-2.5">Company</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Stage</th>
                <th className="px-4 py-2.5">Contact / Salary</th>
                <th className="px-4 py-2.5">Follow-up</th>
                <th className="px-4 py-2.5">Notes</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e1dc]">
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-[#5c5c57]">No applications matching filter.</td></tr>
              ) : (
                filtered.map((item) => {
                  const fu = followUpState(item.followUpDate);
                  return (
                    <tr key={item.id} className="hover:bg-[#fafaf8]">
                      <td className="px-4 py-3 font-medium text-[#111110]">{item.companyName}</td>
                      <td className="px-4 py-3 text-[#3a3a36]">
                        {item.jobUrl ? (
                          <a href={item.jobUrl} target="_blank" rel="noopener noreferrer" className="text-[#163a2e] hover:underline">
                            {item.roleTitle} ↗
                          </a>
                        ) : item.roleTitle}
                      </td>
                      <td className="px-4 py-3">
                        <select value={item.status} onChange={(e) => void updateStatus(item.id, e.target.value as Status)} className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1 text-xs capitalize">
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5c5c57]">
                        {[item.contactName, item.salaryTarget].filter(Boolean).join(" · ") || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {item.followUpDate ? (
                          <span className={fu === "overdue" ? "text-rose-700 font-semibold" : fu === "today" ? "text-amber-800 font-semibold" : "text-[#5c5c57]"}>
                            {item.followUpDate}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5c5c57]">{item.notes || "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void removeItem(item.id)} className="text-xs font-medium text-rose-700 hover:underline">Delete</button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
        </>
      )}
    </div>
  );
}
