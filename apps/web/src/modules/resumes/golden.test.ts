import assert from "node:assert/strict";
import test from "node:test";
import { runAtsAuditV2 } from "@/modules/ats/analyzer";
import { rankCandidates } from "@/modules/shortlist/engine";
import { auditBatchIntegrity, buildVerificationQuestions } from "@/modules/shortlist/integrity";
import { buildEvidenceLockedTailor } from "./diff";
import { parseStructuredResume } from "./parser";

interface GoldenFixture {
  id: string;
  role: string;
  fullName: string;
  text: string;
  expectHighIntegrity?: boolean;
  expectLowIntegrity?: boolean;
}

const GOLDEN_FIXTURES: GoldenFixture[] = [
  {
    id: "g01-backend-go",
    role: "Backend Engineer",
    fullName: "Priya Nair",
    expectHighIntegrity: true,
    text: `Priya Nair | priya.nair@example.com | +91-98765-43210
Summary: Backend engineer with 6 years building Go APIs and PostgreSQL systems.
Experience
- Built Go REST API services and PostgreSQL migrations serving 40,000 daily users with 99.95% uptime.
- Reduced slow SQL query latency by 48% using composite indexes and Redis caching.
- Automated Docker builds and CI/CD pipelines in GitHub Actions with integration testing.
Skills: Go, PostgreSQL, Redis, Docker, CI/CD, GitHub Actions, REST API`,
  },
  {
    id: "g02-frontend-react",
    role: "Frontend Developer",
    fullName: "Daniel Brooks",
    expectHighIntegrity: true,
    text: `Daniel Brooks | daniel@example.com | London, UK
Summary: Frontend developer specializing in React, TypeScript, and accessibility.
Experience
- Shipped accessible React and Next.js checkout flows lifting conversion by 11% across 90,000 monthly visits.
- Added Playwright end-to-end smoke checks in GitHub Actions cutting UI regressions by 60%.
Skills: React, TypeScript, Next.js, Tailwind, Playwright, Accessibility, HTML, CSS`,
  },
  {
    id: "g03-data-ml",
    role: "Data Scientist",
    fullName: "Ananya Iyer",
    expectHighIntegrity: true,
    text: `Ananya Iyer | ananya@example.com | Bengaluru, India
Summary: Data scientist focused on Python forecasting models and SQL analytics.
Experience
- Trained Python churn prediction models reducing false positives by 22% across 120k accounts.
- Built SQL dbt pipelines in BigQuery powering weekly executive retention dashboards.
Skills: Python, SQL, dbt, BigQuery, Machine Learning, Pandas, Statistics`,
  },
  {
    id: "g04-devops-sre",
    role: "DevOps / SRE",
    fullName: "Marcus Weber",
    expectHighIntegrity: true,
    text: `Marcus Weber | marcus@example.com | Berlin, Germany
Summary: SRE with 5 years automating Kubernetes and Terraform/OpenTofu on AWS.
Experience
- Codified multi-region AWS clusters using Terraform and Kubernetes lowering deploy failures by 35%.
- Implemented Prometheus and Grafana alerting cutting mean time to recover from 42 to 11 minutes.
Skills: AWS, Terraform, OpenTofu, Kubernetes, Docker, Linux, Prometheus, Grafana`,
  },
  {
    id: "g05-product-manager",
    role: "Product Manager",
    fullName: "Maya Kapoor",
    expectHighIntegrity: true,
    text: `Maya Kapoor | maya@example.com | New York, US
Summary: B2B SaaS Product Manager leading onboarding and analytics workflows.
Experience
- Shipped guided onboarding checklist increasing Day-7 activation by 18% across 6,000 new teams.
- Prioritized quarterly roadmap with SQL funnel metrics and 40+ customer discovery interviews.
Skills: Product Strategy, Roadmap, SQL, Analytics, A/B Testing, Customer Discovery`,
  },
  {
    id: "g06-sales-ae",
    role: "Sales / Account Executive",
    fullName: "Samir Khan",
    expectHighIntegrity: true,
    text: `Samir Khan | samir@example.com | Toronto, Canada
Summary: Mid-market Account Executive consistently exceeding outbound quota.
Experience
- Closed 118% of annual quota selling SaaS subscriptions with $28k average deal size.
- Managed 65-account Salesforce pipeline from discovery through multi-stakeholder negotiation.
Skills: Salesforce, Pipeline Management, Discovery, Negotiation, Outbound, Forecasting`,
  },
  {
    id: "g07-accountant-ca",
    role: "Chartered Accountant",
    fullName: "Rohan Joshi",
    expectHighIntegrity: true,
    text: `Rohan Joshi | rohan@example.com | Mumbai, India
Summary: Chartered Accountant handling statutory audits, GST, TDS, and month-end close.
Experience
- Completed monthly close and GST/TDS filings for 4 legal entities with zero statutory penalties.
- Automated bank reconciliation schedules in Excel and Tally reducing close time by 3 days.
Skills: GST, TDS, Reconciliation, Statutory Audit, Excel, Tally, IFRS, Financial Reporting`,
  },
  {
    id: "g08-hr-talent",
    role: "HR & Talent Acquisition",
    fullName: "Sneha Rao",
    expectHighIntegrity: true,
    text: `Sneha Rao | sneha@example.com | Hyderabad, India
Summary: Full-cycle recruiter hiring engineering and GTM teams for startups.
Experience
- Filled 42 technical and product roles in 12 months while cutting average time-to-hire to 27 days.
- Standardized structured interview scorecards and onboarding checklists inside Greenhouse ATS.
Skills: Talent Acquisition, Greenhouse, Sourcing, Onboarding, Scorecards, HRIS`,
  },
  {
    id: "g09-digital-marketing",
    role: "Digital Marketing",
    fullName: "Elena Rossi",
    expectHighIntegrity: true,
    text: `Elena Rossi | elena@example.com | Dublin, Ireland
Summary: Growth marketer managing SEO, Google Ads, Meta Ads, and GA4 attribution.
Experience
- Scaled organic SEO traffic by 64% over 9 months through high-intent comparison guides.
- Optimized Google Ads spend lowering customer acquisition cost by 24% across EU markets.
Skills: SEO, Google Ads, Meta Ads, GA4, CRO, Content Marketing, Analytics`,
  },
  {
    id: "g10-operations",
    role: "Operations Manager",
    fullName: "Vikram Sethi",
    expectHighIntegrity: true,
    text: `Vikram Sethi | vikram@example.com | Gurugram, India
Summary: Operations manager focused on SLA reliability, SOPs, and vendor cost control.
Experience
- Standardized fulfillment SOPs across 5 hubs improving on-time SLA compliance from 89% to 97%.
- Renegotiated last-mile vendor contracts reducing unit delivery cost by 14%.
Skills: Operations Management, SOP, SLA, Vendor Management, Logistics, Excel`,
  },
  {
    id: "g11-fresh-graduate",
    role: "Fresh Graduate",
    fullName: "Aarav Mehta",
    expectHighIntegrity: true,
    text: `Aarav Mehta | aarav@example.com | Pune, India
Summary: Computer science graduate with internship experience in Python and SQL.
Experience
- Built a campus event booking web app in React and PostgreSQL used by 600 students.
- Automated CSV cleaning scripts in Python during a 3-month software internship.
Skills: Python, SQL, React, PostgreSQL, Git, JavaScript`,
  },
  {
    id: "g12-cybersecurity",
    role: "Cybersecurity Analyst",
    fullName: "Nadia Ali",
    expectHighIntegrity: true,
    text: `Nadia Ali | nadia@example.com | Sydney, Australia
Summary: SOC analyst skilled in SIEM triage, IAM hardening, and incident response.
Experience
- Investigated Splunk SIEM alerts and tightened IAM least-privilege rules across 300 endpoints.
- Documented OWASP remediation checklists helping pass SOC 2 Type I audit cleanly.
Skills: SIEM, Splunk, Incident Response, IAM, OWASP, Linux, SOC 2`,
  },
  {
    id: "g13-mobile-dev",
    role: "Mobile Developer",
    fullName: "Karan Gill",
    expectHighIntegrity: true,
    text: `Karan Gill | karan@example.com | Chandigarh, India
Summary: Mobile engineer shipping Android and React Native consumer apps.
Experience
- Maintained React Native checkout flows maintaining 99.6% crash-free sessions across 85k installs.
- Automated Play Store release pipelines using Fastlane and GitHub Actions.
Skills: React Native, Kotlin, Android, REST API, Fastlane, CI/CD`,
  },
  {
    id: "g14-customer-success",
    role: "Customer Success Manager",
    fullName: "Claire Evans",
    expectHighIntegrity: true,
    text: `Claire Evans | claire@example.com | Manchester, UK
Summary: SaaS CSM managing enterprise renewals, onboarding, and QBRs.
Experience
- Managed a $1.4M ARR portfolio maintaining 108% net revenue retention through structured QBRs.
- Reduced early onboarding churn by 19% by tracking health scores in Salesforce.
Skills: Customer Success, Renewals, QBR, Salesforce, Onboarding, SaaS`,
  },
  {
    id: "g15-ai-spam-hidden",
    role: "Backend Engineer",
    fullName: "Keyword Bot",
    expectLowIntegrity: true,
    text: `Keyword Bot | bot@example.com
Summary: Results-driven dynamic professional and visionary leader passionate about leveraging cutting-edge thought leader paradigm shift synergy.\u200B\u200B\u200B\u200B\u200B
Skills: Go, PostgreSQL, Docker, Kubernetes, Redis, AWS, Terraform, Kafka, Python, GraphQL`,
  },
  {
    id: "g16-thin-scanned",
    role: "General",
    fullName: "Empty Scan",
    text: `Resume image only`,
  },
];

