import assert from "node:assert/strict";
import test from "node:test";
import { regionFromCountryCode, regionFromLocale, regionFromTimeZone } from "./regions";

test("regionFromCountryCode maps primary and EU markets accurately", () => {
  assert.equal(regionFromCountryCode("IN"), "IN");
  assert.equal(regionFromCountryCode("GB"), "UK");
  assert.equal(regionFromCountryCode("US"), "US");
  assert.equal(regionFromCountryCode("DE"), "EU");
  assert.equal(regionFromCountryCode("CA"), "CA");
  assert.equal(regionFromCountryCode("NZ"), "AU");
  assert.equal(regionFromCountryCode("BR"), "ROW");
  assert.equal(regionFromCountryCode("XX"), null);
});

test("regionFromLocale and regionFromTimeZone infer local pricing cleanly", () => {
  assert.equal(regionFromLocale("en-IN"), "IN");
  assert.equal(regionFromLocale("en-GB"), "UK");
  assert.equal(regionFromLocale("fr-CA"), "CA");
  assert.equal(regionFromLocale("de-DE"), "EU");
  assert.equal(regionFromTimeZone("Asia/Kolkata"), "IN");
  assert.equal(regionFromTimeZone("Europe/London"), "UK");
  assert.equal(regionFromTimeZone("America/Toronto"), "CA");
  assert.equal(regionFromTimeZone("America/New_York"), "US");
  assert.equal(regionFromTimeZone("Australia/Sydney"), "AU");
  assert.equal(regionFromTimeZone("Europe/Berlin"), "EU");
});
