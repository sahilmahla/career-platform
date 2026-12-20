import type { Metadata } from "next";
import { EmployerJobsManager } from "@/components/EmployerJobsManager";
import { EmployerShell } from "@/components/EmployerShell";

export const metadata: Metadata = {
  title: "Manage Posted Direct Jobs",
  description: "Pause, reopen, close, and share direct-apply job postings.",
  robots: { index: false, follow: false },
};

export default function EmployerJobsPage() {
  return (
    <EmployerShell
      title="Posted Direct Jobs"
      subtitle="Control job lifecycle status (Live, Paused, Closed), copy direct-apply links, and jump into applicants."
    >
      <EmployerJobsManager />
    </EmployerShell>
  );
}
