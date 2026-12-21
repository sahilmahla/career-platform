import { inferWorkMode, sanitizeExternalUrl, stripHtml } from "../dedup";
import type { JobSource, NormalizedJob } from "./types";

/**
 * Verified public employer ATS board directories.
 * Every URL is a documented, zero-key public JSON endpoint published by the
 * employer directly for job boards — links go straight to the employer's
 * careers application page (zero middleman redirects).
 */
export interface AtsBoardEntry {
  slug: string;
  company: string;
  countryHint?: string;
  fetchIndiaSlice?: boolean;
}

export const GREENHOUSE_BOARDS: AtsBoardEntry[] = [
  { slug: "okta", company: "Okta" },
  { slug: "mongodb", company: "MongoDB" },
  { slug: "zscaler", company: "Zscaler" },
  { slug: "purestorage", company: "Pure Storage" },
  { slug: "databricks", company: "Databricks" },
  { slug: "stripe", company: "Stripe" },
  { slug: "rubrik", company: "Rubrik" },
  { slug: "coupang", company: "Coupang" },
  { slug: "highradius", company: "HighRadius", countryHint: "IN" },
  { slug: "inmobi", company: "InMobi", countryHint: "IN" },
  { slug: "zenoti", company: "Zenoti", countryHint: "IN" },
  { slug: "celonis", company: "Celonis" },
  { slug: "fivetran", company: "Fivetran" },
  { slug: "gitlab", company: "GitLab" },
  { slug: "toast", company: "Toast" },
  { slug: "commvault", company: "Commvault" },
  { slug: "elastic", company: "Elastic" },
  { slug: "twilio", company: "Twilio" },
  { slug: "sumologic", company: "Sumo Logic" },
  { slug: "groww", company: "Groww", countryHint: "IN" },
  { slug: "newrelic", company: "New Relic" },
  { slug: "datadog", company: "Datadog" },
  { slug: "anthropic", company: "Anthropic" },
  { slug: "airbnb", company: "Airbnb" },
  { slug: "druva", company: "Druva", countryHint: "IN" },
  { slug: "flexport", company: "Flexport" },
  { slug: "singlestore", company: "SingleStore" },
  { slug: "braze", company: "Braze" },
  { slug: "samsara", company: "Samsara" },
  { slug: "yugabyte", company: "Yugabyte" },
  { slug: "coinbase", company: "Coinbase" },
  { slug: "cloudflare", company: "Cloudflare" },
  { slug: "mixpanel", company: "Mixpanel" },
  { slug: "starburst", company: "Starburst" },
  { slug: "project44", company: "project44" },
  { slug: "neo4j", company: "Neo4j" },
  { slug: "launchdarkly", company: "LaunchDarkly" },
  { slug: "figma", company: "Figma" },
  { slug: "brex", company: "Brex" },
  { slug: "affirm", company: "Affirm" },
  { slug: "robinhood", company: "Robinhood" },
  { slug: "reddit", company: "Reddit" },
  { slug: "intercom", company: "Intercom" },
  { slug: "scaleai", company: "Scale AI" },
  { slug: "lyft", company: "Lyft" },
  { slug: "pinterest", company: "Pinterest" },
  { slug: "adyen", company: "Adyen" },
  { slug: "chime", company: "Chime" },
  { slug: "contentful", company: "Contentful" },
  { slug: "n26", company: "N26" },
  { slug: "spacex", company: "SpaceX" },
  { slug: "lucidmotors", company: "Lucid Motors" },
  { slug: "verkada", company: "Verkada" },
  { slug: "qualtrics", company: "Qualtrics" },
  { slug: "block", company: "Block" },
  { slug: "asana", company: "Asana" },
  { slug: "grafanalabs", company: "Grafana Labs" },
  { slug: "gusto", company: "Gusto" },
  { slug: "instacart", company: "Instacart" },
  { slug: "vercel", company: "Vercel" },
  { slug: "dropbox", company: "Dropbox" },
  { slug: "duolingo", company: "Duolingo" },
  { slug: "fastly", company: "Fastly" },
  { slug: "sofi", company: "SoFi" },
  { slug: "carta", company: "Carta" },
  { slug: "andurilindustries", company: "Anduril" },
  { slug: "rocketlab", company: "Rocket Lab" },
  { slug: "doordashusa", company: "DoorDash" },
  { slug: "coreweave", company: "CoreWeave" },
  { slug: "canonical", company: "Canonical" },
  { slug: "waymo", company: "Waymo" },
  { slug: "roblox", company: "Roblox" },
  { slug: "riotgames", company: "Riot Games" },
  { slug: "klaviyo", company: "Klaviyo" },
  { slug: "epicgames", company: "Epic Games" },
  { slug: "nuro", company: "Nuro" },
  { slug: "smartsheet", company: "Smartsheet" },
  { slug: "ziprecruiter", company: "ZipRecruiter" },
  { slug: "twitch", company: "Twitch" },
  { slug: "pagerduty", company: "PagerDuty" },
  { slug: "hubspotjobs", company: "HubSpot" },
  { slug: "discord", company: "Discord" },
  { slug: "squarespace", company: "Squarespace" },
  { slug: "airtable", company: "Airtable" },
];

