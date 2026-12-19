import { brand } from "@/config/brand";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-5 py-10 text-[14px] leading-relaxed text-[#3a3a36]">
      <div>
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Legal
        </p>
        <h1 className="mt-2 font-serif text-4xl text-[#111110]">Terms of Service (Draft)</h1>
        <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Draft terms — review with qualified legal counsel before launching paid subscriptions.
        </p>
      </div>
      <ul className="list-disc space-y-2 pl-5">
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
        <li>
          Contact: <span className="font-mono text-xs text-[#111110]">{brand.supportEmail}</span>
        </li>
      </ul>
    </main>
  );
}
