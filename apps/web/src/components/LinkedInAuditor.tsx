"use client";

import { AlertTriangle, CheckCircle2, UserCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { GrowthSlot } from "@/components/GrowthSlot";
import { extractJobKeywords } from "@/modules/ats/analyzer";

export function LinkedInAuditor() {
  const [headline, setHeadline] = useState("");
  const [about, setAbout] = useState("");
  const [experience, setExperience] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [analyzed, setAnalyzed] = useState(false);

  const report = useMemo(() => {
    const h = headline.trim();
    const a = about.trim();
    const e = experience.trim();
    const combined = `${h}\n${a}\n${e}`.toLowerCase();

    const checks: Array<{ label: string; pass: boolean; pts: number; max: number; note: string }> = [];

    // 1. Headline (25 pts)
    const hLenOk = h.length >= 45 && h.length <= 220;
    const hHasValue = /\|/.test(h) || /helping|building|scaling|leading|for\b/i.test(h);
    const hPts = (hLenOk ? 13 : h.length >= 20 ? 7 : 0) + (hHasValue ? 12 : h.length > 0 ? 5 : 0);
    checks.push({
      label: "Headline strength & searchability",
      pass: hPts >= 20,
      pts: hPts,
      max: 25,
      note:
        hPts >= 20
          ? "Strong searchable headline with clear role + value framing."
          : "Use Role | 2–3 core skills | concrete scope or domain (60–160 chars).",
    });

    // 2. About opening hook (20 pts)
    const firstSentence = a.split(/\n/)[0]?.slice(0, 220) ?? "";
    const aLenOk = a.split(/\s+/).filter(Boolean).length >= 60;
    const aHookOk = firstSentence.length >= 50 && !/^(hi|hello|welcome|i am a passionate)/i.test(firstSentence);
    const aPts = (aLenOk ? 10 : a.length > 40 ? 5 : 0) + (aHookOk ? 10 : 0);
    checks.push({
      label: "About section hook & depth",
      pass: aPts >= 16,
      pts: aPts,
      max: 20,
      note:
        aPts >= 16
          ? "Opens directly with substance instead of generic filler."
          : "Lead with your strongest specialty & outcome in the first 2 lines before 'See more'.",
    });

    // 3. Experience measurable outcomes (25 pts)
    const metricHits = (e.match(/\b\d+%|\$\d+|\b\d+\s*(users|customers|clients|requests|k|m|x|hrs|hours|days|projects|engineers)\b/gi) ?? []).length;
    const ePts = metricHits >= 4 ? 25 : metricHits >= 2 ? 17 : metricHits === 1 ? 10 : 0;
    checks.push({
      label: "Quantified impact in Experience",
      pass: ePts >= 17,
      pts: ePts,
      max: 25,
      note:
        metricHits >= 2
          ? `Found ${metricHits} concrete metric signals.`
          : "Add at least 3 verified numbers (%, revenue, latency, team size, users) — never invent metrics.",
    });

    // 4. Target-role keyword alignment (20 pts)
    const targetKeywords = targetRole.trim().length >= 3 ? extractJobKeywords(targetRole, 10) : [];
    const matched = targetKeywords.filter((k) => combined.includes(k.toLowerCase()));
    const missing = targetKeywords.filter((k) => !combined.includes(k.toLowerCase()));
    const kwPts =
      targetKeywords.length === 0
        ? 10
        : Math.round((matched.length / targetKeywords.length) * 20);
    checks.push({
      label: "Target-role keyword match",
      pass: kwPts >= 14,
      pts: kwPts,
      max: 20,
      note:
        targetKeywords.length === 0
          ? "Add a target role or JD snippet to score exact recruiter search keywords."
          : missing.length === 0
            ? `Matched all ${matched.length} target keywords.`
            : `Matched ${matched.length}/${targetKeywords.length}. Missing: ${missing.slice(0, 6).join(", ")}.`,
    });

    // 5. Contact / CTA hygiene (10 pts)
    const hasCta = /email|reach out|open to|dm|portfolio|github|website|linkedin|@|https?:\/\//i.test(`${a} ${e}`);
    checks.push({
      label: "Contact / CTA / portfolio proof",
      pass: hasCta,
      pts: hasCta ? 10 : 0,
      max: 10,
      note: hasCta
        ? "Clear way for recruiters to verify work or contact you."
        : "End your About section with a link (GitHub/portfolio) or short contact line.",
    });

    const total = checks.reduce((sum, c) => sum + c.pts, 0);
    return { total, checks, matched, missing };
  }, [headline, about, experience, targetRole]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="panel space-y-4 p-6 lg:col-span-7">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              LinkedIn Headline
            </span>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Senior Backend Engineer | Go, PostgreSQL, Distributed Systems | Scaling SaaS APIs"
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm dark:border-white/12 dark:bg-[#151c27]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              About Section
            </span>
            <textarea
              rows={5}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Paste your LinkedIn About section..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-white/12 dark:bg-[#151c27]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Recent Experience Highlights
            </span>
            <textarea
              rows={5}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Paste bullet points from your latest 1–2 roles..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-white/12 dark:bg-[#151c27]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target Role or Job Description (optional)
            </span>
            <textarea
              rows={3}
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Paste target role requirements for keyword matching..."
              className="mt-1.5 w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-white/12 dark:bg-[#151c27]"
            />
          </label>

          <button
            type="button"
            onClick={() => setAnalyzed(true)}
            className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            <UserCheck className="h-4 w-4" />
            Audit my LinkedIn profile
          </button>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="panel p-6">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Recruiter Search Readiness
            </p>
            <p className="mt-2 font-mono text-5xl font-bold text-slate-950 tabular-nums dark:text-white">
              {analyzed || headline || about || experience ? report.total : "—"}
              <span className="ml-1 text-base font-normal text-slate-400">/ 100</span>
            </p>
            <div className="mt-5 space-y-3 border-t border-slate-200 pt-4 dark:border-white/10">
              {report.checks.map((c) => (
                <div key={c.label} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                      {c.pass ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                      )}
                      {c.label}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-slate-500">
                      {c.pts}/{c.max}
                    </span>
                  </div>
                  <p className="pl-5 text-slate-600 dark:text-slate-400">{c.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <GrowthSlot placement="linkedin-audit" />
    </div>
  );
}
