import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { isDatabaseConfigured, query } from "./db";
import { createStorageProvider } from "./storage";

const scryptAsync = promisify(scrypt);
export const SESSION_COOKIE_NAME = "cp_session";
const SESSION_TTL_DAYS = 30;

export type UserPlan = "free" | "sprint_7d" | "pro_monthly" | "pass_90d";

export interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  plan: UserPlan;
  planExpiresAt: string | null;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexKey] = parts;
  if (!salt || !hexKey) return false;

  const expected = Buffer.from(hexKey, "hex");
  const actual = (await scryptAsync(password, salt, expected.length)) as Buffer;
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createSession(userId: string): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await query(
    `insert into sessions (user_id, token_hash, expires_at) values ($1, $2, $3)`,
    [userId, tokenHash, expiresAt.toISOString()],
  );

  return { rawToken, expiresAt };
}

export function sessionCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  if (!isDatabaseConfigured()) return null;

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const result = await query<{
    id: string;
    email: string;
    display_name: string | null;
    plan: UserPlan;
    plan_expires_at: Date | null;
  }>(
    `select u.id, u.email, u.display_name, u.plan, u.plan_expires_at
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()
     limit 1`,
    [tokenHash],
  );

  const row = result.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    plan: row.plan,
    planExpiresAt: row.plan_expires_at ? row.plan_expires_at.toISOString() : null,
  };
}

export async function deleteCurrentSession(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return;
  await query(`delete from sessions where token_hash = $1`, [hashSessionToken(rawToken)]);
}

export async function deleteUserAccount(userId: string): Promise<void> {
  // Remove stored resume files before cascading DB rows.
  const files = await query<{ storage_key: string | null }>(
    `select storage_key from resumes where user_id = $1 and storage_key is not null`,
    [userId],
  );
  const versionFiles = await query<{ pdf_storage_key: string | null }>(
    `select pdf_storage_key from resume_versions where user_id = $1 and pdf_storage_key is not null`,
    [userId],
  );

  const storage = createStorageProvider();
  for (const row of files.rows) {
    if (row.storage_key) {
      await storage.deleteObject(row.storage_key).catch(() => undefined);
    }
  }
  for (const row of versionFiles.rows) {
    if (row.pdf_storage_key) {
      await storage.deleteObject(row.pdf_storage_key).catch(() => undefined);
    }
  }

  await query(`delete from users where id = $1`, [userId]);
}
