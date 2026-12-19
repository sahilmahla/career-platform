import { NextResponse } from "next/server";
import { brand } from "@/config/brand";
import { getDatabaseHealth } from "@/lib/db";
import { getServerEnv } from "@/lib/env";

export async function GET() {
  const env = getServerEnv();
  const db = getDatabaseHealth();

  return NextResponse.json({
    status: "ok",
    app: brand.name,
    version: brand.version,
    dbConfigured: db.configured,
    storageBackend: env.STORAGE_BACKEND,
    aiMode: env.AI_PROVIDER,
    timestamp: new Date().toISOString(),
  });
}
