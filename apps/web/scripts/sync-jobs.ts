import { syncJobsToDatabase } from "../src/modules/jobs/sync";

async function main() {
  if (!process.env.DATABASE_URL?.trim()) {
    console.error("Error: DATABASE_URL is required to sync jobs to PostgreSQL.");
    process.exit(1);
  }

  const summary = await syncJobsToDatabase(40);
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error("Job sync failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
