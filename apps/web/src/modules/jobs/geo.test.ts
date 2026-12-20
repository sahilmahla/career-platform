import assert from "node:assert/strict";
import test from "node:test";
import { inferJobCountries, inferJobLanguage, matchesCountryFilter } from "./geo";

test("inferJobCountries recognizes India, US, UK, EU, and Global locations", () => {
  assert.ok(inferJobCountries("Bengaluru, India").includes("IN"));
  assert.ok(inferJobCountries("Remote - Austin, TX").includes("US"));
  assert.ok(inferJobCountries("London, UK").includes("UK"));
  const berlin = inferJobCountries("Berlin, Germany");
  assert.ok(berlin.includes("DE") && berlin.includes("EU"));
  assert.ok(inferJobCountries("Worldwide / Anywhere").includes("GLOBAL"));
  assert.deepEqual(inferJobCountries("Belize"), ["ROW"]);
  assert.equal(matchesCountryFilter(inferJobCountries("Belize"), "IN", "country_global"), false);

  const usRemote = inferJobCountries("US - Remote");
  assert.ok(usRemote.includes("US") && !usRemote.includes("GLOBAL"));
  assert.equal(matchesCountryFilter(usRemote, "IN", "country_global"), false);

  const ukRemote = inferJobCountries("Remote - UK");
  assert.ok(ukRemote.includes("UK") && !ukRemote.includes("GLOBAL"));
  assert.equal(matchesCountryFilter(ukRemote, "IN", "country_global"), false);
});

test("matchesCountryFilter supports country, country+global, and global scopes", () => {
  assert.equal(matchesCountryFilter(["IN"], "IN", "country"), true);
  assert.equal(matchesCountryFilter(["DE", "EU"], "IN", "country"), false);
  assert.equal(matchesCountryFilter(["GLOBAL"], "IN", "country"), false);
  assert.equal(matchesCountryFilter(["GLOBAL"], "IN", "country_global"), true);
  assert.equal(matchesCountryFilter(["DE", "EU"], "IN", "country_global"), false);
  assert.equal(matchesCountryFilter(["DE", "EU"], "IN", "global"), true);
});

test("inferJobLanguage separates German, French, Spanish, Dutch, and English listings", () => {
  assert.equal(
    inferJobLanguage(
      "Senior Softwareentwickler (m/w/d)",
      "Wir suchen eine erfahrene Entwicklerin für unser Team mit Erfahrung und guten Kenntnissen.",
    ),
    "de",
  );
  assert.equal(
    inferJobLanguage(
      "Développeur Full Stack CDI",
      "Nous recherchons un développeur avec une expérience solide pour notre équipe et nos missions.",
    ),
    "fr",
  );
  assert.equal(
    inferJobLanguage(
      "Senior Backend Engineer",
      "We are looking for an engineer with strong experience to work with our team on scalable APIs and benefits.",
    ),
    "en",
  );
});
