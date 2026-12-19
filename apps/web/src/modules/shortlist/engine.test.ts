import assert from "node:assert/strict";
import { test } from "node:test";
import { rankCandidates } from "./engine";

test("rankCandidates ranks strong matching candidate first and enforces must-have gates", () => {
  const jd = `
    Senior Backend Engineer
    Requirements: Go, PostgreSQL, REST API, Docker, CI/CD, GitHub Actions, testing.
  `;
  const mustHaves = ["Go", "PostgreSQL"];

  const ranked = rankCandidates(
    [
      {
        id: "c-weak",
        filename: "retail-cv.pdf",
        resumeText: `
          Jamie Smith | jamie@example.com
          Summary: Store operations lead.
          Experience
          - Managed daily inventory counts and cash register reconciliation across 3 shifts.
          - Trained 5 new retail associates.
        `,
      },
      {
        id: "c-strong",
        filename: "alex-backend.pdf",
        resumeText: `
          Alex Rivera | alex@example.com | +1-415-555-0142
          Summary: 6 years experience building Go and PostgreSQL backend systems.
          Experience
          - Built Go REST API services and PostgreSQL migrations reducing p95 latency by 40% for 25000 users.
          - Automated Docker CI/CD pipelines using GitHub Actions and integration testing.
          - Owned database reliability and production debugging.
          Skills: Go, PostgreSQL, REST API, Docker, CI/CD, GitHub Actions, Testing
        `,
      },
    ],
    jd,
    mustHaves,
  );

  assert.equal(ranked[0]?.id, "c-strong");
  assert.equal(ranked[0]?.verdict, "strong_shortlist");
  assert.equal(ranked[0]?.missingMustHaves.length, 0);
  assert.equal(ranked[0]?.evidenceSnippets.length > 0, true);
  assert.equal(ranked[0]?.email, "alex@example.com");

  assert.equal(ranked[1]?.id, "c-weak");
  assert.equal(ranked[1]?.verdict, "hold");
  assert.deepEqual(ranked[1]?.missingMustHaves, ["go", "postgresql"]);
});
