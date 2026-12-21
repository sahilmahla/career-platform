"use client";

import { ArrowRight, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ROLE_SEO_GUIDES } from "@/data/roles";

interface PaletteItem {
  label: string;
  group: string;
  href: string;
}

const STATIC_ITEMS: PaletteItem[] = [
  { label: "Home & ATS Resume Audit", group: "Candidates", href: "/" },
  { label: "Job Board (Direct + Partner)", group: "Candidates", href: "/jobs" },
  { label: "Resume Studio (56 Templates)", group: "Candidates", href: "/resume" },
  { label: "56 Resume Examples Gallery", group: "Candidates", href: "/resume-examples" },
  { label: "India CTC & Global Salary Calculator", group: "Candidates", href: "/salary-calculator" },
  { label: "LinkedIn Profile Auditor", group: "Candidates", href: "/linkedin-audit" },
  { label: "Cover Letter Builder & Job Clipper", group: "Candidates", href: "/cover-letter" },
  { label: "Evidence-Locked Tailorer", group: "Candidates", href: "/tailor" },
  { label: "Interview Prep & Story Bank", group: "Candidates", href: "/interview" },
  { label: "Coach (Prompt-to-Board Planner)", group: "Candidates", href: "/coach" },
  { label: "Application Tracker & CRM", group: "Candidates", href: "/tracker" },
  { label: "Account & Data Settings", group: "Candidates", href: "/settings" },
  { label: "For Employers Overview", group: "Employers / HR", href: "/for-employers" },
  { label: "Employer Hiring Dashboard", group: "Employers / HR", href: "/employer" },
  { label: "Manage Posted Direct Jobs", group: "Employers / HR", href: "/employer/jobs" },
  { label: "Bulk Resume Shortlister", group: "Employers / HR", href: "/employer/shortlist" },
  { label: "Post Direct-Apply Job", group: "Employers / HR", href: "/employer/post-job" },
  { label: "Applicant Inbox", group: "Employers / HR", href: "/employer/applicants" },
  { label: "Workspace Setup & Verification", group: "Employers / HR", href: "/employer/onboarding" },
  { label: "Billing & Regional Plans", group: "Employers / HR", href: "/employer/billing" },
  { label: "Regional Pricing (US/UK/EU/CA/AU/IN)", group: "General", href: "/pricing" },
  { label: "Admin Operations Console", group: "General", href: "/admin" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const allItems = useMemo<PaletteItem[]>(() => {
    const guideItems = ROLE_SEO_GUIDES.map((r) => ({
      label: `${r.title} ATS Checker`,
      group: "Role Guides",
      href: `/ats-checker/${r.slug}`,
    }));
    const hrGuideItems = ROLE_SEO_GUIDES.map((r) => ({
      label: `Screen ${r.title} Resumes`,
      group: "HR Rubrics",
      href: `/resume-screening/${r.slug}`,
    }));
    return [...STATIC_ITEMS, ...guideItems, ...hrGuideItems];
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return allItems.slice(0, 14);
    return allItems.filter((it) => `${it.label} ${it.group}`.toLowerCase().includes(q)).slice(0, 14);
  }, [allItems, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/25 px-4 pt-24 print:hidden"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-[10px] border border-[#e2e1dc] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[#e2e1dc] px-4 py-3">
          <Search className="h-4 w-4 text-[#8c8c85]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && filtered[0]) {
                router.push(filtered[0].href);
                setOpen(false);
              }
            }}
            placeholder="Jump to tool, HR console, or role guide..."
            className="w-full text-[13px] text-[#111110] outline-none placeholder:text-[#8c8c85]"
          />
          <kbd className="rounded border border-[#e2e1dc] bg-[#fafaf8] px-1.5 py-0.5 font-mono text-[10px] text-[#5c5c57]">
            Esc
          </kbd>
        </div>

        <ul className="max-h-80 divide-y divide-[#e2e1dc] overflow-y-auto">
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center text-xs text-[#5c5c57]">No matching routes.</li>
          ) : (
            filtered.map((item) => (
              <li key={item.href}>
                <button
                  type="button"
                  onClick={() => {
                    router.push(item.href);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#eef3f0]/60"
                >
                  <div>
                    <p className="text-[13px] font-medium text-[#111110]">{item.label}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#8c8c85]">
                      {item.group}
                    </p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-[#5c5c57]" />
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
