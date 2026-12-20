import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateInterviewAnswer, generateInterviewQuestions } from "./generator";

test("generateInterviewQuestions produces technical, gap, architecture, and behavioral items", () => {
  const jd = "Senior Go engineer with PostgreSQL, Docker, CI/CD, and Redis caching experience.";
  const resume = "Built Go and PostgreSQL APIs.";
  const questions = generateInterviewQuestions("Senior Go Engineer", jd, resume);

  assert.equal(questions.length >= 6, true);
  assert.equal(questions.some((q) => q.category === "technical"), true);
  assert.equal(questions.some((q) => q.category === "behavioral"), true);
  assert.equal(questions.some((q) => q.category === "architecture"), true);
});

test("evaluateInterviewAnswer rewards STAR structure and real metrics", () => {
  const strong =
    "When our checkout API slowed down during peak traffic, I was responsible for restoring latency targets. I designed a PostgreSQL composite index and added Redis caching, then validated with load tests. As a result, p95 latency dropped by 45% across 12000 requests per second.";
  const weak = "I fixed a slow query once.";

  const strongResult = evaluateInterviewAnswer(strong, "Redis");
  const weakResult = evaluateInterviewAnswer(weak, "Redis");

  assert.equal(strongResult.score > weakResult.score, true);
  assert.equal(strongResult.score >= 80, true);
  assert.equal(strongResult.starCoverage.action, true);
  assert.equal(strongResult.starCoverage.result, true);
});

test("extractJobKeywords rejects contractions like we'll/you're and gibberish answers score 0", () => {
  const jd =
    "You'll love our team. We'll help you grow and you'll ship features. Don't worry, we're remote! Requirements: Go, PostgreSQL, Docker, and SQL.";
  const questions = generateInterviewQuestions("Backend Engineer", jd, "");
  for (const q of questions) {
    assert.equal(/\b(ll|re|ve|don)\b/i.test(q.focus), false, `garbage focus leaked: ${q.focus}`);
    assert.equal(q.prompt.includes("using ll"), false, `garbage prompt leaked: ${q.prompt}`);
  }

  const gibberish = evaluateInterviewAnswer("hey buiwdjhsjkad", "Go");
  assert.equal(gibberish.score, 0);
  assert.equal(gibberish.label, "Needs a real answer");
  assert.equal(gibberish.improvements.some((m) => m.includes("*your*")), false);
});
