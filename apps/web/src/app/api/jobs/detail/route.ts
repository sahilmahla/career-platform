import { NextResponse } from "next/server";
import { extractJobKeywords } from "@/modules/ats/analyzer";
import { loadJobsSnapshot } from "@/modules/jobs/snapshot";
import { fetchAtsJobDetail } from "@/modules/jobs/sources/ats-boards";

export const maxDuration = 15;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const ref = searchParams.get("ref")?.trim() ?? "";
  const id = searchParams.get("id")?.trim() ?? "";

  if (!ref && !id) {
    return NextResponse.json({ error: { message: "Missing ref or id parameter" } }, { status: 400 });
  }

  try {
    if (ref) {
      const descriptionText = await fetchAtsJobDetail(ref);
      if (descriptionText) {
        return NextResponse.json(
          {
            descriptionText,
            extractedSkills: extractJobKeywords(descriptionText, 16),
          },
          {
            headers: {
              "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
            },
          },
        );
      }
    }

    if (id) {
      const snapshot = loadJobsSnapshot();
      const found = snapshot?.byId.get(id);
      if (found) {
        const text = found.descriptionText || found.descriptionSnippet;
        return NextResponse.json(
          {
            descriptionText: text,
            extractedSkills: found.extractedSkills,
          },
          {
            headers: {
              "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
            },
          },
        );
      }
      const liveFound = globalThis.__cpLiveJobsCache?.enriched?.find((j) => j.id === id);
      if (liveFound) {
        return NextResponse.json(
          {
            descriptionText: liveFound.descriptionText || liveFound.descriptionSnippet,
            extractedSkills: liveFound.extractedSkills,
          },
          {
            headers: {
              "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=86400",
            },
          },
        );
      }
    }

    return NextResponse.json(
      { error: { message: "Full description unavailable" } },
      { status: 404 },
    );
  } catch {
    return NextResponse.json(
      { error: { message: "Could not hydrate description right now" } },
      { status: 502 },
    );
  }
}
