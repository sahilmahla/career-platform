"use client";

import { CheckCircle2, FileText, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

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
      <div className="rounded-md border border-[#163a2e]/25 bg-[#eef3f0] p-5 text-[13px] text-[#111110]">
        <p className="flex items-center gap-2 font-semibold text-[#163a2e]">
          <CheckCircle2 className="h-4 w-4" />
          Application submitted for {jobTitle}
        </p>
        <p className="mt-2 text-xs text-[#3a3a36]">
          Your resume scored <strong className="font-mono tabular-nums">{receipt.matchScore}/100</strong>{" "}
          against the role criteria and is queued in the employer&apos;s shortlist inbox.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <h2 className="font-serif text-xl text-[#111110]">Apply directly</h2>
      <p className="text-xs leading-relaxed text-[#5c5c57]">
        Your resume goes straight into the hiring team&apos;s ranked shortlist — no external redirects.
      </p>

      <input
        required
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        placeholder="Full name *"
        className={INPUT_CLS}
      />
      <input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address *"
        className={INPUT_CLS}
      />
      <input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="Phone (optional)"
        className={INPUT_CLS}
      />
      <textarea
        rows={3}
        value={coverNote}
        onChange={(e) => setCoverNote(e.target.value)}
        placeholder="Short note to the hiring team (optional)"
        className={INPUT_CLS}
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-[#cfcec6] bg-[#fafaf8] px-4 py-3.5 text-xs font-medium text-[#111110] hover:border-[#163a2e]"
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
            <FileText className="h-4 w-4 text-[#163a2e]" />
            {file.name}
          </>
        ) : (
          <>
            <UploadCloud className="h-4 w-4 text-[#163a2e]" />
            Attach PDF / DOCX resume *
          </>
        )}
      </button>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md bg-[#163a2e] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit Direct Application"}
      </button>

      {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
    </form>
  );
}
