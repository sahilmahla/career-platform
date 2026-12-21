"use client";

import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  Printer,
  Quote,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { brand } from "@/config/brand";
import { decodeSharedPack, type SharedShortlistPack } from "@/modules/shortlist/share";

type Decision = "approve" | "hold" | "reject";

export function ClientShortlistView() {
  const [pack, setPack] = useState<SharedShortlistPack | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [blind, setBlind] = useState(true);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash || window.location.search);
    const raw = params.get("p") ?? hash;
    if (!raw) {
      setInvalid(true);
      return;
    }
    const decoded = decodeSharedPack(raw);
    if (!decoded) {
      setInvalid(true);
      return;
    }
    setPack(decoded);
    setBlind(decoded.defaultBlind);
  }, []);

  async function copyFeedback() {
    if (!pack) return;
    const lines = [
      `Client Shortlist Feedback — ${pack.roleTitle} (${pack.clientName})`,
      `Prepared by: ${pack.agencyName}`,
      "",
      ...pack.candidates.map((c) => {
        const d = decisions[c.id] ? decisions[c.id]!.toUpperCase() : "PENDING";
        const note = comments[c.id]?.trim();
        return `- ${blind ? c.label : c.realName} (${c.score}%): ${d}${note ? ` — "${note}"` : ""}`;
      }),
    ];
    await navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (invalid) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-20 text-center">
        <h1 className="font-serif text-3xl text-slate-950 dark:text-white">
          Shortlist link missing or invalid
        </h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Generate a fresh shareable client shortlist pack directly from the Bulk Shortlister.
        </p>
        <Link
          href="/employer/shortlist"
          className="btn-brand mt-6 inline-flex rounded-xl px-5 py-2.5 text-xs font-semibold"
        >
          Open Bulk Shortlister
        </Link>
      </main>
    );
  }

  if (!pack) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-16 text-center text-sm text-slate-500">
        Loading client shortlist pack…
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/80 p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              {pack.agencyName} → {pack.clientName}
            </p>
            <h1 className="mt-1 font-serif text-3xl text-slate-950 dark:text-white">
              {pack.roleTitle} — Client Shortlist
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Top {pack.candidates.length} selected from {pack.totalScreened} screened resumes ·{" "}
              {new Date(pack.createdAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => setBlind((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                blind
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-300"
              }`}
            >
              {blind ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {blind ? "Blind Mode ON" : "Blind Mode OFF"}
            </button>
            <button
              type="button"
              onClick={() => void copyFeedback()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-slate-300 dark:border-white/12 dark:bg-[#151c27] dark:text-white"
            >
              {copied ? <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Feedback copied!" : "Copy feedback"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-brand inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-white/8">
          {pack.candidates.map((c) => {
            const dec = decisions[c.id];
            return (
              <article key={c.id} className="space-y-4 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-950 dark:text-white">
                        {blind ? c.label : c.realName}
                      </h2>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-300">
                        {c.score}/100
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          c.integrityRisk === "clean"
                            ? "border-emerald-500/20 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300"
                            : c.integrityRisk === "watch"
                              ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {c.integrityRisk === "clean" ? (
                          <ShieldCheck className="h-3 w-3" />
                        ) : (
                          <ShieldAlert className="h-3 w-3" />
                        )}
                        Integrity {c.integrityScore}/100
                      </span>
                      {c.yearsEstimate !== null && (
                        <span className="text-xs text-slate-500">~{c.yearsEstimate}+ yrs</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{c.reason}</p>
                  </div>

                  <div className="flex items-center gap-1.5 print:hidden">
                    {(["approve", "hold", "reject"] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setDecisions((p) => ({ ...p, [c.id]: opt }))}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold capitalize transition ${
                          dec === opt
                            ? opt === "approve"
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : opt === "hold"
                                ? "border-amber-500 bg-amber-500 text-white"
                                : "border-rose-600 bg-rose-600 text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-white/12 dark:bg-[#151c27] dark:text-slate-300"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {c.evidence.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <Quote className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      Verbatim Resume Proof
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-800 dark:text-slate-200">
                      {c.evidence.map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {c.integrityFlags.length > 0 && (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider">
                      Anti-Spam Notice:
                    </span>{" "}
                    {c.integrityFlags.join(" · ")}
                  </div>
                )}

                {c.verifyQuestions.length > 0 && (
                  <div>
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      <HelpCircle className="h-3 w-3 text-sky-600 dark:text-sky-400" />
                      Suggested Screening Verification Questions
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                      {c.verifyQuestions.map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <input
                  type="text"
                  value={comments[c.id] ?? ""}
                  onChange={(e) => setComments((p) => ({ ...p, [c.id]: e.target.value }))}
                  placeholder="Add hiring manager feedback (included when copying summary)..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-emerald-500 print:hidden dark:border-white/10 dark:bg-[#151c27] dark:text-white"
                />
              </article>
            );
          })}
        </div>

        {/* Subtle viral agency-to-client loop footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 text-xs text-slate-500 dark:border-white/10 dark:bg-white/[0.02]">
          <span>
            Shortlisted with <strong className="text-slate-900 dark:text-white">{brand.name}</strong> — evidence-first screening &amp; blind review.
          </span>
          <Link
            href="/employer/shortlist"
            className="font-semibold text-emerald-600 hover:underline print:hidden dark:text-emerald-400"
          >
            Run your own free batch →
          </Link>
        </div>
      </div>
    </main>
  );
}
