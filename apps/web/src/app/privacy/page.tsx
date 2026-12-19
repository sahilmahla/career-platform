import { brand } from "@/config/brand";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-5 py-10 text-[14px] leading-relaxed text-[#3a3a36]">
      <div>
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Legal
        </p>
        <h1 className="mt-2 font-serif text-4xl text-[#111110]">Privacy Policy (Draft)</h1>
        <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Draft policy — review with qualified legal counsel before accepting paid customer data.
        </p>
      </div>
      <p>
        {brand.name} processes resume text, job descriptions, and application tracking records only
        to deliver matching, analysis, and export features.
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>
          The anonymous ATS checker runs deterministically on our server without storing your resume.
        </li>
        <li>
          When optional external language models are enabled, emails, phone numbers, and URLs are
          redacted before dispatch. Do not upload confidential employer secrets.
        </li>
        <li>
          Signed-in users can permanently delete their account, uploaded files, resumes, and
          application records from the Account page.
        </li>
        <li>
          Contact: <span className="font-mono text-xs text-[#111110]">{brand.supportEmail}</span>
        </li>
      </ul>
    </main>
  );
}
