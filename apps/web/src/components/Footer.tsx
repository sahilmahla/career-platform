import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200/80 bg-white print:hidden">
      <div className="mx-auto max-w-7xl px-5 py-12">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-teal-400">
                <CheckCircle2 className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <span className="text-base font-bold tracking-tight text-slate-900">{brand.name}</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-600">
              {brand.tagline} Built for transparent scoring, honest rewrites, and zero vendor
              lock-in.
            </p>
            <p className="mt-4 text-xs text-slate-500">Contact: {brand.supportEmail}</p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/#checker" className="hover:text-teal-700">ATS Checker</Link></li>
              <li><Link href="/jobs" className="hover:text-teal-700">Job Board</Link></li>
              <li><Link href="/resume" className="hover:text-teal-700">Resume Studio</Link></li>
              <li><Link href="/tailor" className="hover:text-teal-700">Honest Tailorer</Link></li>
              <li><Link href="/interview" className="hover:text-teal-700">Interview Prep</Link></li>
              <li><Link href="/roadmap" className="hover:text-teal-700">Learning Paths</Link></li>
              <li><Link href="/tracker" className="hover:text-teal-700">App Tracker</Link></li>
              <li><Link href="/for-employers" className="font-semibold text-teal-700 hover:underline">For Employers (HR)</Link></li>
              <li><Link href="/employer/shortlist" className="hover:text-teal-700">Bulk Shortlister</Link></li>
              <li><Link href="/employer/post-job" className="hover:text-teal-700">Post a Job</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              ATS Checkers by Role
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-slate-600">
              {ROLE_SEO_GUIDES.map((role) => (
                <li key={role.slug}>
                  <Link href={`/ats-checker/${role.slug}`} className="hover:text-teal-700">
                    {role.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
              Trust &amp; Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/privacy" className="hover:text-teal-700">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-teal-700">Terms of Service</Link></li>
              <li><Link href="/settings" className="hover:text-teal-700">Export / Delete Data</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {brand.name}. All rights reserved.</span>
          <span>Single-column PDF &amp; DOCX ready · Version {brand.version}</span>
        </div>
      </div>
    </footer>
  );
}
