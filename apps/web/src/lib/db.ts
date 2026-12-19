/**
 * Vendor-portable database boundary.
 * Only standard PostgreSQL via DATABASE_URL (local Docker, Neon, Supabase, RDS, or Oracle VM).
 */
export interface DatabaseHealth {
  configured: boolean;
  driver: "postgres";
}

export function getDatabaseHealth(): DatabaseHealth {
  return {
    configured: Boolean(process.env.DATABASE_URL),
    driver: "postgres",
  };
}
