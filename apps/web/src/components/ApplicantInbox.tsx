"use client";

import { Download, Mail, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface InboxApplicant {
  id: string;
  roleTitle: string;
  fullName: string;
  email: string;
  matchScore: number;
  verdict: string;
  stage: "new" | "shortlisted" | "interview" | "offer" | "rejected";
  matchedSkills: string[];
  missingMustHaves: string[];
  rating: number;
  notes: string;
  source: string;
  savedAt: string;
}

const INBOX_KEY = "cp_employer_inbox";
const STAGES: InboxApplicant["stage"][] = ["new", "shortlisted", "interview", "offer", "rejected"];

export function ApplicantInbox() {
  const [items, setItems] = useState<InboxApplicant[]>([]);
  const [stageFilter, setStageFilter] = useState<"all" | InboxApplicant["stage"]>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(INBOX_KEY);
      if (raw) setItems(JSON.parse(raw) as InboxApplicant[]);
    } catch {
      // ignore
    }
  }, []);

  function persist(next: InboxApplicant[]) {
    setItems(next);
    try { localStorage.setItem(INBOX_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }

  function updateStage(id: string, stage: InboxApplicant["stage"]) {
    persist(items.map((it) => (it.id === id ? { ...it, stage } : it)));
    void fetch(`/api/employer/applicants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage }),
    }).catch(() => undefined);
  }

  function removeApplicant(id: string) {
    persist(items.filter((it) => it.id !== id));
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const header = ["name", "email", "role", "score", "stage", "rating", "matched", "missing_must_haves", "source", "notes"];
    const rows = items.map((c) =>
      [c.fullName, c.email, c.roleTitle, String(c.matchScore), c.stage, String(c.rating), c.matchedSkills.join("; "), c.missingMustHaves.join("; "), c.source, c.notes]
        .map(esc)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "applicant-inbox.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return items
      .filter((it) => (stageFilter === "all" ? true : it.stage === stageFilter))
      .filter((it) => !q || `${it.fullName} ${it.roleTitle} ${it.matchedSkills.join(" ")}`.toLowerCase().includes(q))
      .sort((a, b) => b.matchScore - a.matchScore);
  }, [items, stageFilter, search]);

  return (
    <div className="space-y-4">
      <div className="panel grid grid-cols-2 divide-x divide-y divide-[#e2e1dc] overflow-hidden sm:grid-cols-5 sm:divide-y-0">
        {STAGES.map((st) => (
          <div key={st} className="p-3.5 text-center">
            <p className="font-mono text-xl font-semibold text-[#111110] tabular-nums">
              {items.filter((i) => i.stage === st).length}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">{st}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            {(["all", ...STAGES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`rounded-[4px] px-2.5 py-1 capitalize ${stageFilter === st ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
              >
                {st}
              </button>
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter applicant or role..."
            className="rounded-md border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#163a2e]"
          />
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#163a2e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="panel space-y-3 p-8 text-sm text-[#5c5c57]">
          <p className="font-medium text-[#111110]">No candidates saved to this inbox yet.</p>
          <p className="max-w-xl leading-relaxed text-xs">
            Run a batch in the Bulk Shortlister and click <strong>Save to Inbox</strong> to manage
            candidates, draft interview invites, and track stages locally — or connect{" "}
            <code className="font-mono">DATABASE_URL</code> for live multi-user direct-apply syncing.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/employer/shortlist" className="rounded-md bg-[#163a2e] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e]">
              Open Bulk Shortlister
            </Link>
            <Link href="/employer/post-job" className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]">
              Post Direct Job
            </Link>
          </div>
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
              <tr>
                <th className="px-4 py-2.5">Candidate</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Score</th>
                <th className="px-4 py-2.5">Stage</th>
                <th className="px-4 py-2.5">Missing Must-Haves</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e1dc]">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#fafaf8]">
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#111110]">{c.fullName}</p>
                    <p className="font-mono text-[11px] text-[#5c5c57]">{c.email || "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#3a3a36]">{c.roleTitle}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#111110] tabular-nums">{c.matchScore}</td>
                  <td className="px-4 py-3">
                    <select
                      value={c.stage}
                      onChange={(e) => updateStage(c.id, e.target.value as InboxApplicant["stage"])}
                      className="rounded border border-[#e2e1dc] bg-white px-2 py-1 text-xs capitalize"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5c5c57]">
                    {c.missingMustHaves.length > 0 ? (
                      <span className="text-rose-700">{c.missingMustHaves.join(", ")}</span>
                    ) : (
                      <span className="text-[#166534]">All met</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      {c.email && (
                        <a
                          href={`mailto:${c.email}?subject=${encodeURIComponent(`Regarding ${c.roleTitle}`)}`}
                          className="rounded border border-[#e2e1dc] p-1 text-[#163a2e] hover:bg-[#eef3f0]"
                          title="Email candidate"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => removeApplicant(c.id)}
                        className="rounded border border-[#e2e1dc] p-1 text-[#8c8c85] hover:text-rose-700"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
