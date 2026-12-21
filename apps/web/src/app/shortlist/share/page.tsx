import type { Metadata } from "next";
import { ClientShortlistView } from "@/components/ClientShortlistView";

export const metadata: Metadata = {
  title: "Client Shortlist Pack — Evidence-Verified Candidates",
  description:
    "Review ranked candidates with verbatim resume proof quotes, blind mode toggle, anti-spam integrity scores, and tailored screening questions.",
  robots: { index: false, follow: false },
};

export default function SharedShortlistPage() {
  return <ClientShortlistView />;
}
