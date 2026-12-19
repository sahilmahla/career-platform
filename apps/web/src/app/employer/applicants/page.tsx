import Link from "next/link";
import { EmployerShell } from "@/components/EmployerShell";

export default function EmployerApplicantsPage() {
  return (
    <EmployerShell
      title="Applicant Inbox"
      subtitle="Unified queue combining direct-apply candidates and bulk-uploaded HR shortlist batches."
    >
      <div className="panel p-8 text-sm text-[#5c5c57]">
        <p className="font-medium text-[#111110]">No persisted PostgreSQL applicants yet.</p>
        <p className="mt-2 max-w-xl leading-relaxed">
          Once <code className="font-mono text-xs">DATABASE_URL</code> is connected and migrations
          run, every direct application submitted on <code className="font-mono text-xs">/jobs/[slug]</code>{" "}
          automatically lands here ranked by fit score and must-have coverage.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href="/employer/shortlist"
            className="rounded-md bg-[#163a2e] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e]"
          >
            Run bulk shortlist now
          </Link>
          <Link
            href="/employer/post-job"
            className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Post a direct job
          </Link>
        </div>
      </div>
    </EmployerShell>
  );
}