export const LEVER_BOARDS: AtsBoardEntry[] = [
  { slug: "paytm", company: "Paytm", countryHint: "IN" },
  { slug: "meesho", company: "Meesho", countryHint: "IN" },
  { slug: "cred", company: "CRED", countryHint: "IN" },
  { slug: "zeta", company: "Zeta", countryHint: "IN" },
  { slug: "mindtickle", company: "Mindtickle", countryHint: "IN" },
  { slug: "acceldata", company: "Acceldata", countryHint: "IN" },
  { slug: "fampay", company: "FamPay", countryHint: "IN" },
  { slug: "pocketfm", company: "Pocket FM", countryHint: "IN" },
  { slug: "palantir", company: "Palantir" },
  { slug: "ro", company: "Ro" },
  { slug: "hevo", company: "Hevo Data" },
];

export const ASHBY_BOARDS: AtsBoardEntry[] = [
  { slug: "openai", company: "OpenAI" },
  { slug: "harvey", company: "Harvey" },
  { slug: "cognition", company: "Cognition" },
  { slug: "notion", company: "Notion" },
  { slug: "ramp", company: "Ramp" },
  { slug: "plane", company: "Plane", countryHint: "IN" },
  { slug: "cohere", company: "Cohere" },
  { slug: "langchain", company: "LangChain" },
  { slug: "mercor", company: "Mercor" },
  { slug: "elevenlabs", company: "ElevenLabs" },
  { slug: "supabase", company: "Supabase" },
  { slug: "modal", company: "Modal" },
  { slug: "writer", company: "Writer" },
  { slug: "linear", company: "Linear" },
  { slug: "perplexity", company: "Perplexity" },
];

export const SMARTRECRUITERS_BOARDS: AtsBoardEntry[] = [
  { slug: "BoschGroup", company: "Bosch", fetchIndiaSlice: true },
  { slug: "Eurofins", company: "Eurofins", fetchIndiaSlice: true },
  { slug: "NielsenIQ", company: "NielsenIQ", fetchIndiaSlice: true },
  { slug: "Sutherland", company: "Sutherland", fetchIndiaSlice: true },
  { slug: "Experian", company: "Experian", fetchIndiaSlice: true },
  { slug: "Freshworks", company: "Freshworks", fetchIndiaSlice: true },
  { slug: "AveryDennison", company: "Avery Dennison", fetchIndiaSlice: true },
  { slug: "Continental", company: "Continental", fetchIndiaSlice: true },
  { slug: "WesternDigital", company: "Western Digital", fetchIndiaSlice: true },
];

const UA = "ProofFit-JobIndex/1.0 (+https://prooffit.vercel.app)";

async function runPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = new Array(items.length);
  let cursor = 0;
  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      try {
        results[idx] = { status: "fulfilled", value: await worker(items[idx]!) };
      } catch (reason) {
        results[idx] = { status: "rejected", reason };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => next()));
  return results;
}

interface GreenhouseResponse {
  jobs?: Array<{
    id: number;
    title?: string;
    absolute_url?: string;
    updated_at?: string;
    first_published?: string;
    location?: { name?: string };
    departments?: Array<{ name?: string }>;
  }>;
}

export class GreenhouseSource implements JobSource {
  readonly name = "greenhouse" as const;

