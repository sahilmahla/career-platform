import assert from "node:assert/strict";
import test from "node:test";
import { rankCandidates } from "./engine";
import { auditBatchIntegrity, buildVerificationQuestions } from "./integrity";
import { buildSharedPack, decodeSharedPack, encodeSharedPack } from "./share";

const JD = "Senior Go Engineer with PostgreSQL, Docker, REST APIs, and CI/CD pipelines.";

test("auditBatchIntegrity detects invisible chars, AI clichés, and near-duplicate clones", () => {
  const cleanText = `Asha Rao | asha@example.com
Experience
- Built Go REST API services backed by PostgreSQL handling 12,000 requests per day.
- Automated Docker deployments and CI/CD checks using GitHub Actions.
Skills: Go, PostgreSQL, Docker, CI/CD`;

  const spamText = `Bot User | bot@example.com
Summary: Results-driven dynamic professional and visionary leader passionate about leveraging cutting-edge thought leader paradigm shift synergy.\u200B\u200B\u200B\u200B
Skills: Go, PostgreSQL, Docker, Kubernetes, Redis, AWS, Terraform, Kafka`;

  const ranked = rankCandidates(
    [
      { id: "c1", fullName: "Asha Rao", resumeText: cleanText },
      { id: "c2", fullName: "Asha Clone", resumeText: cleanText },
      { id: "c3", fullName: "Bot User", resumeText: spamText },
    ],
    JD,
    ["Go", "PostgreSQL"],
  );

  const reports = auditBatchIntegrity(ranked);
  assert.ok(reports.c1!.cloneSimilarity >= 0.72);
  assert.ok(reports.c3!.hiddenCharCount >= 4);
  assert.ok(reports.c3!.buzzwordHits >= 4);
  assert.equal(reports.c3!.risk, "high");
  assert.ok(reports.c3!.flags.length >= 2);
});

test("buildVerificationQuestions targets missing must-haves and quantitative claims", () => {
  const [cand] = rankCandidates(
    [
      {
        id: "q1",
        fullName: "Dev Patel",
        resumeText: `Dev Patel | dev@example.com
Experience
- Reduced API latency by 42% across Go REST APIs serving 30,000 users daily.
Skills: Go, REST API, Docker`,
      },
    ],
    JD,
    ["Go", "PostgreSQL"],
  );
  const qs = buildVerificationQuestions(cand!, "Senior Go Engineer");
  assert.ok(qs.length >= 2);
  assert.ok(qs.some((q) => q.toLowerCase().includes("postgresql")));
  assert.ok(qs.some((q) => q.includes("42%") || q.toLowerCase().includes("claim")));
});

test("share pack encodes and decodes safely without data loss", () => {
  const ranked = rankCandidates(
    [
      {
        id: "s1",
        fullName: "Priya Nair",
        resumeText: `Priya Nair | priya@example.com
Experience
- Built Go and PostgreSQL APIs handling 10k req/s with Docker CI/CD.
Skills: Go, PostgreSQL, Docker, CI/CD`,
      },
    ],
    JD,
    ["Go", "PostgreSQL"],
  );
  const integrity = auditBatchIntegrity(ranked);
  const pack = buildSharedPack({
    agencyName: "Apex Talent",
    clientName: "Acme Corp",
    roleTitle: "Backend Engineer",
    defaultBlind: true,
    totalScreened: 45,
    candidates: ranked,
    integrity,
    buildQuestions: buildVerificationQuestions,
  });
  const encoded = encodeSharedPack(pack);
  const decoded = decodeSharedPack(encoded);
  assert.ok(decoded);
  assert.equal(decoded!.agencyName, "Apex Talent");
  assert.equal(decoded!.defaultBlind, true);
  assert.equal(decoded!.candidates[0]!.label, "Candidate #1");
});
