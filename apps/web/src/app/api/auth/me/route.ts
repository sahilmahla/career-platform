import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const user = await getCurrentUser();
    return NextResponse.json({
      dbConfigured: isDatabaseConfigured(),
      user,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