  async fetchJobs(limit = 35_000): Promise<NormalizedJob[]> {
    const settled = await runPool(GREENHOUSE_BOARDS, 18, async (board) => {
      const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${board.slug}/jobs`, {
        headers: { Accept: "application/json", "User-Agent": UA },
        signal: AbortSignal.timeout(8_000),
        next: { revalidate: 1800 },
      });
      if (!res.ok) throw new Error(`GH ${board.slug} HTTP ${res.status}`);
      const payload = (await res.json()) as GreenhouseResponse;
      const out: NormalizedJob[] = [];
      for (const j of payload.jobs ?? []) {
        const safeUrl = sanitizeExternalUrl(j.absolute_url ?? "");
        const title = (j.title ?? "").trim();
        if (!safeUrl || !title) continue;
        const location = (j.location?.name ?? "").trim() || null;
        const dept = j.departments?.map((d) => d.name).filter(Boolean).join(", ") || "";
        const postedRaw = j.updated_at || j.first_published;
        const postedAt = postedRaw ? new Date(postedRaw) : null;
        out.push({
          source: "greenhouse",
          sourceJobId: `gh-${board.slug}-${j.id}`,
          sourceUrl: safeUrl,
          sourceAttribution: `Direct · ${board.company}`,
          allowPublicIndex: false,
          companyName: board.company,
          title,
          location,
          countryCode: board.countryHint ?? null,
          workMode: inferWorkMode(location),
          employmentType: null,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionText: dept
            ? `${board.company} is hiring a ${title}${location ? ` (${location})` : ""} in ${dept}. Click to load the full job description directly from ${board.company}'s careers portal.`
            : `${board.company} is hiring a ${title}${location ? ` (${location})` : ""}. Click to load the full job description directly from ${board.company}'s careers portal.`,
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          expiresAt: null,
          detailRef: `gh:${board.slug}:${j.id}`,
        });
      }
      return out;
    });

    const jobs: NormalizedJob[] = [];
    for (const s of settled) {
      if (s.status === "fulfilled") jobs.push(...s.value);
    }
    if (jobs.length === 0) throw new Error("Greenhouse returned zero jobs");
    return jobs.slice(0, limit);
  }
}

interface LeverPosting {
  id: string;
  text?: string;
  hostedUrl?: string;
  createdAt?: number;
  descriptionPlain?: string;
  categories?: {
    location?: string;
    team?: string;
    commitment?: string;
  };
  workplaceType?: string;
}

export class LeverSource implements JobSource {
  readonly name = "lever" as const;

  async fetchJobs(limit = 2_000): Promise<NormalizedJob[]> {
    const settled = await runPool(LEVER_BOARDS, 6, async (board) => {
      const res = await fetch(`https://api.lever.co/v0/postings/${board.slug}?mode=json`, {
        headers: { Accept: "application/json", "User-Agent": UA },
        signal: AbortSignal.timeout(9_000),
        next: { revalidate: 1800 },
      });
      if (!res.ok) throw new Error(`Lever ${board.slug} HTTP ${res.status}`);
      const rows = (await res.json()) as LeverPosting[];
      const out: NormalizedJob[] = [];
      for (const j of Array.isArray(rows) ? rows : []) {
        const safeUrl = sanitizeExternalUrl(j.hostedUrl ?? "");
        const title = (j.text ?? "").trim();
        if (!safeUrl || !title) continue;
        const location = (j.categories?.location ?? "").trim() || null;
        const wp = (j.workplaceType ?? "").toLowerCase();
        const workMode = wp.includes("remote")
          ? "remote"
          : wp.includes("hybrid")
            ? "hybrid"
            : wp.includes("on")
              ? "onsite"
              : inferWorkMode(location);
        const rawDesc = (j.descriptionPlain ?? "").trim();
        const desc =
          rawDesc.length > 0
            ? rawDesc.slice(0, 4500)
            : `${board.company} is hiring a ${title}${location ? ` (${location})` : ""}.`;
        out.push({
          source: "lever",
          sourceJobId: `lv-${board.slug}-${j.id}`,
          sourceUrl: safeUrl,
          sourceAttribution: `Direct · ${board.company}`,
          allowPublicIndex: false,
          companyName: board.company,
          title,
          location,
          countryCode: board.countryHint ?? null,
          workMode,
          employmentType: j.categories?.commitment ?? null,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionText: desc,
          postedAt: j.createdAt ? new Date(j.createdAt) : null,
          expiresAt: null,
        });
      }
      return out;
    });

    const jobs: NormalizedJob[] = [];
    for (const s of settled) {
      if (s.status === "fulfilled") jobs.push(...s.value);
    }
    if (jobs.length === 0) throw new Error("Lever returned zero jobs");
    return jobs.slice(0, limit);
  }
}

