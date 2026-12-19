import { brand } from "@/config/brand";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-5 py-10 text-sm leading-relaxed text-slate-700">
      <h1 className="text-3xl font-bold text-slate-900">Privacy Policy (Draft)</h1>
      <p className="text-xs text-amber-800">
        Draft policy — review with qualified legal counsel before accepting paid customer data.
      </p>
      <p>
        {brand.name} processes resume text, job descriptions, and application tracking records only
        to deliver matching, analysis, and export features.
      </p>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          The anonymous ATS checker runs deterministically on our server without storing your
          resume.
        </li>
        <li>
          When optional external language models are enabled, emails, phone numbers, and URLs are
          redacted before dispatch. Do not upload confidential employer secrets.
        </li>
        <li>
          Signed-in users can permanently delete their account, uploaded files, resumes, and
          application records from the Account page.
        </li>
        <li>Contact: {brand.supportEmail}</li>
      </ul>
    </main>
  );
}
