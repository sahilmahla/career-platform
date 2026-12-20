"use client";

import { Check, Copy, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const RUBRIC_PRESETS = [
  { id: "backend", label: "Backend Engineer", mustHaves: "Go, PostgreSQL, REST API, Docker" },
  { id: "frontend", label: "Frontend Engineer", mustHaves: "React, TypeScript, Next.js, Accessibility" },
  { id: "data", label: "Data Analyst / Engineer", mustHaves: "SQL, Python, Modeling, ETL" },
  { id: "product", label: "Product Manager", mustHaves: "Discovery, SQL, A/B Testing, Roadmapping" },
  { id: "sales", label: "Account Executive", mustHaves: "SaaS Sales, Pipeline, Discovery, Forecasting" },
  { id: "ops", label: "Operations / HR", mustHaves: "Process Improvement, Compliance, Stakeholders" },
];

const RBAC_ROLES = [
  { role: "owner", perms: "Full access, billing, company profile, team roles, jobs, candidates, audit logs" },
  { role: "recruiter", perms: "Post/pause jobs, upload shortlist batches, message & move candidates" },
  { role: "hiring_manager", perms: "Review assigned candidates, submit 1–5 scorecards, transition stages" },
  { role: "viewer", perms: "Read-only access to jobs and candidate evidence packets" },
];

const STORAGE_KEY = "cp_employer_workspace";

export function EmployerOnboarding() {
  const [companyName, setCompanyName] = useState("");
  const [domain, setDomain] = useState("");
  const [region, setRegion] = useState("US");
  const [defaultRubric, setDefaultRubric] = useState("backend");
  const [blindDefault, setBlindDefault] = useState(true);
  const [retentionDays, setRetentionDays] = useState("90");
  const [saved, setSaved] = useState(false);
  const [copiedTxt, setCopiedTxt] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw) as Record<string, unknown>;
      if (typeof d.companyName === "string") setCompanyName(d.companyName);
      if (typeof d.domain === "string") setDomain(d.domain);
      if (typeof d.region === "string") setRegion(d.region);
      if (typeof d.defaultRubric === "string") setDefaultRubric(d.defaultRubric);
      if (typeof d.blindDefault === "boolean") setBlindDefault(d.blindDefault);
      if (typeof d.retentionDays === "string") setRetentionDays(d.retentionDays);
    } catch {
      // ignore
    }
  }, []);

  const slug = companyName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "your-company";

  const dnsToken = `prooffit-verify=${slug}-workspace`;

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ companyName: companyName.trim(), slug, domain: domain.trim(), region, defaultRubric, blindDefault, retentionDays })
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      // ignore
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <form onSubmit={save} className="panel space-y-4 p-6 lg:col-span-7">
        <div>
          <h2 className="font-serif text-2xl text-[#111110]">Company workspace profile</h2>
          <p className="text-xs text-[#5c5c57]">
            Saved locally right now and synced automatically once your PostgreSQL backend is connected.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Company name</span>
            <input
              required
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Acme Systems Ltd."
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none focus:border-[#163a2e]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Work email domain</span>
            <input
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="acme.com"
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none focus:border-[#163a2e]"
            />
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">Billing region</span>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none focus:border-[#163a2e]"
            >
              <option value="US">United States (USD)</option>
              <option value="UK">United Kingdom (GBP)</option>
              <option value="EU">European Union (EUR)</option>
              <option value="CA">Canada (CAD)</option>
              <option value="AU">Australia (AUD)</option>
              <option value="IN">India (INR)</option>
              <option value="ROW">Rest of World (USD)</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">CV retention policy</span>
            <select
              value={retentionDays}
              onChange={(e) => setRetentionDays(e.target.value)}
              className="w-full rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2 text-[13px] text-[#111110] outline-none focus:border-[#163a2e]"
            >
              <option value="30">30 days (strict)</option>
              <option value="90">90 days (recommended)</option>
              <option value="180">180 days</option>
              <option value="365">365 days</option>
            </select>
          </label>
        </div>

        <div>
          <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[#5c5c57]">
            Default screening rubric preset
          </span>
          <div className="grid gap-2 sm:grid-cols-2">
            {RUBRIC_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setDefaultRubric(preset.id)}
                className={`rounded-md border p-2.5 text-left transition ${
                  defaultRubric === preset.id
                    ? "border-[#163a2e] bg-[#eef3f0]/75"
                    : "border-[#e2e1dc] bg-[#fafaf8] hover:border-[#163a2e]/50"
                }`}
              >
                <div className="text-xs font-semibold text-[#111110]">{preset.label}</div>
                <div className="mt-0.5 truncate font-mono text-[10px] text-[#5c5c57]">{preset.mustHaves}</div>
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-md border border-[#e2e1dc] bg-[#fafaf8] p-3 text-xs text-[#111110]">
          <input
            type="checkbox"
            checked={blindDefault}
            onChange={(e) => setBlindDefault(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 accent-[#163a2e]"
          />
          <span>
            <strong>Enable Blind Screening by default</strong> — redacts candidate names, emails, phones, and URLs during initial scorecard review.
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button type="submit" className="rounded-md bg-[#163a2e] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#1e4d3e]">
            Save workspace settings
          </button>
          <Link href={`/companies/${slug}`} className="text-xs font-medium text-[#163a2e] hover:underline">
            Preview /companies/{slug} →
          </Link>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#163a2e]">
              <Check className="h-3.5 w-3.5" /> Saved
            </span>
          )}
        </div>
      </form>

      <div className="space-y-4 lg:col-span-5">
        <section className="panel space-y-3 p-5">
          <div className="flex items-center gap-2 text-[#163a2e]">
            <ShieldCheck className="h-4 w-4" />
            <h3 className="font-serif text-xl text-[#111110]">Domain verification (DNS TXT)</h3>
          </div>
          <p className="text-xs leading-relaxed text-[#5c5c57]">
            Add this TXT record to <strong className="text-[#111110]">{domain || "yourdomain.com"}</strong> once live to earn a Verified Employer badge on direct-apply listings.
          </p>
          <div className="flex items-center justify-between gap-2 rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3 py-2">
            <code className="truncate font-mono text-[11px] text-[#111110]">{dnsToken}</code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(dnsToken);
                setCopiedTxt(true);
                setTimeout(() => setCopiedTxt(false), 1800);
              }}
              className="shrink-0 rounded border border-[#e2e1dc] bg-white p-1 text-[#5c5c57] hover:text-[#111110]"
              aria-label="Copy TXT record"
            >
              {copiedTxt ? <Check className="h-3.5 w-3.5 text-[#163a2e]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </section>

        <section className="panel space-y-2.5 p-5">
          <h3 className="font-serif text-xl text-[#111110]">Team RBAC roles</h3>
          <p className="text-xs text-[#5c5c57]">
            Enforced server-side on every Go API tenant query (<code className="font-mono text-[11px]">/v1/companies/{"{id}"}/*</code>).
          </p>
          <ul className="divide-y divide-[#e2e1dc]">
            {RBAC_ROLES.map((r) => (
              <li key={r.role} className="py-2 text-xs">
                <span className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#163a2e]">
                  {r.role}
                </span>
                <p className="mt-1 text-[#5c5c57]">{r.perms}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