interface AshbyResponse {
  jobs?: Array<{
    id: string;
    title?: string;
    location?: string;
    jobUrl?: string;
    publishedAt?: string;
    isRemote?: boolean;
    workplaceType?: string;
    department?: string;
    employmentType?: string;
    descriptionPlain?: string;
  }>;
}

export class AshbySource implements JobSource {
  readonly name = "ashby" as const;

  async fetchJobs(limit = 5_000): Promise<NormalizedJob[]> {
    const settled = await runPool(ASHBY_BOARDS, 10, async (board) => {
      const res = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${board.slug}`, {
        headers: { Accept: "application/json", "User-Agent": UA },
        signal: AbortSignal.timeout(9_000),
        next: { revalidate: 1800 },
      });
      if (!res.ok) throw new Error(`Ashby ${board.slug} HTTP ${res.status}`);
      const payload = (await res.json()) as AshbyResponse;
      const out: NormalizedJob[] = [];
      for (const j of payload.jobs ?? []) {
        const safeUrl = sanitizeExternalUrl(j.jobUrl ?? "");
        const title = (j.title ?? "").trim();
        if (!safeUrl || !title) continue;
        const location = (j.location ?? "").trim() || null;
        const wp = (j.workplaceType ?? "").toLowerCase();
        const workMode = j.isRemote || wp.includes("remote")
          ? "remote"
          : wp.includes("hybrid")
            ? "hybrid"
            : inferWorkMode(location);
        const postedAt = j.publishedAt ? new Date(j.publishedAt) : null;
        const desc = (j.descriptionPlain ?? "").trim().slice(0, 4000);
        out.push({
          source: "ashby",
          sourceJobId: `as-${board.slug}-${j.id}`,
          sourceUrl: safeUrl,
          sourceAttribution: `Direct · ${board.company}`,
          allowPublicIndex: false,
          companyName: board.company,
          title,
          location,
          countryCode: board.countryHint ?? null,
          workMode,
          employmentType: j.employmentType ?? null,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionText:
            desc || `${board.company} is hiring a ${title}${location ? ` (${location})` : ""}.`,
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          expiresAt: null,
        });
      }
      return out;
    });

    const jobs: NormalizedJob[] = [];
    for (const s of settled) {
      if (s.status === "fulfilled") jobs.push(...s.value);
    }
    if (jobs.length === 0) throw new Error("Ashby returned zero jobs");
    return jobs.slice(0, limit);
  }
}

interface SmartRecruitersResponse {
  totalFound?: number;
  content?: Array<{
    id: string;
    name?: string;
    ref?: string;
    releasedDate?: string;
    department?: { label?: string };
    typeOfEmployment?: { label?: string };
    location?: {
      city?: string;
      region?: string;
      country?: string;
      remote?: boolean;
      hybrid?: boolean;
    };
  }>;
}

export class SmartRecruitersSource implements JobSource {
  readonly name = "smartrecruiters" as const;

  async fetchJobs(limit = 12_000): Promise<NormalizedJob[]> {
    const tasks: Array<{ slug: string; company: string; country?: string; offset: number }> = [];
    for (const board of SMARTRECRUITERS_BOARDS) {
      // Pull broad global slices for large MNCs plus complete India slices.
      const globalOffsets =
        board.slug === "BoschGroup"
          ? [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400]
          : board.slug === "Eurofins"
            ? [0, 100, 200, 300, 400, 500, 600, 700, 800, 900]
            : ["Sutherland", "NielsenIQ", "AveryDennison", "Experian", "WesternDigital"].includes(board.slug)
              ? [0, 100, 200, 300]
              : [0];
      for (const offset of globalOffsets) {
        tasks.push({ slug: board.slug, company: board.company, offset });
      }
      if (board.fetchIndiaSlice) {
        const indiaOffsets =
          board.slug === "BoschGroup"
            ? [0, 100, 200, 300, 400, 500, 600]
            : board.slug === "Eurofins"
              ? [0, 100, 200, 300]
              : [0];
        for (const offset of indiaOffsets) {
          tasks.push({ slug: board.slug, company: board.company, country: "in", offset });
        }
      }
    }

    const seen = new Set<string>();
    const settled = await runPool(tasks, 10, async (t) => {
      const qs = new URLSearchParams({ limit: "100", offset: String(t.offset) });
      if (t.country) qs.set("country", t.country);
      const res = await fetch(
        `https://api.smartrecruiters.com/v1/companies/${t.slug}/postings?${qs.toString()}`,
        {
          headers: { Accept: "application/json", "User-Agent": UA },
          signal: AbortSignal.timeout(8_000),
          next: { revalidate: 1800 },
        },
      );
      if (!res.ok) throw new Error(`SR ${t.slug} HTTP ${res.status}`);
      const payload = (await res.json()) as SmartRecruitersResponse;
      const out: NormalizedJob[] = [];
      for (const j of payload.content ?? []) {
        const title = (j.name ?? "").trim();
        if (!j.id || !title) continue;
        const locParts = [j.location?.city, j.location?.region, j.location?.country?.toUpperCase()]
          .filter(Boolean)
          .join(", ");
        const cc = j.location?.country?.toUpperCase() || t.country?.toUpperCase() || null;
        const safeUrl = sanitizeExternalUrl(
          `https://jobs.smartrecruiters.com/${t.slug}/${j.id}`,
        );
        if (!safeUrl) continue;
        const postedAt = j.releasedDate ? new Date(j.releasedDate) : null;
        const dept = j.department?.label || "";
        const workMode = j.location?.remote
          ? "remote"
          : j.location?.hybrid
            ? "hybrid"
            : inferWorkMode(locParts);
        out.push({
          source: "smartrecruiters",
          sourceJobId: `sr-${t.slug}-${j.id}`,
          sourceUrl: safeUrl,
          sourceAttribution: `Direct · ${t.company}`,
          allowPublicIndex: false,
          companyName: t.company,
          title,
          location: locParts || (cc === "IN" ? "India" : null),
          countryCode: cc === "GB" ? "UK" : cc,
          workMode,
          employmentType: j.typeOfEmployment?.label ?? null,
          salaryMin: null,
          salaryMax: null,
          salaryCurrency: null,
          descriptionText: dept
            ? `${t.company} is hiring a ${title}${locParts ? ` in ${locParts}` : ""} (${dept}). Open to load the complete role description directly from ${t.company}.`
            : `${t.company} is hiring a ${title}${locParts ? ` in ${locParts}` : ""}. Open to load the complete role description directly from ${t.company}.`,
          postedAt: postedAt && !Number.isNaN(postedAt.getTime()) ? postedAt : null,
          expiresAt: null,
          detailRef: `sr:${t.slug}:${j.id}`,
        });
      }
      return out;
    });

