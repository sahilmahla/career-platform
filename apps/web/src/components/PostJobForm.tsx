"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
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
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<{ persisted: boolean; message?: string; url?: string } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setPublished(null);

    try {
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
          descriptionText,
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
    } catch {
      setError("Network error while submitting job.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="panel max-w-3xl space-y-5 p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Company name *
          </span>
          <input
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Acme Labs"
            className={INPUT_CLS}
          />
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Role title *
          </span>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Senior Backend Engineer"
            className={INPUT_CLS}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Location *
          </span>
          <input required value={location} onChange={(e) => setLocation(e.target.value)} className={INPUT_CLS} />
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Work mode
          </span>
          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value as "remote" | "hybrid" | "onsite")}
            className={INPUT_CLS}
          >
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">On-site</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Type
          </span>
          <select
            value={employmentType}
            onChange={(e) =>
              setEmploymentType(e.target.value as "full_time" | "part_time" | "contract" | "internship")
            }
            className={INPUT_CLS}
          >
            <option value="full_time">Full-time</option>
            <option value="part_time">Part-time</option>
            <option value="contract">Contract</option>
            <option value="internship">Internship</option>
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Currency
          </span>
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
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Salary min
          </span>
          <input
            type="number"
            value={salaryMin}
            onChange={(e) => setSalaryMin(e.target.value)}
            placeholder="90000"
            className={`${INPUT_CLS} font-mono tabular-nums`}
          />
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Salary max
          </span>
          <input
            type="number"
            value={salaryMax}
            onChange={(e) => setSalaryMax(e.target.value)}
            placeholder="140000"
            className={`${INPUT_CLS} font-mono tabular-nums`}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Department (optional)
          </span>
          <input
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Engineering"
            className={INPUT_CLS}
          />
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
            Must-have skills (comma-separated)
          </span>
          <input
            value={mustHaveSkills}
            onChange={(e) => setMustHaveSkills(e.target.value)}
            placeholder="Go, PostgreSQL, Docker"
            className={INPUT_CLS}
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block font-mono text-[11px] font-medium uppercase tracking-wider text-[#5c5c57]">
          Full job description *
        </span>
        <textarea
          required
          minLength={60}
          rows={9}
          value={descriptionText}
          onChange={(e) => setDescriptionText(e.target.value)}
          placeholder="Outline responsibilities, required skills, nice-to-haves, and hiring process..."
          className={INPUT_CLS}
        />
      </label>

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
  );
}
