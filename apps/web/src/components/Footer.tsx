import Link from "next/link";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-[#e2e1dc] bg-[#f2f2ee]/60 print:hidden">
      <div className="mx-auto max-w-7xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold text-[#111110]">
              <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#163a2e]" aria-hidden="true" />
              {brand.name}
            </Link>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-[#5c5c57]">
              Two-sided hiring and career desk. Transparent candidate scoring, direct-apply job
              listings, and evidence-backed HR shortlisting.
            </p>
            <p className="mt-4 font-mono text-xs text-[#5c5c57]">{brand.supportEmail}</p>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              Candidates
            </h3>
            <ul className="mt-3 space-y-2 text-[13px] text-[#111110]">
              <li><Link href="/#checker" className="hover:text-[#163a2e]">ATS Check</Link></li>
              <li><Link href="/jobs" className="hover:text-[#163a2e]">Job Board</Link></li>
              <li><Link href="/resume" className="hover:text-[#163a2e]">Resume Studio</Link></li>
              <li><Link href="/tailor" className="hover:text-[#163a2e]">Honest Tailorer</Link></li>
              <li><Link href="/interview" className="hover:text-[#163a2e]">Interview Prep</Link></li>
              <li><Link href="/skillmap" className="hover:text-[#163a2e]">SkillMap</Link></li>
              <li><Link href="/tracker" className="hover:text-[#163a2e]">App Tracker</Link></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              Employers / HR
            </h3>
            <ul className="mt-3 space-y-2 text-[13px] text-[#111110]">
              <li><Link href="/for-employers" className="hover:text-[#163a2e]">Overview</Link></li>
              <li><Link href="/employer/shortlist" className="hover:text-[#163a2e]">Bulk Shortlister</Link></li>
              <li><Link href="/employer/post-job" className="hover:text-[#163a2e]">Post Direct Job</Link></li>
              <li><Link href="/employer/applicants" className="hover:text-[#163a2e]">Applicant Inbox</Link></li>
              <li><Link href="/employer/billing" className="hover:text-[#163a2e]">Billing</Link></li>
              <li><Link href="/pricing" className="hover:text-[#163a2e]">Regional Pricing</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              Role Guides &amp; Legal
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[13px] text-[#111110]">
              {ROLE_SEO_GUIDES.slice(0, 4).map((role) => (
                <li key={`ats-${role.slug}`}>
                  <Link href={`/ats-checker/${role.slug}`} className="hover:text-[#163a2e]">
                    {role.shortTitle} ATS
                  </Link>
                </li>
              ))}
              {ROLE_SEO_GUIDES.slice(0, 4).map((role) => (
                <li key={`b2b-${role.slug}`}>
                  <Link href={`/resume-screening/${role.slug}`} className="hover:text-[#163a2e]">
                    Hire {role.shortTitle}
                  </Link>
                </li>
              ))}
              <li><Link href="/privacy" className="text-[#5c5c57] hover:text-[#111110]">Privacy</Link></li>
              <li><Link href="/terms" className="text-[#5c5c57] hover:text-[#111110]">Terms</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e1dc] pt-6 font-mono text-[11px] text-[#5c5c57]">
          <span>© {new Date().getFullYear()} {brand.name}</span>
          <span>US · UK · EU · CA · AU · IN · Portable PostgreSQL Architecture</span>
        </div>
      </div>
    </footer>
  );
}
