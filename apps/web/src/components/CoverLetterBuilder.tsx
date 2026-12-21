"use client";

import { Bookmark, Check, Copy, FileText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { GrowthSlot } from "@/components/GrowthSlot";
import { extractJobKeywords } from "@/modules/ats/analyzer";
import { parseStructuredResume } from "@/modules/resumes/parser";

export function CoverLetterBuilder() {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [copied, setCopied] = useState(false);
  const [clipCopied, setClipCopied] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("cp_resume_draft");
      if (saved && saved.trim().length > 30) setResumeText(saved);
      const rawJob = sessionStorage.getItem("cp_selected_job");
      if (rawJob) {
        const j = JSON.parse(rawJob) as { title?: string; companyName?: string; descriptionText?: string };
        if (j.title) setRole(j.title);
        if (j.companyName) setCompany(j.companyName);
        if (j.descriptionText) setJdText(j.descriptionText);
      }
    } catch {
      // ignore
    }
  }, []);

  const draft = useMemo(() => {
    const parsed = parseStructuredResume(resumeText);
    const jdKw = extractJobKeywords(jdText, 10);
    const lowerRes = resumeText.toLowerCase();
    const matched = jdKw.filter((k) => lowerRes.includes(k.toLowerCase()));
    const bestBullets = parsed.bullets.slice(0, 2);
    const sender = name.trim() || "[YOUR NAME]";
    const targetCompany = company.trim() || "[COMPANY NAME]";
    const targetRole = role.trim() || "[ROLE TITLE]";

    const p1 = `I am writing to express my interest in the ${targetRole} position at ${targetCompany}. My background aligns closely with ${
      matched.length > 0 ? matched.slice(0, 4).join(", ") : "[ADD 2-3 MATCHING SKILLS FROM THE JD]"
    }, and I am drawn to ${targetCompany}'s work on [ADD ONE SPECIFIC PRODUCT OR INITIATIVE YOU GENUINELY ADMIRE].`;

    const p2 =
      bestBullets.length > 0
        ? `In my recent experience, two verified examples directly relevant to this role include:\n\n• ${bestBullets.join("\n• ")}\n\nThese experiences taught me to focus on clear deliverables and measurable reliability rather than activity alone.`
        : `In my recent work, I delivered [ADD ONE VERIFIED FACT/OUTCOME FROM YOUR RESUME — DO NOT INVENT NUMBERS]. This gave me hands-on depth directly relevant to ${targetRole}.`;

    const p3 = `I would welcome the opportunity to discuss how I can contribute to ${targetCompany}'s ${targetRole} goals during a brief conversation. Thank you for your time and consideration.\n\nBest regards,\n${sender}`;

    return {
      text: `Dear ${targetCompany} Hiring Team,\n\n${p1}\n\n${p2}\n\n${p3}`,
      matched,
      sourceBullets: bestBullets.length,
    };
  }, [name, company, role, resumeText, jdText]);

  const bookmarkletHref = `javascript:(()=>{const d=encodeURIComponent((document.body.innerText||'').slice(0,4000));const t=encodeURIComponent(document.title||'');window.open('${typeof window !== "undefined" ? window.location.origin : ""}/tailor?clipTitle='+t+'&clipText='+d,'_blank');})();`;

  async function copyLetter() {
    await navigator.clipboard.writeText(draft.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function copyBookmarklet() {
    await navigator.clipboard.writeText(bookmarkletHref);
    setClipCopied(true);
    setTimeout(() => setClipCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="panel space-y-4 p-6 lg:col-span-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Your name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ananya Sharma"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-white/12 dark:bg-[#151c27]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Company</span>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Stripe"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-white/12 dark:bg-[#151c27]"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Target role</span>
            <input
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Senior Backend Engineer"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-white/12 dark:bg-[#151c27]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Your resume text (auto-loaded if previously uploaded)
            </span>
            <textarea
              rows={5}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your resume bullets or upload on /tailor first..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-white/12 dark:bg-[#151c27]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Job description</span>
            <textarea
              rows={4}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste job requirements..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-white/12 dark:bg-[#151c27]"
            />
          </label>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="panel flex h-full flex-col p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-white/10">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Evidence-Locked Draft ({draft.sourceBullets} resume bullet{draft.sourceBullets === 1 ? "" : "s"} linked)
              </div>
              <button
                type="button"
                onClick={() => void copyLetter()}
                className="btn-brand inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied!" : "Copy letter"}
              </button>
            </div>
            <pre className="mt-4 flex-1 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {draft.text}
            </pre>
            {draft.matched.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-200 pt-3 dark:border-white/10">
                {draft.matched.slice(0, 8).map((k) => (
                  <span
                    key={k}
                    className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    ✓ {k}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Zero-install Job Clipper Bookmarklet */}
      <div className="panel flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <Bookmark className="h-4 w-4" />
          </span>
          <div>
            <p className="font-semibold text-slate-950 dark:text-white">
              One-Click Job Clipper Bookmarklet (Zero Extension Needed)
            </p>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              Copy this bookmarklet URL into a browser bookmark. Click it on any career page to send the JD straight into Tailor.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void copyBookmarklet()}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-semibold text-slate-900 hover:border-emerald-500 dark:border-white/12 dark:bg-[#151c27] dark:text-white"
        >
          {clipCopied ? "Copied bookmarklet!" : "Copy clipper URL"}
        </button>
      </div>

      <GrowthSlot placement="cover-letter" />
    </div>
  );
}
