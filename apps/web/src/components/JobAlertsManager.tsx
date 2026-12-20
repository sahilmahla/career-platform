"use client";

import { Bell, Rss, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

interface SavedAlert {
  id: string;
  query: string;
  workMode: string;
  cadence: "daily" | "weekly";
  createdAt: string;
}

const STORAGE_KEY = "cp_job_alerts";

export function JobAlertsManager({ initialQuery = "" }: { initialQuery?: string }) {
  const [alerts, setAlerts] = useState<SavedAlert[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [workMode, setWorkMode] = useState("remote");
  const [cadence, setCadence] = useState<"daily" | "weekly">("weekly");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedAlert[];
        if (Array.isArray(parsed)) setAlerts(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  function persist(next: SavedAlert[]) {
    setAlerts(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function addAlert(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!query.trim()) return;
    persist([
      {
        id: `alert-${Date.now()}`,
        query: query.trim(),
        workMode,
        cadence,
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...alerts,
    ]);
    setQuery("");
  }

  return (
    <div className="panel overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 bg-[#fafaf8] px-4 py-2.5 text-left text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
      >
        <span className="inline-flex items-center gap-2">
          <Bell className="h-3.5 w-3.5 text-[#163a2e]" />
          Saved searches &amp; job alerts ({alerts.length})
        </span>
        <span className="inline-flex items-center gap-3 font-mono text-[10px] text-[#5c5c57]">
          <a
            href="/api/jobs/feed.xml"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 text-[#163a2e] hover:underline"
          >
            <Rss className="h-3 w-3" /> RSS
          </a>
          {open ? "Hide" : "Manage"}
        </span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-[#e2e1dc] p-4">
          <form onSubmit={addAlert} className="grid gap-2 sm:grid-cols-12">
            <input
              required
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Role or skill (e.g. Backend Go, Data Analyst)"
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-1.5 text-xs outline-none focus:border-[#163a2e] sm:col-span-6"
            />
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs outline-none focus:border-[#163a2e] sm:col-span-2"
            >
              <option value="any">Any mode</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
            <select
              value={cadence}
              onChange={(e) => setCadence(e.target.value as "daily" | "weekly")}
              className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1.5 text-xs outline-none focus:border-[#163a2e] sm:col-span-2"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
            <button type="submit" className="rounded-md bg-[#163a2e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1e4d3e] sm:col-span-2">
              Save alert
            </button>
          </form>

          {alerts.length > 0 && (
            <ul className="divide-y divide-[#e2e1dc]">
              {alerts.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <div>
                    <strong className="text-[#111110]">{a.query}</strong>{" "}
                    <span className="font-mono text-[10px] uppercase text-[#5c5c57]">
                      · {a.workMode} · {a.cadence}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => persist(alerts.filter((x) => x.id !== a.id))}
                    className="rounded p-1 text-[#8c8c85] hover:text-rose-700"
                    aria-label="Delete alert"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-[#5c5c57]">
            Alerts save locally right now (zero email spam). Subscribe to the RSS feed above or connect transactional email to enable automated digests.
          </p>
        </div>
      )}
    </div>
  );
}
