import assert from "node:assert/strict";
import test from "node:test";
import {
  checkNumericLimit,
  effectivePlan,
  formatPlanLabel,
  getEntitlements,
  isPlanActive,
  normalizePlan,
} from "./entitlements";

test("entitlements enforce free limits and unlock paid plans", () => {
  const free = getEntitlements("free");
  assert.equal(free.isPaid, false);
  assert.equal(free.coachBoards, 1);
  assert.equal(free.coachCardsPerBoard, 10);
  assert.equal(free.atsChecksPerMonth, 3);
  assert.equal(free.resumeDocxExport, false);
  assert.equal(free.csvExport, false);

  const pro = getEntitlements("pro_monthly", new Date(Date.now() + 86_400_000).toISOString());
  assert.equal(pro.isPaid, true);
  assert.equal(pro.coachBoards, null);
  assert.equal(pro.atsChecksPerMonth, null);
  assert.equal(pro.resumeDocxExport, true);
  assert.equal(pro.csvExport, true);
  assert.equal(pro.coachServerAi, true);
});

test("expired paid plan safely falls back to free entitlements", () => {
  const past = new Date(Date.now() - 86_400_000).toISOString();
  assert.equal(isPlanActive("pass_90d", past), false);
  assert.equal(effectivePlan("pass_90d", past), "free");
  assert.equal(getEntitlements("pass_90d", past).isPaid, false);
});

test("checkNumericLimit, normalizePlan, and formatPlanLabel behave predictably", () => {
  assert.deepEqual(checkNumericLimit(3, 2), { allowed: true, limit: 3, used: 2, remaining: 1 });
  assert.deepEqual(checkNumericLimit(3, 3), { allowed: false, limit: 3, used: 3, remaining: 0 });
  assert.deepEqual(checkNumericLimit(null, 99), { allowed: true, limit: null, used: 99, remaining: null });

  assert.equal(normalizePlan("bogus"), "free");
  assert.equal(normalizePlan("sprint_7d"), "sprint_7d");
  assert.equal(formatPlanLabel("pass_90d", true), "90d Pass");
});
