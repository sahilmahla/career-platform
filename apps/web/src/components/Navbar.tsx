"use client";

import { Check, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AudienceSwitch, useAudience } from "@/components/AudienceProvider";
import { useAuth } from "@/components/AuthProvider";
import { ThemeToggle } from "@/components/ThemeProvider";
import { brand } from "@/config/brand";
import { formatPlanLabel } from "@/modules/billing/entitlements";

const EMPLOYER_LINKS = [
  { href: "/employer", label: "Dashboard" },
  { href: "/employer/shortlist", label: "Shortlist" },
  { href: "/employer/post-job", label: "Post job" },
  { href: "/employer/jobs", label: "Roles" },
  { href: "/employer/applicants", label: "Applicants" },
  { href: "/pricing", label: "Pricing" },
];

const CANDIDATE_LINKS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/resume", label: "Resume" },
  { href: "/tailor", label: "Tailor" },
  { href: "/interview", label: "Interview" },
  { href: "/coach", label: "Coach" },
  { href: "/tracker", label: "Tracker" },
  { href: "/pricing", label: "Pricing" },
];

const CANDIDATE_PATH_PREFIXES = ["/jobs", "/resume", "/tailor", "/interview", "/coach", "/tracker", "/ats-checker"];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { audience, setAudience } = useAudience();
  const { user, activePlan, entitlements, openAuthModal, openUpgradeModal } = useAuth();

  // Keep navigation relevant when users jump straight to a candidate or employer URL.
  useEffect(() => {
    if (CANDIDATE_PATH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      setAudience("candidates");
    } else if (pathname.startsWith("/employer") || pathname.startsWith("/for-employers") || pathname.startsWith("/resume-screening")) {
      setAudience("employers");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const navLinks = audience === "employers" ? EMPLOYER_LINKS : CANDIDATE_LINKS;

  const initials = user
    ? (user.displayName || user.email)
        .split(/[\s@.]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join("")
    : "";

  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-slate-200/80 dark:border-white/10">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
        <div className="flex items-center gap-7">
          <Link href="/" className="group flex items-center gap-2.5 text-slate-900 dark:text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-sm shadow-emerald-600/30 transition-transform duration-200 group-hover:scale-105">
              <Check className="h-4 w-4 stroke-[2.8]" />
            </span>
            <span className="text-[16px] font-bold tracking-[-0.03em]">{brand.name}</span>
          </Link>

          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
            {navLinks.map((link) => {
              const active =
                link.href === "/employer"
                  ? pathname === "/employer"
                  : pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all ${
                    active
                      ? "bg-slate-900/6 text-slate-950 dark:bg-white/10 dark:text-white"
                      : "text-slate-600 hover:bg-slate-900/4 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/6 dark:hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/70 px-2.5 py-1.5 text-[11px] font-medium text-slate-500 transition hover:border-slate-300 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:border-white/20 dark:hover:text-white"
            title="Quick jump (Ctrl+K / Cmd+K)"
          >
            <Search className="h-3 w-3" />
            <span className="font-mono text-[10px]">⌘K</span>
          </button>

          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-2">
              {!entitlements.isPaid && audience === "candidates" && (
                <button
                  type="button"
                  onClick={() => openUpgradeModal("Unlock unlimited checks, all 56 templates, DOCX export, and Coach.")}
                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
                >
                  Upgrade
                </button>
              )}
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white py-1 pl-1 pr-2.5 text-xs font-medium text-slate-900 transition hover:border-slate-300 dark:border-white/10 dark:bg-[#151c27] dark:text-white"
                title={`${user.email} (${formatPlanLabel(activePlan)})`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-br from-emerald-600 to-teal-700 font-mono text-[10px] font-semibold text-white">
                  {initials || "U"}
                </span>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  {formatPlanLabel(activePlan, true)}
                </span>
              </Link>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 transition hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
            >
              Sign in
            </button>
          )}

          <AudienceSwitch />
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-900 lg:hidden dark:border-white/10 dark:bg-[#151c27] dark:text-white"
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-5 py-4 lg:hidden dark:border-white/10 dark:bg-[#0e131b]">
          <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-white/10">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Experience
            </span>
            <AudienceSwitch compact />
          </div>

          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/5"
              >
                {link.label}
              </Link>
            ))}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-white/10">
              <ThemeToggle />
              {user ? (
                <Link
                  href="/settings"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-sm font-medium text-slate-900 dark:border-white/10 dark:bg-[#151c27] dark:text-white"
                >
                  {formatPlanLabel(activePlan, true)} · Account
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    openAuthModal("login");
                  }}
                  className="btn-brand rounded-lg px-4 py-1.5 text-sm font-semibold"
                >
                  Sign in
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
