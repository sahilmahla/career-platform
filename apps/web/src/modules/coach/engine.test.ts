import assert from "node:assert/strict";
import test from "node:test";
import {
  applyCoachOperations,
  applyCoachPrompt,
  createBlankBoard,
  exportBoardMarkdown,
  getBoardStats,
  normalizeBoard,
} from "./engine";

test("coach honors already-known skill synonyms, prioritizes high-signal topics, and balances every week", () => {
  const blank = createBlankBoard();
  const { board } = applyCoachPrompt(
    blank,
    "I want to become a backend engineer in 10 weeks, 8h/week, I already know Python",
  );

  assert.equal(board.weeklyHours, 8);
  assert.equal(board.targetWeeks, 10);

  // Python MUST match the backend language card and mark it done.
  const langCard = board.cards.find((c) => c.title.toLowerCase().includes("backend language"));
  assert.ok(langCard, "expected backend language card");
  assert.equal(langCard.column, "done");

  // Starter plan fits comfortably within the free 10-card board limit.
  assert.ok(board.cards.length <= 10, `expected <= 10 cards, got ${board.cards.length}`);

  // High-signal backend skills must be prioritized over Git Internals.
  assert.ok(
    !board.cards.some((c) => c.title.toLowerCase().includes("git internals")),
    "expected Git Internals to be demoted below higher-impact backend skills",
  );

  // Every active week must realistically stay <= weeklyHours (zero overloaded weeks out of the box).
  const active = board.cards.filter((c) => c.column !== "done");
  const weekTotals = new Map<number, number>();
  for (const c of active) {
    weekTotals.set(c.week, (weekTotals.get(c.week) ?? 0) + c.hours);
  }
  for (const [wk, hrs] of weekTotals) {
    assert.ok(hrs <= board.weeklyHours, `expected Week ${wk} <= ${board.weeklyHours}h, got ${hrs}h`);
  }

  // Active remaining hours must realistically respect the 80h budget.
  const stats = getBoardStats(board);
  assert.ok(stats.remainingHours <= 84, `expected <= 84h remaining, got ${stats.remainingHours}h`);
  assert.ok(stats.maxWeek >= 1);
});

test("coach never dumps arbitrary conversational text as a card", () => {
  const { board } = applyCoachPrompt(createBlankBoard(), "I only have weekends");
  assert.equal(board.cards.length, 0);
  assert.equal(board.weeklyHours, 6);

  const r2 = applyCoachPrompt(board, "why should I learn gRPC?");
  assert.equal(r2.board.cards.length, 0);

  const r3 = applyCoachPrompt(r2.board, "hello there");
  assert.equal(r3.board.cards.length, 0);
});

test("coach supports custom topics, JD paste, trim, week move, and export", () => {
  const r1 = applyCoachPrompt(createBlankBoard(), "Build me a 4 week plan for Rust async, 6h/week");
  assert.ok(r1.board.cards.length >= 3);
  assert.equal(r1.board.targetWeeks, 4);

  const r2 = applyCoachPrompt(r1.board, "Add Kafka and Redis");
  assert.ok(r2.board.cards.some((c) => c.title.toLowerCase().includes("kafka")));

  const r3 = applyCoachPrompt(r2.board, "Move Kafka to Week 2");
  const kafka = r3.board.cards.find((c) => c.title.toLowerCase().includes("kafka"));
  assert.equal(kafka?.week, 2);

  const r4 = applyCoachPrompt(r3.board, "Mark Kafka done");
  assert.equal(r4.board.cards.find((c) => c.title.toLowerCase().includes("kafka"))?.column, "done");

  const r5 = applyCoachPrompt(r4.board, "Remove Redis");
  assert.ok(!r5.board.cards.some((c) => c.title.toLowerCase().includes("redis")));

  const jd =
    "Job Description: Senior Go Engineer. Requirements: Go, PostgreSQL, Docker, Kubernetes, gRPC, Terraform. We'll value strong testing and CI/CD.";
  const r6 = applyCoachPrompt(r5.board, jd);
  assert.ok(r6.board.cards.some((c) => c.title.toLowerCase().includes("kubernetes")));
  assert.ok(!r6.board.cards.some((c) => c.title.toLowerCase() === "ll"));

  const md = exportBoardMarkdown(r6.board);
  assert.match(md, /## Weekly Plan/);
  assert.match(md, /### Week 1/);
  assert.match(md, /## Completed/);
});

test("coach applies structured operations and normalizes legacy boards safely", () => {
  const legacy = normalizeBoard({ id: "old-1", name: "Legacy", cards: [{ id: "c1", title: "SQL", kind: "skill", column: "todo", hours: 8, note: "", resources: [] } as never] });
  assert.equal(legacy.cards[0]?.priority, "core");
  assert.equal(legacy.cards[0]?.week, 1);
  assert.deepEqual(legacy.cards[0]?.subtasks, []);

  const { board, changes } = applyCoachOperations(
    legacy,
    [
      { op: "add", title: "Indexing Deep Dive", kind: "skill", hours: 5, priority: "core", subtasks: ["B-tree basics", "Explain analyze"] },
      { op: "move", matchTitle: "SQL", column: "learning" },
    ],
    "Help me sharpen SQL",
    "Added indexing and moved SQL into Learning.",
  );
  assert.equal(changes.length, 2);
  assert.equal(board.cards.find((c) => c.title === "SQL")?.column, "learning");
  assert.equal(board.cards.find((c) => c.title === "Indexing Deep Dive")?.subtasks.length, 2);
});
