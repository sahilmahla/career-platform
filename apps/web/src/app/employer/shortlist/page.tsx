import { EmployerShell } from "@/components/EmployerShell";
import { EmployerShortlister } from "@/components/EmployerShortlister";

export default function EmployerShortlistPage() {
  return (
    <EmployerShell
      title="Bulk Resume Shortlists"
      subtitle="Upload up to 200 PDF/DOCX resumes in a queued batch, apply must-have gates, flag AI spam, share blind client shortlist links, and export PDF dossiers."
    >
      <EmployerShortlister />
    </EmployerShell>
  );
}