    const jobs: NormalizedJob[] = [];
    for (const s of settled) {
      if (s.status !== "fulfilled") continue;
      for (const j of s.value) {
        if (j.sourceJobId && seen.has(j.sourceJobId)) continue;
        if (j.sourceJobId) seen.add(j.sourceJobId);
        jobs.push(j);
      }
    }
    if (jobs.length === 0) throw new Error("SmartRecruiters returned zero jobs");
    return jobs.slice(0, limit);
  }
}

/**
 * Safe allowlisted lazy full-description loader for Greenhouse & SmartRecruiters.
 * Prevents SSRF by validating slugs strictly against our verified catalog.
 */
export async function fetchAtsJobDetail(detailRef: string): Promise<string | null> {
  const parts = detailRef.split(":");
  if (parts.length !== 3) return null;
  const [kind, slug, id] = parts;
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return null;

  if (kind === "gh") {
    if (!GREENHOUSE_BOARDS.some((b) => b.slug === slug)) return null;
    const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs/${id}`, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(7_000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { content?: string };
    return data.content ? stripHtml(data.content) : null;
  }

  if (kind === "sr") {
    if (!SMARTRECRUITERS_BOARDS.some((b) => b.slug === slug)) return null;
    const res = await fetch(`https://api.smartrecruiters.com/v1/companies/${slug}/postings/${id}`, {
      headers: { Accept: "application/json", "User-Agent": UA },
      signal: AbortSignal.timeout(7_000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      jobAd?: {
        sections?: {
          companyDescription?: { text?: string };
          jobDescription?: { text?: string };
          qualifications?: { text?: string };
          additionalInformation?: { text?: string };
        };
      };
    };
    const sec = data.jobAd?.sections;
    if (!sec) return null;
    const blocks = [
      sec.jobDescription?.text,
      sec.qualifications?.text,
      sec.additionalInformation?.text,
    ]
      .filter((x): x is string => Boolean(x && x.trim().length > 0))
      .map((x) => stripHtml(x));
    return blocks.length > 0 ? blocks.join("\n\n") : null;
  }

  return null;
}
