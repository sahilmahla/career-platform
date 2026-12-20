"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { RegionSwitcher } from "@/components/RegionProvider";
import { brand } from "@/config/brand";
import { formatPlanLabel } from "@/modules/billing/entitlements";

const CANDIDATE_LINKS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/resume", label: "Resume" },
  { href: "/tailor", label: "Tailor" },
  { href: "/interview", label: "Interview" },
  { href: "/coach", label: "Coach" },
  { href: "/tracker", label: "Tracker" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, activePlan, entitlements, openAuthModal, openUpgradeModal } = useAuth();
  const inEmployer = pathname.startsWith("/employer") || pathname === "/for-employers";

  const initials = user
    ? (user.displayName || user.email)
        .split(/[\s@.]+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join("")
    : "";

  return (
    <header className="sticky top-0 z-40 border-b border-[#e2e1dc] bg-[#fafaf8]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-5">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-[#111110]">
            <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#163a2e]" aria-hidden="true" />
            <span className="text-[15px] font-semibold tracking-tight">{brand.name}</span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {CANDIDATE_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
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
            <span className="mx-1.5 h-4 w-px bg-[#e2e1dc]" aria-hidden="true" />
            <Link
              href="/for-employers"
              className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                inEmployer
                  ? "bg-[#eef3f0] text-[#163a2e]"
                  : "text-[#163a2e] hover:bg-[#eef3f0]"
              }`}
            >
              Employers / HR
            </Link>
            <Link
              href="/pricing"
              className={`rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                pathname === "/pricing"
                  ? "bg-[#f2f2ee] text-[#111110]"
                  : "text-[#5c5c57] hover:bg-[#f2f2ee]/70 hover:text-[#111110]"
              }`}
            >
              Pricing
            </Link>
          </nav>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
            className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1 font-mono text-[10px] text-[#5c5c57] hover:border-[#cfcec6] hover:text-[#111110]"
            title="Quick jump (Ctrl+K / Cmd+K)"
          >
            ⌘K
          </button>
          <RegionSwitcher compact />

          {user ? (
            <div className="flex items-center gap-1.5">
              {!entitlements.isPaid && !inEmployer && (
                <button
                  type="button"
                  onClick={() => openUpgradeModal("Unlock unlimited checks, all 56 templates, DOCX export, and AI Coach.")}
                  className="rounded-md border border-[#163a2e]/25 bg-[#eef3f0] px-2.5 py-1 text-[11px] font-semibold text-[#163a2e] hover:bg-[#dde8e2]"
                >
                  Upgrade
                </button>
              )}
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#e2e1dc] bg-white py-1 pl-1 pr-2 text-xs font-medium text-[#111110] hover:border-[#cfcec6]"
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
              className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#5c5c57] hover:text-[#111110]"
            >
              Sign in
            </button>
          )}

          <Link
            href={inEmployer ? "/employer/shortlist" : "/#checker"}
            className="rounded-md bg-[#163a2e] px-3.5 py-1.5 text-[13px] font-medium text-white transition hover:bg-[#1e4d3e]"
          >
            {inEmployer ? "Shortlist CVs" : "Check resume"}
          </Link>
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
          <div className="flex flex-col gap-1">
            {CANDIDATE_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-[#111110] hover:bg-[#f2f2ee]"
              >
                {link.label}
              </Link>
            ))}
            <div className="my-2 h-px bg-[#e2e1dc]" />
            <Link
              href="/for-employers"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-semibold text-[#163a2e] hover:bg-[#eef3f0]"
            >
              Employers / HR
            </Link>
            <Link
              href="/employer/shortlist"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#5c5c57] hover:bg-[#f2f2ee]"
            >
              Bulk Resume Shortlister
            </Link>
            <Link
              href="/pricing"
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#5c5c57] hover:bg-[#f2f2ee]"
            >
              Pricing
            </Link>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e1dc] pt-3">
              <RegionSwitcher />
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
