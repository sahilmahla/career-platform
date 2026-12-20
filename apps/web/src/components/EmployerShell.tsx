"use client";

import { Briefcase, CreditCard, FileSpreadsheet, Inbox, LayoutDashboard, PlusSquare, Settings2 } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/employer", label: "Dashboard", icon: LayoutDashboard },
  { href: "/employer/jobs", label: "Posted Jobs", icon: Briefcase },
  { href: "/employer/shortlist", label: "Bulk Shortlists", icon: FileSpreadsheet },
  { href: "/employer/post-job", label: "Post Direct Job", icon: PlusSquare },
  { href: "/employer/applicants", label: "Applicant Inbox", icon: Inbox },
  { href: "/employer/onboarding", label: "Workspace Setup", icon: Settings2 },
  { href: "/employer/billing", label: "Billing & Plan", icon: CreditCard },
];

export function EmployerShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 lg:flex-row">
      <aside className="shrink-0 lg:w-52">
        <p className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5c5c57]">
          Employer Desk
        </p>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Employer navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex shrink-0 items-center gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium transition ${
                  active
                    ? "bg-[#eef3f0] text-[#163a2e]"
                    : "text-[#5c5c57] hover:bg-[#f2f2ee] hover:text-[#111110]"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mb-6 border-b border-[#e2e1dc] pb-4">
          <h1 className="font-serif text-3xl tracking-tight text-[#111110] sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-[#5c5c57]">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
