import assert from "node:assert/strict";
import test from "node:test";
import { applyCoachPrompt, createBlankBoard, exportBoardMarkdown } from "./engine";

test("applyCoachPrompt starts from blank board, builds tailored plan, adds, removes, and moves cards", () => {
  const b0 = createBlankBoard();
  assert.equal(b0.cards.length, 0);

  // Create plan respecting known skills + timeline + hours/week
  const r1 = applyCoachPrompt(b0, "I want to become a backend engineer in 10 weeks, 8h/week, I already know Python");
  assert.ok(r1.board.cards.length >= 6 && r1.board.cards.length <= 10);
  assert.equal(r1.board.weeklyHours, 8);
  assert.equal(r1.board.targetWeeks, 10);
  assert.ok(r1.board.cards.some((c) => c.kind === "project"));

  // Add topics
  const r2 = applyCoachPrompt(r1.board, "Add Kafka and OpenTelemetry");
  assert.ok(r2.board.cards.some((c) => /kafka/i.test(c.title) || /kafka/i.test(c.note)));
  assert.ok(r2.board.cards.some((c) => /opentelemetry/i.test(c.title) || /opentelemetry/i.test(c.note)));

  // Mark done
  const r3 = applyCoachPrompt(r2.board, "Mark HTTP done");
  assert.ok(r3.board.cards.some((c) => /http/i.test(c.title) && c.column === "done"));

  // Remove
  const r4 = applyCoachPrompt(r3.board, "Remove Git");
  assert.equal(r4.board.cards.some((c) => /\bgit\b/i.test(c.title)), false);

  // Adjust pace
  const r5 = applyCoachPrompt(r4.board, "I only have 5h/week");
  assert.equal(r5.board.weeklyHours, 5);

  // Export Markdown
  const md = exportBoardMarkdown(r5.board);
  assert.ok(md.includes("## Done"));
  assert.ok(md.includes("5h/week"));
});

test("applyCoachPrompt extracts clean skills from pasted JD without contraction leaks", () => {
  const b0 = createBlankBoard();
  const r = applyCoachPrompt(
    b0,
    "Job Description: You'll love our team! We'll help you grow and you're going to build APIs. Requirements: Go, PostgreSQL, Docker, and Redis.",
  );
  assert.ok(r.board.cards.length >= 3);
  for (const c of r.board.cards) {
    assert.equal(/\b(ll|re|ve)\b/i.test(c.title), false, `garbage card leaked: ${c.title}`);
  }
});
