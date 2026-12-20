import { HomeWorkspace } from "@/components/HomeWorkspace";
import { brand } from "@/config/brand";

const FAQS = [
  {
    question: "Can I upload a PDF or DOCX resume directly?",
    answer:
      "Yes. Both HR teams and job seekers can upload .pdf, .docx, or .txt files up to 5 MB with magic-byte verification and instant text extraction.",
  },
  {
    question: "How do direct employer jobs differ from partner feed listings?",
    answer:
      "Direct employer postings live on this platform with an on-platform application form straight into the company's HR shortlist inbox. External partner feeds (Remotive, Jobicy, Himalayas, Arbeitnow, optional USAJOBS) are clearly labeled with attribution and country/language filters.",
  },
  {
    question: "Do HR teams get transparent scores instead of black-box rankings?",
    answer:
      "Every shortlist rank shows exact must-have skill hits, missing requirements, verbatim resume quote evidence, and an optional Blind Screening toggle that hides candidate identity during triage.",
  },
  {
    question: "Why is pricing different across regions?",
    answer:
      "Your region and currency are detected automatically. Rates reflect local purchasing-power parity and are anchored roughly 10% below leading alternatives.",
  },
];

export default function HomePage() {
  const baseUrl = brand.appUrl.replace(/\/+$/, "");
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: brand.name, url: baseUrl, description: brand.description },
      {
        "@type": "SoftwareApplication",
        name: brand.name,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: baseUrl,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <HomeWorkspace />

      {/* Clean Hairline FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-16">
        <h2 className="font-serif text-4xl text-[#111110]">Questions</h2>
        <div className="mt-6 divide-y divide-[#e2e1dc] border-y border-[#e2e1dc]">
          {FAQS.map((faq) => (
            <details key={faq.question} className="group py-4">
              <summary className="cursor-pointer list-none text-sm font-semibold text-[#111110]">
                {faq.question}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-[#5c5c57]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
