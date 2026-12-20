import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSession,
  SESSION_COOKIE_NAME,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";
import { query } from "@/lib/db";
import { apiError, handleRouteError } from "@/lib/http";
import { checkRateLimit, clientIpFromHeaders } from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  const rl = checkRateLimit(`login:${clientIpFromHeaders(request.headers)}`, 12, 60_000);
  if (!rl.allowed) {
    return apiError("rate_limited", "Too many sign-in attempts. Please wait a minute.", 429);
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("invalid_json", "Request body must be valid JSON.", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("validation_error", parsed.error.issues[0]?.message ?? "Invalid input.", 400);
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const result = await query<{
      id: string;
      email: string;
      display_name: string | null;
      password_hash: string | null;
      plan: string;
    }>(
      `select id, email, display_name, password_hash, plan from users where email = $1 limit 1`,
      [email],
    );

    const user = result.rows[0];
    if (!user || !user.password_hash) {
      return apiError("invalid_credentials", "Invalid email or password.", 401);
    }

    const valid = await verifyPassword(parsed.data.password, user.password_hash);
    if (!valid) {
      return apiError("invalid_credentials", "Invalid email or password.", 401);
    }

    const { rawToken, expiresAt } = await createSession(user.id);
    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        plan: user.plan,
      },
    });
    response.cookies.set(SESSION_COOKIE_NAME, rawToken, sessionCookieOptions(expiresAt));
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
