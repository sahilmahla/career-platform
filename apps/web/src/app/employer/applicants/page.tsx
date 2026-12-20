import { ApplicantInbox } from "@/components/ApplicantInbox";
import { EmployerShell } from "@/components/EmployerShell";

export default function EmployerApplicantsPage() {
  return (
    <EmployerShell
      title="Applicant Inbox"
      subtitle="Unified queue combining saved bulk-shortlist batches and live direct-apply candidates."
    >
      <ApplicantInbox />
    </EmployerShell>
  );
}
