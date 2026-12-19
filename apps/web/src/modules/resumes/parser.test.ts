import assert from "node:assert/strict";
import { test } from "node:test";
import { detectResumeFileKind, parseStructuredResume } from "./parser";

test("detectResumeFileKind checks magic bytes for PDF and DOCX", () => {
  assert.equal(detectResumeFileKind("cv.pdf", Buffer.from("%PDF-1.7")), "pdf");
  assert.equal(detectResumeFileKind("fake.pdf", Buffer.from("not a pdf")), null);
  assert.equal(detectResumeFileKind("cv.docx", Buffer.from([0x50, 0x4b, 0x03, 0x04])), "docx");
  assert.equal(detectResumeFileKind("cv.txt", Buffer.from("plain text")), "txt");
  assert.equal(detectResumeFileKind("virus.exe", Buffer.from("MZ")), null);
});

test("parseStructuredResume extracts sections and assigns stable fact IDs", () => {
  const sample = `
    Alex Doe | alex@example.com
    Summary
    Full-stack engineer focused on reliable systems.
    Experience
    - Built Go APIs with PostgreSQL serving 10,000 users.
    - Automated CI pipelines with GitHub Actions.
    Skills
    Go, PostgreSQL, TypeScript, Docker
    Education
    B.Tech Computer Science
  `;
  const parsed = parseStructuredResume(sample);
  assert.equal(parsed.bullets.length, 2);
  assert.equal(parsed.bullets[0]?.id, "fact-1");
  assert.equal(parsed.skills.includes("PostgreSQL"), true);
  assert.equal(parsed.education.length, 1);
});
