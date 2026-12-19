import { AccountPanel } from "@/components/AccountPanel";

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <div className="mb-8">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#163a2e]">
          Preferences
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-tight text-[#111110]">
          Account &amp; data
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] text-[#5c5c57]">
          Portable accounts backed by your own PostgreSQL database. Export or delete your data anytime.
        </p>
      </div>
      <AccountPanel />
    </main>
  );
}
