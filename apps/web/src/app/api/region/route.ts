import { NextResponse } from "next/server";
import { regionFromCountryCode, regionFromLocale, type RegionCode } from "@/lib/regions";

export const runtime = "nodejs";

/**
 * Automatically detects the visitor's pricing region from CDN/proxy geo headers
 * or Accept-Language with zero manual dropdown required.
 */
export async function GET(request: Request) {
  const headers = request.headers;
  const country =
    headers.get("cf-ipcountry") ??
    headers.get("x-vercel-ip-country") ??
    headers.get("x-country-code") ??
    headers.get("cloudfront-viewer-country");

  const fromGeo = regionFromCountryCode(country);
  if (fromGeo) {
    return NextResponse.json({ region: fromGeo, source: "geo-header" });
  }

  const acceptLang = headers.get("accept-language") ?? "";
  for (const part of acceptLang.split(",")) {
    const tag = part.split(";")[0]?.trim();
    const mapped = regionFromLocale(tag);
    if (mapped) {
      return NextResponse.json({ region: mapped, source: "accept-language" });
    }
  }

  return NextResponse.json<{ region: RegionCode; source: "default" }>({
    region: "US",
    source: "default",
  });
}
