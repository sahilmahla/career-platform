import { inferWorkMode, sanitizeExternalUrl, stripHtml } from "../dedup";
import type { JobSource, NormalizedJob } from "./types";

interface UsaJobsItem {
  MatchedObjectId?: string;
  MatchedObjectDescriptor?: {
    PositionTitle?: string;
    OrganizationName?: string;
    PositionURI?: string;
    PositionLocationDisplay?: string;
    PublicationStartDate?: string;
    ApplicationCloseDate?: string;
    UserArea?: {
      Details?: {
        JobSummary?: string;
        MajorDuties?: string[];
      };
    };
    PositionRemuneration?: Array<{
      MinimumRange?: string;
      MaximumRange?: string;
    }>;
  };
}

/**
 * USAJOBS public federal API adapter (commercial use explicitly permitted by OPM).
 * Requires USAJOBS_API_KEY and USAJOBS_USER_AGENT (registered email).
 */
export class UsaJobsSource implements JobSource {
  readonly name = "usajobs" as const;

  isConfigured(): boolean {
    return Boolean(process.env.USAJOBS_API_KEY?.trim() && process.env.USAJOBS_USER_AGENT?.trim());
  }

  async fetchJobs(limit = 25): Promise<NormalizedJob[]> {
    const apiKey = process.env.USAJOBS_API_KEY?.trim();
    const userAgent = process.env.USAJOBS_USER_AGENT?.trim();
    if (!apiKey || !userAgent) return [];

    const url = `https://data.usajobs.gov/api/Search?ResultsPerPage=${Math.min(Math.max(limit, 1), 100)}`;
    const response = await fetch(url, {
      headers: {
        "Authorization-Key": apiKey,
        "User-Agent": userAgent,
        Host: "data.usajobs.gov",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      throw new Error(`USAJOBS fetch failed with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      SearchResult?: { SearchResultItems?: UsaJobsItem[] };
    };

    const items = payload.SearchResult?.SearchResultItems ?? [];
    return items.flatMap((item): NormalizedJob[] => {
      const desc = item.MatchedObjectDescriptor;
      if (!desc?.PositionTitle || !desc.OrganizationName || !desc.PositionURI) return [];
      const safeUrl = sanitizeExternalUrl(desc.PositionURI);
      if (!safeUrl) return [];

      const pay = desc.PositionRemuneration?.[0];
      const min = pay?.MinimumRange ? Math.round(Number(pay.MinimumRange)) : null;
      const max = pay?.MaximumRange ? Math.round(Number(pay.MaximumRange)) : null;
      const details = [desc.UserArea?.Details?.JobSummary ?? "", ...(desc.UserArea?.Details?.MajorDuties ?? [])]
        .filter(Boolean)
        .join("\n\n");

      return [
        {
          source: "usajobs",
          sourceJobId: item.MatchedObjectId ?? null,
          sourceUrl: safeUrl,
          sourceAttribution: "USAJOBS (U.S. Federal)",
          allowPublicIndex: true,
          companyName: desc.OrganizationName.trim(),
          title: desc.PositionTitle.trim(),
          location: desc.PositionLocationDisplay || "United States",
          countryCode: "US",
          workMode: inferWorkMode(desc.PositionLocationDisplay ?? null),
          employmentType: "full_time",
          salaryMin: min && Number.isFinite(min) ? min : null,
          salaryMax: max && Number.isFinite(max) ? max : null,
          salaryCurrency: min || max ? "USD" : null,
          descriptionText: stripHtml(details),
          postedAt: desc.PublicationStartDate ? new Date(desc.PublicationStartDate) : null,
          expiresAt: desc.ApplicationCloseDate ? new Date(desc.ApplicationCloseDate) : null,
        },
      ];
    });
  }
}
