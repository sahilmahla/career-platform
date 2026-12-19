import assert from "node:assert/strict";
import { test } from "node:test";
import { redactPii, restorePii } from "./pii";

test("redactPii masks emails, urls, and phones and restores cleanly", () => {
  const sample =
    "Alex Doe | alex.doe@example.com | +1-415-555-0199 | https://github.com/alexdoe built Go APIs.";
  const result = redactPii(sample);

  assert.equal(result.redactedText.includes("alex.doe@example.com"), false);
  assert.equal(result.redactedText.includes("415-555-0199"), false);
  assert.equal(result.redactedText.includes("https://github.com/alexdoe"), false);
  assert.equal(result.redactedText.includes("built Go APIs."), true);
  assert.equal(result.count, 3);
  assert.equal(restorePii(result.redactedText, result.map), sample);
});
