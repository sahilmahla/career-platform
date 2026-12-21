import { Check } from "lucide-react";
import Link from "next/link";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white print:hidden dark:border-white/10 dark:bg-[#0a0e14]">
      <div className="mx-auto max-w-7xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link href="/" className="flex items-center gap-2.5 text-[15px] font-bold text-slate-900 dark:text-white">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-emerald-500 to-teal-700 text-white">
                <Check className="h-3.5 w-3.5 stroke-[2.8]" />
              </span>
              {brand.name}
            </Link>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
              Evidence-first hiring and career platform. Direct employer job feeds, transparent
              candidate scoring, and fast blind shortlisting.
            </p>
            <p className="mt-4 font-mono text-xs text-slate-500">{brand.supportEmail}</p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Careers
            </h3>
            <ul className="mt-3 space-y-2 text-[13px] text-slate-700 dark:text-slate-300">
              <li><Link href="/#checker" className="hover:text-emerald-600 dark:hover:text-emerald-400">ATS Check</Link></li>
              <li><Link href="/jobs" className="hover:text-emerald-600 dark:hover:text-emerald-400">Job Board</Link></li>
              <li><Link href="/resume" className="hover:text-emerald-600 dark:hover:text-emerald-400">Resume Studio</Link></li>
              <li><Link href="/resume-examples" className="hover:text-emerald-600 dark:hover:text-emerald-400">56 Templates</Link></li>
              <li><Link href="/salary-calculator" className="hover:text-emerald-600 dark:hover:text-emerald-400">Salary Calc</Link></li>
              <li><Link href="/linkedin-audit" className="hover:text-emerald-600 dark:hover:text-emerald-400">LinkedIn Audit</Link></li>
              <li><Link href="/cover-letter" className="hover:text-emerald-600 dark:hover:text-emerald-400">Cover Letter</Link></li>
              <li><Link href="/tailor" className="hover:text-emerald-600 dark:hover:text-emerald-400">Honest Tailorer</Link></li>
              <li><Link href="/interview" className="hover:text-emerald-600 dark:hover:text-emerald-400">Interview Prep</Link></li>
              <li><Link href="/coach" className="hover:text-emerald-600 dark:hover:text-emerald-400">Coach</Link></li>
              <li><Link href="/tracker" className="hover:text-emerald-600 dark:hover:text-emerald-400">App Tracker</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Hiring Teams
            </h3>
            <ul className="mt-3 space-y-2 text-[13px] text-slate-700 dark:text-slate-300">
              <li><Link href="/for-employers" className="hover:text-emerald-600 dark:hover:text-emerald-400">Overview</Link></li>
              <li><Link href="/employer/shortlist" className="hover:text-emerald-600 dark:hover:text-emerald-400">Bulk Shortlister</Link></li>
              <li><Link href="/employer/post-job" className="hover:text-emerald-600 dark:hover:text-emerald-400">Post Direct Job</Link></li>
              <li><Link href="/employer/applicants" className="hover:text-emerald-600 dark:hover:text-emerald-400">Applicant Inbox</Link></li>
              <li><Link href="/employer/billing" className="hover:text-emerald-600 dark:hover:text-emerald-400">Billing</Link></li>
              <li><Link href="/pricing" className="hover:text-emerald-600 dark:hover:text-emerald-400">Regional Pricing</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Role Guides &amp; Legal
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] text-slate-700 dark:text-slate-300">
              {ROLE_SEO_GUIDES.slice(0, 4).map((role) => (
                <li key={`ats-${role.slug}`}>
                  <Link href={`/ats-checker/${role.slug}`} className="hover:text-emerald-600 dark:hover:text-emerald-400">
                    {role.shortTitle} ATS
                  </Link>
                </li>
              ))}
              {ROLE_SEO_GUIDES.slice(0, 4).map((role) => (
                <li key={`emp-${role.slug}`}>
                  <Link href={`/resume-screening/${role.slug}`} className="hover:text-emerald-600 dark:hover:text-emerald-400">
                    Hire {role.shortTitle}
                  </Link>
                </li>
              ))}
              <li><Link href="/privacy" className="text-slate-500 hover:text-slate-900 dark:hover:text-white">Privacy</Link></li>
              <li><Link href="/terms" className="text-slate-500 hover:text-slate-900 dark:hover:text-white">Terms</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 font-mono text-[11px] text-slate-500 dark:border-white/10">
          <span>© {new Date().getFullYear()} {brand.name}</span>
          <span>India · US · UK · EU · Canada · Australia</span>
        </div>
      </div>
    </footer>
  );
}
