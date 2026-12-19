"use client";

import { useEffect, useState } from "react";

type Status = "saved" | "applied" | "interview" | "offer" | "rejected" | "archived";

interface ApplicationItem {
  id: string;
  companyName: string;
  roleTitle: string;
  jobUrl: string | null;
  status: Status;
  notes: string;
  updatedAt: string;
}

const STATUSES: Status[] = ["saved", "applied", "interview", "offer", "rejected", "archived"];
const STORAGE_KEY = "cp_local_applications";
const INPUT_CLS =
  "rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

export function TrackerBoard() {
  const [items, setItems] = useState<ApplicationItem[]>([]);
  const [mode, setMode] = useState<"account" | "local">("local");
  const [companyName, setCompanyName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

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

    if (mode === "account") {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          roleTitle,
          jobUrl: jobUrl || undefined,
          notes: notes || undefined,
          status: "saved",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not add application.");
        return;
      }
      setItems((prev) => [data.application as ApplicationItem, ...prev]);
    } else {
      const item: ApplicationItem = {
        id: crypto.randomUUID(),
        companyName: companyName.trim(),
        roleTitle: roleTitle.trim(),
        jobUrl: jobUrl.trim() || null,
        status: "saved",
        notes: notes.trim(),
        updatedAt: new Date().toISOString(),
      };
      saveLocal([item, ...items]);
    }

    setCompanyName("");
    setRoleTitle("");
    setJobUrl("");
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
    const header = ["company", "role", "status", "url", "notes", "updated_at"];
    const escape = (v: string) => `"${v.replaceAll('"', '""')}"`;
    const rows = items.map((it) =>
      [it.companyName, it.roleTitle, it.status, it.jobUrl ?? "", it.notes, it.updatedAt]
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

  const counts = STATUSES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = items.filter((i) => i.status === s).length;
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <div className="panel grid grid-cols-2 divide-x divide-y divide-[#e2e1dc] overflow-hidden sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {STATUSES.map((s) => (
          <div key={s} className="p-3.5 text-center">
            <div className="font-mono text-xl font-semibold text-[#111110] tabular-nums">
              {counts[s] ?? 0}
            </div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">{s}</div>
          </div>
        ))}
      </div>

      <form onSubmit={addItem} className="panel grid gap-2.5 p-4 sm:grid-cols-12">
        <input
          required
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          placeholder="Company"
          className={`${INPUT_CLS} sm:col-span-3`}
        />
        <input
          required
          value={roleTitle}
          onChange={(e) => setRoleTitle(e.target.value)}
          placeholder="Role title"
          className={`${INPUT_CLS} sm:col-span-3`}
        />
        <input
          value={jobUrl}
          onChange={(e) => setJobUrl(e.target.value)}
          placeholder="Job URL (optional)"
          className={`${INPUT_CLS} sm:col-span-4`}
        />
        <button
          type="submit"
          className="rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e] sm:col-span-2"
        >
          Add job
        </button>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (optional — referral, deadline, resume version used)"
          className={`${INPUT_CLS} sm:col-span-12`}
        />
      </form>

      {error && <p className="text-[13px] text-rose-700">{error}</p>}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5c5c57]">
        <span>
          Storage mode:{" "}
          <strong className="text-[#111110]">
            {mode === "account"
              ? "Synced to your PostgreSQL account"
              : "Local browser (sign in under Account to sync across devices)"}
          </strong>
        </span>
        {items.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="rounded-md border border-[#e2e1dc] bg-white px-3 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Export CSV
          </button>
        )}
      </div>

      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-[#e2e1dc] bg-[#f2f2ee] font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
            <tr>
              <th className="px-4 py-2.5">Company</th>
              <th className="px-4 py-2.5">Role</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Notes</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e2e1dc]">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#5c5c57]">
                  No applications tracked yet.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="hover:bg-[#fafaf8]">
                  <td className="px-4 py-3 font-medium text-[#111110]">{item.companyName}</td>
                  <td className="px-4 py-3 text-[#3a3a36]">
                    {item.jobUrl ? (
                      <a
                        href={item.jobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#163a2e] hover:underline"
                      >
                        {item.roleTitle} ↗
                      </a>
                    ) : (
                      item.roleTitle
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={item.status}
                      onChange={(e) => void updateStatus(item.id, e.target.value as Status)}
                      className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-2 py-1 text-xs capitalize text-[#111110]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#5c5c57]">{item.notes || "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void removeItem(item.id)}
                      className="text-xs font-medium text-rose-700 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
