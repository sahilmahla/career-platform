import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  FileSearch,
  Inbox,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "For Employers & HR — Automated Resume Shortlisting & Direct Jobs",
  description:
    "Stop reading 200 PDFs manually. Upload candidate resume batches for transparent skill-ranked shortlists and publish direct-apply job postings with zero external redirects.",
  alternates: { canonical: "/for-employers" },
};

const PLANS = [
  {
    name: "Free Pilot",
    price: "$0",
    inr: "₹0",
    cadence: "try first",
    features: [
      "1 bulk shortlist batch (up to 10 resumes)",
      "Evidence quotes & must-have skill gates",
      "CSV shortlist export",
    ],
    cta: "Try bulk shortlister",
    href: "/employer/shortlist",
    highlight: false,
  },
  {
    name: "Direct Job Post",
    price: "$99",
    inr: "₹2,999",
    cadence: "per 30-day job",
    features: [
      "Native on-platform Direct Apply page",
      "Zero redirect to third-party boards",
      "Auto-ranked applicant inbox",
      "Must-have skill screening built in",
    ],
    cta: "Post a job",
    href: "/employer/post-job",
    highlight: false,
  },
  {
    name: "HR Growth",
    price: "$249",
    inr: "₹7,999",
    cadence: "/ month",
    features: [
      "Unlimited PDF/DOCX shortlist batches",
      "5 active direct-apply job postings",
      "Pipeline stages & recruiter notes",
      "Full CSV exports & priority visibility",
    ],
    cta: "Start screening now",
    href: "/employer/shortlist",
    highlight: true,
  },
];

export default function ForEmployersPage() {
  return (
    <main>
      <section className="border-b border-slate-200/80 bg-slate-950 text-white">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-teal-500/15 px-3.5 py-1 text-xs font-semibold text-teal-300 ring-1 ring-teal-500/30">
              <Building2 className="h-3.5 w-3.5" />
              Built for HR teams, recruiters &amp; hiring founders
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-6xl">
              Shortlist 30+ resumes in seconds.{" "}
              <span className="text-teal-400">Hire with evidence.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Publish direct-apply jobs where candidates stay on your listing page — or drop a
              folder of applicant PDFs/DOCX files and get a ranked, explainable shortlist with
              exact resume quotes immediately.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/employer/shortlist"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
              >
                Open Bulk Resume Shortlister
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/employer/post-job"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Post a direct-apply job
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: UploadCloud,
              title: "Batch PDF & DOCX screening",
              desc: "Drop up to 30 applicant resumes at once. Magic-byte checked, parsed cleanly, and ranked against your exact must-have skills.",
            },
            {
              icon: FileSearch,
              title: "Transparent evidence quotes",
              desc: "No black-box scores. See the exact resume lines matching your requirements plus every missing must-have skill.",
            },
            {
              icon: Inbox,
              title: "Direct-apply applicant inbox",
              desc: "Candidates apply directly on your job page — never bouncing to rival job boards — and land pre-ranked inside your pipeline.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card-elevated rounded-3xl p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Employer pricing</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Simple hiring plans built for ROI
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Save hours of manual CV triage per open role. Regional PPP pricing available for India.
          </p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col rounded-3xl p-7 ${
                plan.highlight
                  ? "border-2 border-teal-700 bg-slate-900 text-white shadow-xl"
                  : "card-elevated text-slate-900"
              }`}
            >
              <h3 className="text-base font-bold">{plan.name}</h3>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-mono text-4xl font-bold">{plan.price}</span>
                <span className={`text-xs ${plan.highlight ? "text-slate-300" : "text-slate-500"}`}>
                  {plan.cadence}
                </span>
              </div>
              <p className={`mt-1 text-xs ${plan.highlight ? "text-teal-300" : "text-slate-500"}`}>
                India PPP: {plan.inr}
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className={`mt-0.5 h-4 w-4 shrink-0 ${plan.highlight ? "text-teal-400" : "text-teal-700"}`} />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={`mt-8 rounded-xl px-4 py-2.5 text-center text-sm font-semibold ${
                  plan.highlight
                    ? "bg-teal-500 text-slate-950 hover:bg-teal-400"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-10 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
          <ShieldCheck className="h-5 w-5 shrink-0 text-teal-700" />
          <span>
            <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-teal-700" />
            Built with transparent rule-based evidence — always verify candidates fairly and keep
            human reviewers in control of hiring decisions.
          </span>
        </div>
      </section>
    </main>
  );
}
