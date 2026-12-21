/**
 * Build-time job index snapshot generator.
 * Fetches all verified public ATS boards & feeds ONCE during Vercel build
 * (instead of forcing cold serverless lambdas to wait 15–20 seconds per user),
 * and writes a compact gzipped snapshot to .cache/jobs-snapshot.json.gz.
 *
 * Gracefully exits 0 if external feeds are temporarily unavailable so builds
 * never fail; /api/jobs seamlessly falls back to live fetch.
 */
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { inferJobCountries, inferJobLanguage } from "../src/modules/jobs/geo";
import { classifyJobCategory, computeJobQuality } from "../src/modules/jobs/quality";
import { fetchFromEnabledSources } from "../src/modules/jobs/sync";

const DIRECT_ATS = new Set(["direct", "greenhouse", "lever", "ashby", "smartrecruiters"]);

async function main() {
  const t0 = Date.now();
  const outDir = path.join(process.cwd(), ".cache");
  const outFile = path.join(outDir, "jobs-snapshot.json.gz");

  console.log("[jobs-snapshot] Fetching verified public ATS boards and remote feeds...");
  const { jobs, sources } = await fetchFromEnabledSources(35_000);

  if (jobs.length < 500) {
    console.warn(`[jobs-snapshot] Only fetched ${jobs.length} jobs; skipping snapshot write so live fallback stays active.`);
    return;
  }

  const rows = jobs.map((j) => {
    const postedAt = j.postedAt ? j.postedAt.toISOString() : null;
    const isDirect = DIRECT_ATS.has(j.source);
    const quality = computeJobQuality({
      applyMode: isDirect ? "direct" : "external",
      salaryMin: j.salaryMin,
      salaryMax: j.salaryMax,
      descriptionText: j.descriptionText,
      postedAt,
    });
    const countries = inferJobCountries(j.location, j.countryCode);
    const language = inferJobLanguage(j.title, j.descriptionText);
    const category = classifyJobCategory(j.title, j.descriptionText);

    return {
      i: j.dedupHash.slice(0, 16),
      d: isDirect ? 1 : 0,
      s: j.source,
      u: j.sourceUrl,
      a: j.sourceAttribution,
      c: j.companyName,
      t: j.title,
      cat: category,
      l: j.location,
      cc: countries,
      lg: language,
      w: j.workMode,
      smin: j.salaryMin,
      smax: j.salaryMax,
      scur: j.salaryCurrency,
      sk: j.extractedSkills.slice(0, 10),
      sn: j.descriptionText.slice(0, 220),
      // Omit full text for lazy-hydrated ATS roles to keep snapshot compact (~2–3 MB gz).
      dt: j.detailRef ? "" : j.descriptionText.slice(0, 1400),
      dr: j.detailRef ?? null,
      p: postedAt,
      qs: quality.qualityScore,
      fb: quality.freshnessBadge,
    };
  });

  const payload = {
    v: 1,
    generatedAt: new Date().toISOString(),
    sources,
    rows,
  };

  const json = JSON.stringify(payload);
  const gz = gzipSync(Buffer.from(json), { level: 6 });

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(outFile, gz);

  const indiaCount = rows.filter((r) => r.cc.includes("IN")).length;
  const directCount = rows.filter((r) => r.d === 1).length;
  console.log(
    `[jobs-snapshot] Wrote ${rows.length} jobs (${indiaCount} India, ${directCount} direct) ` +
      `in ${((Date.now() - t0) / 1000).toFixed(1)}s — ` +
      `${(json.length / 1024 / 1024).toFixed(1)} MB raw / ${(gz.length / 1024 / 1024).toFixed(2)} MB gz`,
  );
}

main().catch((err) => {
  console.warn("[jobs-snapshot] Non-fatal build error:", err instanceof Error ? err.message : err);
  process.exit(0);
});
