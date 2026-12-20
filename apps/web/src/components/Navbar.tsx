"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { AudienceSwitch, useAudience } from "@/components/AudienceProvider";
import { useAuth } from "@/components/AuthProvider";
import { ThemeToggle } from "@/components/ThemeProvider";
import { brand } from "@/config/brand";
import { formatPlanLabel } from "@/modules/billing/entitlements";

const B2B_LINKS = [
  { href: "/employer", label: "Dashboard" },
  { href: "/employer/shortlist", label: "Shortlist" },
  { href: "/employer/post-job", label: "Post job" },
  { href: "/employer/jobs", label: "Roles" },
  { href: "/employer/applicants", label: "Applicants" },
  { href: "/pricing", label: "Pricing" },
];

const B2C_LINKS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/resume", label: "Resume" },
  { href: "/tailor", label: "Tailor" },
  { href: "/interview", label: "Interview" },
  { href: "/coach", label: "Coach" },
  { href: "/tracker", label: "Tracker" },
  { href: "/pricing", label: "Pricing" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { audience } = useAudience();
  const { user, activePlan, entitlements, openAuthModal, openUpgradeModal } = useAuth();

  const navLinks = audience === "b2b" ? B2B_LINKS : B2C_LINKS;

  const initials = user
    ? (user.displayName || user.email)
        .split(/[\s@.]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join("")
    : "";

  return (
    <header className="sticky top-0 z-40 border-b border-[#e2e1dc] bg-[#fafaf8]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-5">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-[#111110]">
            <span className="inline-block h-2.5 w-2.5 rounded-[3px] bg-[#163a2e]" aria-hidden="true" />
            <span className="text-[15px] font-semibold tracking-tight">{brand.name}</span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {navLinks.map((link) => {
              const active =
                link.href === "/employer"
                  ? pathname === "/employer"
                  : pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                    active
                      ? "bg-[#f2f2ee] text-[#111110]"
                      : "text-[#5c5c57] hover:bg-[#f2f2ee]/70 hover:text-[#111110]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
            className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1 font-mono text-[10px] text-[#5c5c57] transition hover:border-[#cfcec6] hover:text-[#111110]"
            title="Quick jump (Ctrl+K / Cmd+K)"
          >
            ⌘K
          </button>
          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-1.5">
              {!entitlements.isPaid && audience === "b2c" && (
                <button
                  type="button"
                  onClick={() => openUpgradeModal("Unlock unlimited checks, all 56 templates, DOCX export, and AI Coach.")}
                  className="rounded-md border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-1 text-[11px] font-semibold text-[#163a2e] transition hover:bg-[#dde8e2]"
                >
                  Upgrade
                </button>
              )}
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white py-1 pl-1 pr-2 text-xs font-medium text-[#111110] transition hover:border-[#cfcec6]"
                title={`${user.email} (${formatPlanLabel(activePlan)})`}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded bg-[#163a2e] font-mono text-[10px] font-semibold text-white">
                  {initials || "U"}
                </span>
                <span className="font-mono text-[10px] text-[#5c5c57]">
                  {formatPlanLabel(activePlan, true)}
                </span>
              </Link>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#5c5c57] transition hover:text-[#111110]"
            >
              Sign in
            </button>
          )}

          {/* Mode toggle replacing the old Check resume button — defaults to B2B */}
          <AudienceSwitch />
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#e2e1dc] bg-white text-[#111110] lg:hidden"
          aria-label="Toggle navigation"
          aria-expanded={open}
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#e2e1dc] bg-white px-5 py-4 lg:hidden">
          <div className="mb-3 flex items-center justify-between border-b border-[#e2e1dc] pb-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
              Site mode
            </span>
            <AudienceSwitch compact />
          </div>

          <div className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                {link.label}
              </Link>
            ))}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e1dc] pt-3">
              <ThemeToggle />
              {user ? (
                <Link
                  href="/settings"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-3.5 py-1.5 text-sm font-medium text-[#111110]"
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
                  className="rounded-md bg-[#163a2e] px-4 py-1.5 text-sm font-medium text-white"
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
