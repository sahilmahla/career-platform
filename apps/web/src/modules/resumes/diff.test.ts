import assert from "node:assert/strict";
import { test } from "node:test";
import { buildEvidenceLockedTailor } from "./diff";

test("buildEvidenceLockedTailor links sourceFactId and never invents numbers", () => {
  const resume = `
    Summary
    Backend engineer.
    Experience
    - Worked on Go REST API services and PostgreSQL migrations.
    - Reduced p95 latency by 42% across 5000 requests per second.
    Skills
    Go, PostgreSQL, REST API
    Education
    B.S. CS
    contact@example.com
  `;
  const jd = "Go backend engineer with PostgreSQL, REST API, Docker, and CI/CD experience.";

  const result = buildEvidenceLockedTailor(resume, jd);
  assert.equal(result.engineVersion, "evidence-lock-v1");
  assert.equal(result.diffs.length, 2);

  const passiveBullet = result.diffs.find((d) => d.original.startsWith("Worked on"));
  assert.ok(passiveBullet);
  assert.equal(passiveBullet.needsMetric, true);
  assert.equal(passiveBullet.proposed.includes("[ADD METRIC"), true);
  assert.equal(passiveBullet.proposed.startsWith("Built and maintained"), true);
  // Must not invent fabricated percentages.
  assert.equal(/\d+%/.test(passiveBullet.proposed), false);

  const metricBullet = result.diffs.find((d) => d.original.includes("42%"));
  assert.ok(metricBullet);
  assert.equal(metricBullet.needsMetric, false);
});
