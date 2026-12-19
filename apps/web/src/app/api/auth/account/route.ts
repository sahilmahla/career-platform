import { NextResponse } from "next/server";
import { deleteUserAccount, getCurrentUser, SESSION_COOKIE_NAME } from "@/lib/auth";
import { apiError, handleRouteError } from "@/lib/http";

export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return apiError("unauthorized", "Sign in required.", 401);
    }

    await deleteUserAccount(user.id);
    const response = NextResponse.json({ deleted: true });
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
