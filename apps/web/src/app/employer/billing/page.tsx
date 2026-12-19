import { EmployerShell } from "@/components/EmployerShell";
import { PricingSection } from "@/components/PricingSection";

export default function EmployerBillingPage() {
  return (
    <EmployerShell
      title="Billing & Regional Plans"
      subtitle="Paddle Merchant-of-Record ready. Switch region below to inspect exact local currency rates."
    >
      <div className="panel mb-6 p-5 text-xs text-[#5c5c57]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            Current workspace plan: <strong className="text-[#111110]">Free Pilot</strong> (1 batch
            up to 10 resumes)
          </span>
          <span className="font-mono">Webhook: /v1/billing/webhooks/paddle</span>
        </div>
      </div>
      <PricingSection defaultAudience="b2b" />
    </EmployerShell>
  );
}
