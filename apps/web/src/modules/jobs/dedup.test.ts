import assert from "node:assert/strict";
import { test } from "node:test";
import { deduplicateJobs, sanitizeExternalUrl, stripHtml } from "./dedup";
import type { NormalizedJob } from "./sources/types";

test("stripHtml and sanitizeExternalUrl handle unsafe inputs", () => {
  assert.equal(stripHtml("<p>Hello <b>world</b><script>alert(1)</script></p>"), "Hello world");
  assert.equal(sanitizeExternalUrl("https://example.com/job/1"), "https://example.com/job/1");
  assert.equal(sanitizeExternalUrl("javascript:alert(1)"), null);
});

test("deduplicateJobs removes duplicate postings and unsafe URLs", () => {
  const base: NormalizedJob = {
    source: "remotive",
    sourceJobId: "1",
    sourceUrl: "https://example.com/jobs/1",
    sourceAttribution: "Via Remotive",
    allowPublicIndex: false,
    companyName: "Acme Corp",
    title: "Backend Engineer",
    location: "Remote",
    countryCode: "GLOBAL",
    workMode: "remote",
    employmentType: "full_time",
    salaryMin: null,
    salaryMax: null,
    salaryCurrency: null,
    descriptionText: "<p>Build Go and PostgreSQL REST API services with Docker.</p>",
    postedAt: new Date(),
    expiresAt: null,
  };

  const result = deduplicateJobs([
    base,
    { ...base, sourceJobId: "2", companyName: "acme corp", title: "Backend  Engineer" },
    { ...base, sourceJobId: "3", title: "Bad URL Job", sourceUrl: "javascript:void(0)" },
  ]);

  assert.equal(result.length, 1);
  assert.equal(result[0]?.extractedSkills.includes("go"), true);
});
