import type { Metadata } from "next";
import { JobsBoard } from "@/components/JobsBoard";

export const metadata: Metadata = {
  title: "Live Job Index — Direct Employer Roles in India & Worldwide",
  description:
    "Browse thousands of live direct-employer openings from Greenhouse, Lever, Ashby, SmartRecruiters, and remote partner feeds — filtered by country, global reach, and language.",
  alternates: { canonical: "/jobs" },
};

export default function JobsPage() {
  return (
    <main className="min-h-screen">
      <JobsBoard />
    </main>
  );
}
