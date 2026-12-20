import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSession,
  hashPassword,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
} from "@/lib/auth";
import { query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";

const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(255),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  displayName: z.string().trim().min(1).max(80).optional(),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(`register:${clientIpFromHeaders(request.headers)}`, 8, 60_000);
  if (!rl.allowed) {
    return apiError("rate_limited", "Too many registration attempts. Please wait a minute.", 429);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("invalid_json", "Request body must be valid JSON.", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const existing = await query(`select id from users where email = $1 limit 1`, [email]);
    if (existing.rowCount && existing.rowCount > 0) {
      return apiError("email_in_use", "An account with that email already exists.", 409);
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await query<{
      id: string;
      email: string;
      display_name: string | null;
      plan: string;
    }>(
      `insert into users (email, display_name, password_hash)
       values ($1, $2, $3)
       returning id, email, display_name, plan`,
      [email, parsed.data.displayName ?? null, passwordHash],
    );

    const user = created.rows[0];
    if (!user) {
      return apiError("internal_error", "Could not create account.", 500);
    }

    const { rawToken, expiresAt } = await createSession(user.id);
    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
          plan: user.plan,
        },
      },
      { status: 201 },
    );
    response.cookies.set(SESSION_COOKIE_NAME, rawToken, sessionCookieOptions(expiresAt));
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
