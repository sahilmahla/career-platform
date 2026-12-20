"use client";

import { Check, Copy, Download, Mail, Star, Trash2, X } from "lucide-react";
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
  decision?: "strong_yes" | "yes" | "neutral" | "no" | "strong_no";
  notes: string;
  source: string;
  savedAt: string;
}

const INBOX_KEY = "cp_employer_inbox";
const STAGES: InboxApplicant["stage"][] = ["new", "shortlisted", "interview", "offer", "rejected"];
const DECISIONS: Array<{ id: NonNullable<InboxApplicant["decision"]>; label: string }> = [
  { id: "strong_yes", label: "Strong Yes" },
  { id: "yes", label: "Yes" },
  { id: "neutral", label: "Neutral" },
  { id: "no", label: "No" },
  { id: "strong_no", label: "Strong No" },
];

function ageDays(iso: string): number {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.floor((Date.now() - t) / 86_400_000));
}

export function ApplicantInbox() {
  const [items, setItems] = useState<InboxApplicant[]>([]);
  const [stageFilter, setStageFilter] = useState<"all" | InboxApplicant["stage"]>("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [retentionDays, setRetentionDays] = useState(90);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(INBOX_KEY);
      if (raw) setItems(JSON.parse(raw) as InboxApplicant[]);
      const rawWs = localStorage.getItem("cp_employer_workspace");
      if (rawWs) {
        const ws = JSON.parse(rawWs) as { retentionDays?: string };
        const n = Number(ws.retentionDays);
        if (n >= 7) setRetentionDays(n);
      }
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

  function updateApplicant(id: string, patch: Partial<InboxApplicant>) {
    persist(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  function bulkStage(stage: InboxApplicant["stage"]) {
    const ids = new Set(Object.keys(selected).filter((k) => selected[k]));
    if (ids.size === 0) return;
    persist(items.map((it) => (ids.has(it.id) ? { ...it, stage } : it)));
    setSelected({});
  }

  function bulkDelete() {
    const ids = new Set(Object.keys(selected).filter((k) => selected[k]));
    if (ids.size === 0) return;
    persist(items.filter((it) => !ids.has(it.id)));
    setSelected({});
  }

  function purgeExpired() {
    persist(items.filter((it) => ageDays(it.savedAt) < retentionDays));
  }

  function removeApplicant(id: string) {
    persist(items.filter((it) => it.id !== id));
    if (drawerId === id) setDrawerId(null);
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const header = ["name", "email", "role", "score", "stage", "rating", "decision", "matched", "missing_must_haves", "source", "saved_at", "notes"];
    const rows = items.map((c) =>
      [c.fullName, c.email, c.roleTitle, String(c.matchScore), c.stage, String(c.rating), c.decision ?? "", c.matchedSkills.join("; "), c.missingMustHaves.join("; "), c.source, c.savedAt, c.notes]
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

  const selectedCount = Object.values(selected).filter(Boolean).length;
  const expiredCount = items.filter((it) => ageDays(it.savedAt) >= retentionDays).length;
  const drawerApplicant = items.find((i) => i.id === drawerId) ?? null;

  function buildEmailTemplate(c: InboxApplicant, kind: "invite" | "screen" | "reject") {
    if (kind === "invite") {
      return `Hi ${c.fullName},\n\nThank you for applying for ${c.roleTitle}. We reviewed your background and would love to invite you to an interview.\n\nPlease share 2–3 times that work for you over the next few days.\n\nBest regards,\nHiring Team`;
    }
    if (kind === "screen") {
      return `Hi ${c.fullName},\n\nWe enjoyed reviewing your profile for ${c.roleTitle} and would like to schedule a quick 20-minute introductory call.\n\nPlease reply with your availability and preferred contact number.\n\nBest regards,\nHiring Team`;
    }
    return `Hi ${c.fullName},\n\nThank you for your interest in ${c.roleTitle}. After careful review against our current requirements, we are moving forward with other candidates at this time.\n\nWe appreciate your time and wish you the best in your search.\n\nBest regards,\nHiring Team`;
  }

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

      {expiredCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-600/30 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
          <span>
            <strong>{expiredCount}</strong> candidate record(s) exceed your <strong>{retentionDays}-day</strong> GDPR retention policy.
          </span>
          <button
            type="button"
            onClick={purgeExpired}
            className="rounded border border-amber-700/30 bg-white px-2.5 py-1 text-xs font-medium text-amber-950 hover:bg-amber-100"
          >
            Purge expired records
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex max-w-full overflow-x-auto rounded-md border border-[#e2e1dc] bg-[#f2f2ee] p-0.5 text-xs font-medium">
            {(["all", ...STAGES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`shrink-0 rounded-[4px] px-2.5 py-1 capitalize ${stageFilter === st ? "bg-white text-[#111110]" : "text-[#5c5c57]"}`}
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

      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#163a2e]/25 bg-[#eef3f0] px-4 py-2 text-xs">
          <span className="font-medium text-[#163a2e]">{selectedCount} selected</span>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => bulkStage("shortlisted")} className="rounded border border-[#e2e1dc] bg-white px-2.5 py-1 text-[#111110]">Shortlist</button>
            <button type="button" onClick={() => bulkStage("interview")} className="rounded border border-[#e2e1dc] bg-white px-2.5 py-1 text-[#111110]">Interview</button>
            <button type="button" onClick={() => bulkStage("rejected")} className="rounded border border-[#e2e1dc] bg-white px-2.5 py-1 text-[#111110]">Reject</button>
            <button type="button" onClick={bulkDelete} className="rounded border border-rose-200 bg-white px-2.5 py-1 text-rose-700">Delete</button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <div className="panel space-y-3 p-8 text-sm text-[#5c5c57]">
          <p className="font-medium text-[#111110]">No candidates saved to this inbox yet.</p>
          <p className="max-w-xl leading-relaxed text-xs">
            Run a batch in the Bulk Shortlister and click <strong>Save to Inbox</strong> to manage
            candidates, scorecards, bulk stage moves, and email templates locally — or connect{" "}
            <code className="font-mono">DATABASE_URL</code> for live multi-user syncing.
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
                <th className="w-9 px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all visible"
                    checked={filtered.length > 0 && filtered.every((c) => selected[c.id])}
                    onChange={(e) => {
                      const next: Record<string, boolean> = {};
                      if (e.target.checked) filtered.forEach((c) => { next[c.id] = true; });
                      setSelected(next);
                    }}
                    className="h-3.5 w-3.5 accent-[#163a2e]"
                  />
                </th>
                <th className="px-3 py-2.5">Candidate</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Score</th>
                <th className="px-3 py-2.5">Rating</th>
                <th className="px-3 py-2.5">Stage</th>
                <th className="px-3 py-2.5">Age</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e1dc]">
              {filtered.map((c) => {
                const days = ageDays(c.savedAt);
                const overRetention = days >= retentionDays;
                return (
                  <tr key={c.id} className="hover:bg-[#fafaf8]">
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${c.fullName}`}
                        checked={Boolean(selected[c.id])}
                        onChange={(e) => setSelected((p) => ({ ...p, [c.id]: e.target.checked }))}
                        className="h-3.5 w-3.5 accent-[#163a2e]"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <button type="button" onClick={() => setDrawerId(c.id)} className="text-left font-medium text-[#111110] hover:text-[#163a2e] hover:underline">
                        {c.fullName}
                      </button>
                      <p className="font-mono text-[11px] text-[#5c5c57]">{c.email || "—"}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#3a3a36]">{c.roleTitle}</td>
                    <td className="px-3 py-3 font-mono font-semibold text-[#111110] tabular-nums">{c.matchScore}</td>
                    <td className="px-3 py-3 font-mono text-xs text-[#5c5c57] tabular-nums">
                      {c.rating > 0 ? `${c.rating}/5` : "—"}
                    </td>
                    <td className="px-3 py-3">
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
                    <td className="px-3 py-3 font-mono text-[11px] tabular-nums">
                      <span className={overRetention ? "font-semibold text-amber-800" : "text-[#5c5c57]"}>
                        {days}d{overRetention ? " !" : ""}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDrawerId(c.id)}
                          className="rounded border border-[#e2e1dc] bg-white px-2 py-1 text-[11px] font-medium text-[#111110] hover:border-[#163a2e]"
                        >
                          Scorecard
                        </button>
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
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Candidate Scorecard & Email Templates Drawer */}
      {drawerApplicant && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#111110]/30" role="dialog" aria-modal="true">
          <button type="button" className="hidden flex-1 sm:block" onClick={() => setDrawerId(null)} aria-label="Close" />
          <aside className="flex h-full w-full max-w-lg flex-col border-l border-[#e2e1dc] bg-[#fafaf8] shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-[#e2e1dc] bg-white px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">{drawerApplicant.roleTitle}</p>
                <h2 className="mt-0.5 font-serif text-2xl text-[#111110]">{drawerApplicant.fullName}</h2>
                <p className="font-mono text-xs text-[#163a2e] tabular-nums">Match score: {drawerApplicant.matchScore}%</p>
              </div>
              <button type="button" onClick={() => setDrawerId(null)} className="rounded border border-[#e2e1dc] p-1.5 text-[#5c5c57]" aria-label="Close drawer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4 space-y-3">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Reviewer scorecard</div>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateApplicant(drawerApplicant.id, { rating: n })}
                      className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 font-mono text-xs ${
                        drawerApplicant.rating >= n
                          ? "border-[#163a2e] bg-[#eef3f0] text-[#163a2e]"
                          : "border-[#e2e1dc] bg-[#fafaf8] text-[#5c5c57]"
                      }`}
                    >
                      <Star className="h-3 w-3" /> {n}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {DECISIONS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => updateApplicant(drawerApplicant.id, { decision: d.id })}
                      className={`rounded border px-2 py-1 text-[11px] font-medium ${
                        drawerApplicant.decision === d.id
                          ? "border-[#163a2e] bg-[#163a2e] text-white"
                          : "border-[#e2e1dc] bg-[#fafaf8] text-[#111110]"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={drawerApplicant.notes}
                  onChange={(e) => updateApplicant(drawerApplicant.id, { notes: e.target.value })}
                  placeholder="Structured hiring notes, interview takeaways, or follow-ups..."
                  className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-2.5 text-xs outline-none focus:border-[#163a2e]"
                />
              </section>

              <section className="rounded-[10px] border border-[#e2e1dc] bg-white p-4 space-y-2.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Email templates</div>
                {(["invite", "screen", "reject"] as const).map((kind) => {
                  const body = buildEmailTemplate(drawerApplicant, kind);
                  const label = kind === "invite" ? "Interview invite" : kind === "screen" ? "20-min screen call" : "Polite update / reject";
                  return (
                    <div key={kind} className="flex items-center justify-between gap-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-xs">
                      <span className="font-medium text-[#111110]">{label}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(body);
                            setCopiedKey(`${drawerApplicant.id}-${kind}`);
                            setTimeout(() => setCopiedKey(null), 1600);
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#e2e1dc] bg-white px-2 py-1 text-[11px]"
                        >
                          {copiedKey === `${drawerApplicant.id}-${kind}` ? <Check className="h-3 w-3 text-[#163a2e]" /> : <Copy className="h-3 w-3" />} Copy
                        </button>
                        {drawerApplicant.email && (
                          <a
                            href={`mailto:${drawerApplicant.email}?subject=${encodeURIComponent(`Regarding ${drawerApplicant.roleTitle}`)}&body=${encodeURIComponent(body)}`}
                            className="rounded bg-[#163a2e] px-2 py-1 text-[11px] font-medium text-white"
                          >
                            Send
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
