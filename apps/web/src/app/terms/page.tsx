import { brand } from "@/config/brand";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-5 py-10 text-sm leading-relaxed text-slate-700">
      <h1 className="text-3xl font-bold text-slate-900">Terms of Service (Draft)</h1>
      <p className="text-xs text-amber-800">
        Draft terms — review with qualified legal counsel before launching paid subscriptions.
      </p>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          Job listings displayed from third-party feeds (Remotive, Arbeitnow, USAJOBS) link directly
          to their original sources and remain governed by those sources&apos; terms.
        </li>
        <li>
          You are responsible for ensuring all claims, dates, and metrics in your resume are
          truthful and accurate. {brand.name} does not guarantee interviews or job offers.
        </li>
        <li>
          Automated abuse, scraping, or uploading unlawful content may result in account removal.
        </li>
        <li>Contact: {brand.supportEmail}</li>
      </ul>
    </main>
  );
}
