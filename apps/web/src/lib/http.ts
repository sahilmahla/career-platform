import { NextResponse } from "next/server";
import { DatabaseNotConfiguredError } from "./db";

export function apiError(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function handleRouteError(error: unknown) {
  if (error instanceof DatabaseNotConfiguredError) {
    return apiError(
      "database_not_configured",
      "Database is not configured yet. Set DATABASE_URL and run migrations to enable accounts and saved data.",
      503,
    );
  }
  console.error("[api_error]", error instanceof Error ? error.message : "unknown");
  return apiError("internal_error", "Something went wrong. Please try again.", 500);
}
