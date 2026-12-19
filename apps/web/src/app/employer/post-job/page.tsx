import type { Metadata } from "next";
import { PostJobForm } from "@/components/PostJobForm";

export const metadata: Metadata = {
  title: "Post a Direct-Apply Job — Auto-Ranked Applicant Inbox",
  description:
    "Post a job directly on-platform so candidates apply without bouncing to third-party boards, with every resume automatically ranked against your must-have skills.",
  alternates: { canonical: "/employer/post-job" },
};

export default function PostJobPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Employer hiring
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          Post a Direct-Apply Job
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Candidates apply directly on your listing page with PDF/DOCX resumes — no redirects to
          other job boards — and land automatically ranked inside your HR shortlist.
        </p>
      </div>
      <PostJobForm />
    </main>
  );
}
