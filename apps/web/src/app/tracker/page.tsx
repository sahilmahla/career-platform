import { TrackerBoard } from "@/components/TrackerBoard";

export default function TrackerPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Application Tracker</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Track saved, applied, interviewing, and offer-stage roles. Export your data as CSV
          anytime.
        </p>
      </div>
      <TrackerBoard />
    </main>
  );
}
