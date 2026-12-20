import type { Metadata } from "next";
import { EmployerDashboard } from "@/components/EmployerDashboard";
import { EmployerShell } from "@/components/EmployerShell";

export const metadata: Metadata = {
  title: "Employer Dashboard — Hiring & Shortlist Overview",
  description: "Overview of active direct-apply roles, saved candidates, score distributions, and workspace setup.",
  robots: { index: false, follow: false },
};

export default function EmployerDashboardPage() {
  return (
    <EmployerShell
      title="Hiring Dashboard"
      subtitle="KPIs, score distribution, and setup status across your direct roles and shortlist batches."
    >
      <EmployerDashboard />
    </EmployerShell>
  );
}
