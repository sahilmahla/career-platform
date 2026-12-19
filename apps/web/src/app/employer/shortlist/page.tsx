import { EmployerShell } from "@/components/EmployerShell";
import { EmployerShortlister } from "@/components/EmployerShortlister";

export default function EmployerShortlistPage() {
  return (
    <EmployerShell
      title="Bulk Resume Shortlists"
      subtitle="Upload up to 30 PDF/DOCX resumes at once, apply must-have gates, toggle blind screening, and review evidence."
    >
      <EmployerShortlister />
    </EmployerShell>
  );
}
