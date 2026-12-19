"use client";

import { CheckCircle2, FileText, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

export function DirectApplyForm({ jobId, jobTitle }: { jobId: string; jobTitle: string }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [coverNote, setCoverNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ applicationId: string; matchScore: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Attach your PDF, DOCX, or TXT resume.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("fullName", fullName);
      fd.append("email", email);
      fd.append("phone", phone);
      fd.append("coverNote", coverNote);
      fd.append("file", file);

      const res = await fetch(`/api/jobs/${encodeURIComponent(jobId)}/apply`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not submit application.");
        return;
      }
      setReceipt({
        applicationId: data.applicationId,
        matchScore: data.matchScore,
      });
    } catch {
      setError("Network error while submitting application.");
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-6 text-sm text-teal-950">
        <p className="flex items-center gap-2 font-bold">
          <CheckCircle2 className="h-5 w-5 text-teal-700" />
          Application submitted directly for {jobTitle}!
        </p>
        <p className="mt-2 text-xs text-teal-900">
          Your resume scored <strong>{receipt.matchScore}/100</strong> against the role criteria and
          is now queued in the employer&apos;s shortlist inbox.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-base font-bold text-slate-900">Apply directly on-platform</h2>
      <p className="text-xs text-slate-600">
        Your resume goes straight into the hiring team&apos;s ranked shortlist — no external
        redirects.
      </p>

      <input
        required
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        placeholder="Full name *"
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
      />
      <input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address *"
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
      />
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="Phone (optional)"
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
      />
      <textarea
        rows={3}
        value={coverNote}
        onChange={(e) => setCoverNote(e.target.value)}
        placeholder="Short note to the hiring team (optional)"
        className="w-full rounded-xl border border-slate-300 p-3 text-sm"
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-semibold text-slate-700 hover:border-teal-500"
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="sr-only"
        />
        {file ? (
          <>
            <FileText className="h-4 w-4 text-teal-700" />
            {file.name}
          </>
        ) : (
          <>
            <UploadCloud className="h-4 w-4 text-teal-700" />
            Attach PDF / DOCX resume *
          </>
        )}
      </button>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit Direct Application"}
      </button>

      {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
    </form>
  );
}
