import { JobsBoard } from "@/components/JobsBoard";

export default function JobsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Verified Job Board</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Aggregated only from legally permitted public sources with direct attribution links
          (Remotive, Arbeitnow, and optional USAJOBS). No scraped spam or ghost listings.
        </p>
      </div>
      <JobsBoard />
    </main>
  );
}
