import type { Metadata } from "next";
import { EmployerOnboarding } from "@/components/EmployerOnboarding";
import { EmployerShell } from "@/components/EmployerShell";

export const metadata: Metadata = {
  title: "Employer Workspace Setup & Verification",
  description: "Configure company profile, DNS TXT verification, default screening rubrics, and retention policies.",
  robots: { index: false, follow: false },
};

export default function EmployerOnboardingPage() {
  return (
    <EmployerShell
      title="Workspace Setup"
      subtitle="Configure your employer identity, domain verification, default screening rubrics, and data retention policy."
    >
      <EmployerOnboarding />
    </EmployerShell>
  );
}
