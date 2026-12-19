import Link from "next/link";
import { brand } from "@/config/brand";

const LINKS = [
  { href: "/jobs", label: "Jobs" },
  { href: "/resume", label: "Resume" },
  { href: "/tailor", label: "Tailor" },
  { href: "/tracker", label: "Tracker" },
  { href: "/settings", label: "Account" },
];

export function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <Link href="/" className="text-base font-bold tracking-tight text-slate-900">
          {brand.name}
        </Link>
        <nav className="flex flex-wrap items-center gap-1 sm:gap-2">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/#checker"
            className="ml-1 rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            ATS Check
          </Link>
        </nav>
      </div>
    </header>
  );
}
