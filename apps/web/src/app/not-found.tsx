import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-24">
      <div className="panel space-y-4 p-8">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          404 · Not found
        </p>
        <h1 className="font-serif text-4xl text-[#111110]">This page or role is no longer live.</h1>
        <p className="text-[14px] leading-relaxed text-[#5c5c57]">
          Expired job postings are removed automatically to prevent dead links. Try browsing active
          openings or jump straight back into your workspace.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-2">
          <Link
            href="/jobs"
            className="rounded-md bg-[#163a2e] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e]"
          >
            Browse active jobs
          </Link>
          <Link
            href="/resume"
            className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Open Resume Studio
          </Link>
          <Link
            href="/employer/shortlist"
            className="rounded-md border border-[#e2e1dc] bg-[#fafaf8] px-4 py-2 text-xs font-medium text-[#5c5c57] hover:text-[#111110]"
          >
            HR Shortlister
          </Link>
        </div>
      </div>
    </main>
  );
}
