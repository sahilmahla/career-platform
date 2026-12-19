import { EmployerShell } from "@/components/EmployerShell";
import { PostJobForm } from "@/components/PostJobForm";

export default function PostJobPage() {
  return (
    <EmployerShell
      title="Post a Direct-Apply Job"
      subtitle="Candidates apply directly on your listing page — zero redirects to competing job boards — and arrive pre-ranked."
    >
      <PostJobForm />
    </EmployerShell>
  );
}
