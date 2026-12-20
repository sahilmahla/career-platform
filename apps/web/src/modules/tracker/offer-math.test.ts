import assert from "node:assert/strict";
import test from "node:test";
import { computeOfferTotals } from "./offer-math";

test("computeOfferTotals calculates bonus, Year-1, net, and hourly accurately", () => {
  const res = computeOfferTotals({
    id: "o1",
    company: "Acme",
    role: "Senior Backend Engineer",
    currency: "USD",
    base: 140_000,
    bonusPct: 10,
    annualEquity: 20_000,
    signOn: 15_000,
    commuteCostYear: 4_000,
    ptoDays: 20,
    weeklyHours: 40,
  });

  assert.equal(res.bonusCash, 14_000);
  assert.equal(res.ongoingAnnual, 174_000);
  assert.equal(res.yearOneTotal, 189_000);
  assert.equal(res.netAfterCommute, 170_000);
  // 52 - 4 = 48 work weeks * 40h = 1920h; 170000 / 1920 = 88.54 -> 89
  assert.equal(res.effectiveHourly, 89);
});
