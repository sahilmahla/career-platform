import { TailorWorkspace } from "@/components/TailorWorkspace";

export default function TailorPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Evidence-Locked Resume Tailorer
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Compare your resume against any job posting. Every suggestion links back to a real fact
          ID — no invented numbers, employers, or skills.
        </p>
      </div>
      <TailorWorkspace />
    </main>
  );
}
