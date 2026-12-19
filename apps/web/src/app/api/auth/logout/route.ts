import { NextResponse } from "next/server";
import { deleteCurrentSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { handleRouteError } from "@/lib/http";

export async function POST() {
  try {
    await deleteCurrentSession();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
