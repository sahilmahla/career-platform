import assert from "node:assert/strict";
import { test } from "node:test";
import { analyzeResumeAgainstJob, runAtsAuditV2 } from "./analyzer";

test("analyzeResumeAgainstJob scores strong match higher than weak match", () => {
  const jd = `
    Senior Backend Engineer
    Requirements: Go, PostgreSQL, REST API, Docker, CI/CD, GitHub Actions, testing.
    Experience building reliable Go APIs and PostgreSQL schemas with CI/CD pipelines.
  `;

  const strongResume = `
    Summary
    Backend engineer focused on reliable distributed APIs and Go systems.
    Experience
    - Built REST API services in Go with PostgreSQL reducing p95 latency by 38% for 12000 users.
    - Automated CI/CD with GitHub Actions, Docker, and integration testing.
    Skills
    Go, PostgreSQL, REST API, Docker, CI/CD, GitHub Actions, Unit Testing
    Education
    B.Tech Computer Science
    Contact: dev@example.com
  `;

  const weakResume = `
    Retail Associate
    Assisted customers at checkout and organized store shelves during weekend shifts.
  `;

  const strong = analyzeResumeAgainstJob(strongResume, jd);
  const weak = analyzeResumeAgainstJob(weakResume, jd);

  assert.equal(strong.engineVersion, "det-v2");
  assert.equal(strong.overallScore > weak.overallScore, true);
  assert.equal(strong.overallScore >= 70, true);
  assert.equal(strong.buckets.length, 4);
  assert.equal(weak.missingKeywords.length > 0, true);
});

test("runAtsAuditV2 supports general mode and detects Claim-vs-Proof gaps", () => {
  const resume = `Alex Rivera · alex@example.com · github.com/alex
Summary
Software engineer with 4 years of experience.

Experience
- Built Go REST APIs reducing latency by 35% across 12000 users.
- Worked on Docker CI/CD pipelines.

Skills
Go, Docker, Kubernetes, Redis

Education
B.Tech Computer Science`;
  const audit = runAtsAuditV2(resume, "");
  assert.equal(audit.mode, "general");
  assert.equal(audit.pillars.length, 5);
  assert.ok(audit.claimedNotProven.includes("kubernetes"));
  assert.ok(audit.claimedNotProven.includes("redis"));
  assert.ok(audit.weakBullets.length >= 1);
});
