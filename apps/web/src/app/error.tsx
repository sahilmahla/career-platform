"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-xl px-5 py-24">
      <div className="panel space-y-4 p-8">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-rose-800">
          Unexpected error
        </p>
        <h1 className="font-serif text-4xl text-[#111110]">Something interrupted this view.</h1>
        <p className="text-[13px] leading-relaxed text-[#5c5c57]">
          Your local browser drafts (resumes, story bank, and tracked applications) are untouched.
          {error.digest && (
            <span className="mt-1 block font-mono text-[11px] text-[#8c8c85]">
              Ref: {error.digest}
            </span>
          )}
        </p>
        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="rounded-md bg-[#163a2e] px-4 py-2 text-xs font-medium text-white hover:bg-[#1e4d3e]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-md border border-[#e2e1dc] bg-white px-4 py-2 text-xs font-medium text-[#111110] hover:bg-[#f2f2ee]"
          >
            Return home
          </Link>
        </div>
      </div>
    </main>
  );
}
