import assert from "node:assert/strict";
import { test } from "node:test";
import { generateSessionToken, hashPassword, hashSessionToken, verifyPassword } from "./auth";

test("password hashing and timing-safe verification", async () => {
  const hash = await hashPassword("correct-horse-battery-staple");
  assert.equal(hash.startsWith("scrypt$"), true);
  assert.equal(await verifyPassword("correct-horse-battery-staple", hash), true);
  assert.equal(await verifyPassword("wrong-password", hash), false);
});

test("session tokens are high-entropy and hashed deterministically", () => {
  const a = generateSessionToken();
  const b = generateSessionToken();
  assert.notEqual(a, b);
  assert.equal(hashSessionToken(a).length, 64);
  assert.equal(hashSessionToken(a), hashSessionToken(a));
});
