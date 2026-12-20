import { NextResponse } from "next/server";
import { extractJobKeywords } from "@/modules/ats/analyzer";
import { fetchAtsJobDetail } from "@/modules/jobs/sources/ats-boards";

export const maxDuration = 15;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get("ref")?.trim() ?? "";
  if (!ref) {
    return NextResponse.json({ error: { message: "Missing ref parameter" } }, { status: 400 });
  }

  try {
    const descriptionText = await fetchAtsJobDetail(ref);
    if (!descriptionText) {
      return NextResponse.json(
        { error: { message: "Full description unavailable from source board" } },
        { status: 404 },
      );
    }
    return NextResponse.json(
      {
        descriptionText,
        extractedSkills: extractJobKeywords(descriptionText, 18),
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: { message: "Could not hydrate description right now" } },
      { status: 502 },
    );
  }
}
