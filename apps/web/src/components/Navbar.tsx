"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { RegionSwitcher } from "@/components/RegionProvider";
import { brand } from "@/config/brand";

const CANDIDATE_LINKS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/resume", label: "Resume" },
  { href: "/tailor", label: "Tailor" },
  { href: "/interview", label: "Interview" },
  { href: "/skillmap", label: "SkillMap" },
  { href: "/tracker", label: "Tracker" },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const inEmployer = pathname.startsWith("/employer") || pathname.startsWith("/for-employers");

  return (
    <header className="sticky top-0 z-40 border-b border-[#e2e1dc] bg-[#fafaf8]/95 backdrop-blur-sm print:hidden">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-5">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-[#111110]">
            <span className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[#163a2e]" aria-hidden="true" />
            <span>{brand.name}</span>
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

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true }))}
            className="rounded-md border border-[#e2e1dc] bg-white px-2 py-1 font-mono text-[10px] text-[#5c5c57] hover:border-[#cfcec6] hover:text-[#111110]"
            title="Quick jump (Ctrl+K / Cmd+K)"
          >
            ⌘K
          </button>
          <RegionSwitcher compact />
          <Link
            href="/settings"
            className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-[#5c5c57] hover:text-[#111110]"
          >
            Sign in
          </Link>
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
            <div className="mt-3 flex items-center justify-between border-t border-[#e2e1dc] pt-3">
              <RegionSwitcher />
              <Link
                href="/settings"
                onClick={() => setOpen(false)}
                className="rounded-md bg-[#163a2e] px-4 py-1.5 text-sm font-medium text-white"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
