import assert from "node:assert/strict";
import test from "node:test";
import { checkRateLimit } from "./rate-limit";

test("checkRateLimit enforces limit within window and resets after expiry", () => {
  const t0 = 1_700_000_000_000;
  const r1 = checkRateLimit("test-key-1", 2, 1000, t0);
  const r2 = checkRateLimit("test-key-1", 2, 1000, t0 + 100);
  const r3 = checkRateLimit("test-key-1", 2, 1000, t0 + 200);
  assert.equal(r1.allowed, true);
  assert.equal(r2.allowed, true);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSec >= 1);

  const r4 = checkRateLimit("test-key-1", 2, 1000, t0 + 1001);
  assert.equal(r4.allowed, true);
});
