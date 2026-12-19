import { AccountPanel } from "@/components/AccountPanel";

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Account &amp; Data</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Portable accounts backed by your own PostgreSQL database. Export or delete your data
          anytime.
        </p>
      </div>
      <AccountPanel />
    </main>
  );
}