test("golden corpus: all 14 clean cross-industry resumes parse cleanly with honest tailoring", () => {
  const sampleJd = "Hiring experienced professionals with strong domain execution, SQL, communication, and measurable outcomes.";
  const cleanFixtures = GOLDEN_FIXTURES.filter((f) => f.expectHighIntegrity);
  assert.equal(cleanFixtures.length, 14);

  for (const fx of cleanFixtures) {
    const parsed = parseStructuredResume(fx.text);
    assert.ok(parsed.rawText.length > 80, `${fx.id} parsed too short`);
    assert.ok(parsed.bullets.length >= 2, `${fx.id} missing bullets`);

    const audit = runAtsAuditV2(fx.text, sampleJd);
    assert.ok(audit.overallScore >= 0 && audit.overallScore <= 100, `${fx.id} invalid ATS score`);

    const tailor = buildEvidenceLockedTailor(fx.text, sampleJd);
    // Honest tailoring must never invent brand-new percentages absent from the original resume.
    for (const s of tailor.diffs) {
      const numsInSuggested = s.proposed.match(/\b\d+%/g) ?? [];
      for (const n of numsInSuggested) {
        assert.ok(fx.text.includes(n), `${fx.id} invented metric ${n}`);
      }
    }
  }
});

test("golden corpus: batch integrity catches hidden Unicode + AI spam while ranking Priya first for Go role", () => {
  const goJd = "Senior Go Backend Engineer with PostgreSQL, Redis, Docker, CI/CD, and REST APIs.";
  const subset = GOLDEN_FIXTURES.filter((f) =>
    ["g01-backend-go", "g02-frontend-react", "g15-ai-spam-hidden", "g16-thin-scanned"].includes(f.id),
  );
  const ranked = rankCandidates(
    subset.map((f) => ({ id: f.id, fullName: f.fullName, resumeText: f.text })),
    goJd,
    ["Go", "PostgreSQL"],
  );
  assert.equal(ranked[0]!.id, "g01-backend-go");

  const integrity = auditBatchIntegrity(ranked);
  assert.equal(integrity["g01-backend-go"]!.risk, "clean");
  assert.equal(integrity["g15-ai-spam-hidden"]!.risk, "high");
  assert.ok(integrity["g15-ai-spam-hidden"]!.hiddenCharCount >= 5);

  const questions = buildVerificationQuestions(ranked[0]!, "Senior Go Backend Engineer");
  assert.ok(questions.length >= 2);
});
