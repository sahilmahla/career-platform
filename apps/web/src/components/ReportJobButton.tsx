"use client";

import { Flag } from "lucide-react";
import { useState } from "react";

export function ReportJobButton({ jobId }: { jobId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<"expired" | "ghost_job" | "spam_scam" | "wrong_link" | "other">("expired");
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, details: details || undefined }),
      });
      const data = await res.json();
      setStatus(data.message ?? (res.ok ? "Report submitted." : "Could not submit report."));
      if (res.ok) setDetails("");
    } catch {
      setStatus("Network error submitting report.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#991b1b]"
      >
        <Flag className="h-3 w-3" />
        Report expired or suspicious listing
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2.5 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
        Flag listing
      </p>
      <select
        value={reason}
        onChange={(e) => setReason(e.target.value as typeof reason)}
        className="w-full rounded border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs text-[#111110]"
      >
        <option value="expired">Role expired / closed</option>
        <option value="wrong_link">Broken or middleman link</option>
        <option value="ghost_job">Suspected ghost job</option>
        <option value="spam_scam">Spam or scam</option>
        <option value="other">Other</option>
      </select>
      <input
        value={details}
        onChange={(e) => setDetails(e.target.value)}
        placeholder="Optional note..."
        className="w-full rounded border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs text-[#111110]"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded bg-[#111110] px-3 py-1 text-xs font-medium text-white disabled:opacity-60"
        >
          {submitting ? "Sending..." : "Submit"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded border border-[#e2e1dc] bg-white px-3 py-1 text-xs text-[#5c5c57]"
        >
          Cancel
        </button>
      </div>
      {status && <p className="text-[11px] text-[#163a2e]">{status}</p>}
    </form>
  );
}
