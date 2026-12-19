import { Pool, type QueryResult, type QueryResultRow } from "pg";

declare global {
  var __careerPlatformPool: Pool | undefined;
}

export interface DatabaseHealth {
  configured: boolean;
  driver: "postgres";
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDatabaseHealth(): DatabaseHealth {
  return {
    configured: isDatabaseConfigured(),
    driver: "postgres",
  };
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not configured.");
    this.name = "DatabaseNotConfiguredError";
  }
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new DatabaseNotConfiguredError();
  }

  if (!globalThis.__careerPlatformPool) {
    globalThis.__careerPlatformPool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }

  return globalThis.__careerPlatformPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}
