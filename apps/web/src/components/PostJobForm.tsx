"use client";

import { ArrowRight, CheckCircle2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const INPUT_CLS =
  "w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85] focus:border-[#163a2e]";

export function PostJobForm() {
  const [companyName, setCompanyName] = useState("");
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("Remote");
  const [workMode, setWorkMode] = useState<"remote" | "hybrid" | "onsite">("remote");
  const [employmentType, setEmploymentType] = useState<"full_time" | "part_time" | "contract" | "internship">("full_time");
  const [salaryCurrency, setSalaryCurrency] = useState("USD");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [mustHaveSkills, setMustHaveSkills] = useState("");
  const [descriptionText, setDescriptionText] = useState("");
  const [knockouts, setKnockouts] = useState<string[]>([
    "Are you authorized to work in the listed location?",
    "What is your notice period / earliest start date?",
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<{ persisted: boolean; message?: string; url?: string } | null>(null);

  function loadSample() {
    setCompanyName("Northstar Labs");
    setTitle("Senior Backend Engineer");
    setDepartment("Platform");
    setLocation("Remote (US / UK / EU)");
    setWorkMode("remote");
    setSalaryCurrency("USD");
    setSalaryMin("125000");
    setSalaryMax("160000");
    setMustHaveSkills("Go, PostgreSQL, Docker");
    setDescriptionText(
      "We are looking for a pragmatic Senior Backend Engineer to own our core API services, PostgreSQL schema evolution, and background worker queues.\n\nRequirements:\n- 4+ years building production APIs in Go or Python\n- Strong PostgreSQL indexing, migrations, and transaction safety\n- Comfort with Docker, GitHub Actions CI/CD, and cloud security",
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setPublished(null);

    try {
      const knockoutAppendix = knockouts.filter((k) => k.trim()).length > 0
        ? `\n\nScreening Questions:\n${knockouts.filter((k) => k.trim()).map((k) => `- ${k.trim()}`).join("\n")}`
        : "";
      const res = await fetch("/api/employer/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          title,
          department: department || undefined,
          location,
          workMode,
          employmentType,
          salaryCurrency,
          salaryMin: salaryMin ? Number(salaryMin) : undefined,
          salaryMax: salaryMax ? Number(salaryMax) : undefined,
          mustHaveSkills: mustHaveSkills || undefined,
          descriptionText: `${descriptionText.trim()}${knockoutAppendix}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "Could not publish job.");
        return;
      }
      setPublished({
        persisted: Boolean(data.persisted),
        message: data.message,
        url: data.job?.url,
      });
      try {
        const existingRaw = localStorage.getItem("cp_employer_jobs");
        const existing = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : [];
        const record = {
          id: data.job?.id ?? `role-${Date.now()}`,
          title: title.trim(),
          companyName: companyName.trim(),
          department: department.trim() || undefined,
          location: location.trim(),
          workMode,
          salaryMin: salaryMin ? Number(salaryMin) : undefined,
          salaryMax: salaryMax ? Number(salaryMax) : undefined,
          salaryCurrency,
          mustHaveSkills: mustHaveSkills.split(",").map((s) => s.trim()).filter(Boolean),
          status: "live",
          url: data.job?.url,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem("cp_employer_jobs", JSON.stringify([record, ...existing]));
      } catch {
        // ignore storage errors
      }
    } catch {
      setError("Network error while submitting job.");
    } finally {
      setSubmitting(false);
    }
  }

  const skillChips = mustHaveSkills
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <form onSubmit={handleSubmit} className="panel space-y-5 p-6 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e1dc] pb-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
            Direct-Apply Role Setup
          </span>
          <button
            type="button"
            onClick={loadSample}
            className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-2.5 py-1 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Load sample role
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Company name *</span>
            <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Acme Labs" className={INPUT_CLS} />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Role title *</span>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Senior Backend Engineer" className={INPUT_CLS} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Location *</span>
            <input required value={location} onChange={(e) => setLocation(e.target.value)} className={INPUT_CLS} />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Work mode</span>
            <select value={workMode} onChange={(e) => setWorkMode(e.target.value as typeof workMode)} className={INPUT_CLS}>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Type</span>
            <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value as typeof employmentType)} className={INPUT_CLS}>
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="internship">Internship</option>
            </select>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Currency</span>
            <select value={salaryCurrency} onChange={(e) => setSalaryCurrency(e.target.value)} className={INPUT_CLS}>
              <option value="USD">USD</option>
              <option value="GBP">GBP</option>
              <option value="EUR">EUR</option>
              <option value="CAD">CAD</option>
              <option value="AUD">AUD</option>
              <option value="INR">INR</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Salary min</span>
            <input type="number" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="90000" className={`${INPUT_CLS} font-mono tabular-nums`} />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Salary max</span>
            <input type="number" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="140000" className={`${INPUT_CLS} font-mono tabular-nums`} />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Department (optional)</span>
            <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Engineering" className={INPUT_CLS} />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Must-have skills</span>
            <input value={mustHaveSkills} onChange={(e) => setMustHaveSkills(e.target.value)} placeholder="Go, PostgreSQL, Docker" className={INPUT_CLS} />
          </label>
        </div>

        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">Full job description *</span>
          <textarea required minLength={60} rows={8} value={descriptionText} onChange={(e) => setDescriptionText(e.target.value)} placeholder="Outline responsibilities, required skills, nice-to-haves, and hiring process..." className={INPUT_CLS} />
        </label>

        {/* Knockout Screening Questions */}
        <div className="space-y-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              Knockout screening questions (cuts AI spam)
            </span>
            <button
              type="button"
              onClick={() => setKnockouts((p) => [...p, ""])}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e]"
            >
              <Plus className="h-3.5 w-3.5" /> Add question
            </button>
          </div>
          {knockouts.map((q, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                value={q}
                onChange={(e) => setKnockouts((p) => p.map((old, i) => (i === idx ? e.target.value : old)))}
                placeholder="e.g. Years of production Go experience?"
                className="w-full rounded border border-[#e2e1dc] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#163a2e]"
              />
              <button
                type="button"
                onClick={() => setKnockouts((p) => p.filter((_, i) => i !== idx))}
                className="p-1.5 text-[#8c8c85] hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-md bg-[#163a2e] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#1e4d3e] disabled:opacity-60"
        >
          {submitting ? "Publishing..." : "Publish Direct-Apply Job"}
          <ArrowRight className="h-4 w-4" />
        </button>

        {error && <p className="text-[13px] font-medium text-rose-700">{error}</p>}
        {published && (
          <div className="rounded-md border border-[#163a2e]/25 bg-[#eef3f0] p-4 text-[13px] text-[#111110]">
            <p className="flex items-center gap-2 font-semibold text-[#163a2e]">
              <CheckCircle2 className="h-4 w-4" />
              {published.persisted ? "Job published with on-platform Direct Apply." : published.message}
            </p>
            {published.url && (
              <Link href={published.url} className="mt-2 inline-block font-medium text-[#163a2e] underline underline-offset-2">
                View live listing →
              </Link>
            )}
          </div>
        )}
      </form>

      {/* Live listing preview */}
      <aside className="lg:col-span-4">
        <div className="panel sticky top-20 space-y-3 p-5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
            Live listing preview
          </p>
          <div className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-4">
            <span className="rounded border border-[#163a2e]/25 bg-[#eef3f0] px-2 py-0.5 font-mono text-[10px] font-medium text-[#163a2e]">
              Direct apply
            </span>
            <h3 className="mt-2 text-[16px] font-semibold text-[#111110]">
              {title || "Your Role Title"}
            </h3>
            <p className="mt-0.5 text-xs text-[#5c5c57]">
              {companyName || "Company Name"} · {location || "Remote"} · <span className="capitalize">{workMode}</span>
            </p>
            {(salaryMin || salaryMax) && (
              <p className="mt-2 font-mono text-xs font-medium text-[#163a2e] tabular-nums">
                {salaryCurrency} {salaryMin ? Number(salaryMin).toLocaleString() : "?"} – {salaryMax ? Number(salaryMax).toLocaleString() : "?"}
              </p>
            )}
            {skillChips.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1 font-mono text-[10px]">
                {skillChips.map((s) => (
                  <span key={s} className="rounded border border-[#e2e1dc] bg-white px-1.5 py-0.5 text-[#111110]">
                    {s}
                  </span>
                ))}
              </div>
            )}
            <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-[#5c5c57]">
              {descriptionText || "Your role description preview appears here as you type..."}
            </p>
            {knockouts.filter((k) => k.trim()).length > 0 && (
              <p className="mt-3 border-t border-[#e2e1dc] pt-2 font-mono text-[10px] text-[#5c5c57]">
                +{knockouts.filter((k) => k.trim()).length} screening question(s)
              </p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
