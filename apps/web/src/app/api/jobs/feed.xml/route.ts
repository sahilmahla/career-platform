import { brand } from "@/config/brand";
import { isDatabaseConfigured, query } from "@/lib/db";

function escapeXml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export async function GET() {
  const base = brand.appUrl.replace(/\/+$/, "");
  let items: Array<{
    title: string;
    company: string;
    link: string;
    description: string;
    pubDate: string;
  }> = [];

  if (isDatabaseConfigured()) {
    try {
      const res = await query<{
        id: string;
        slug: string | null;
        title: string;
        company_name: string;
        location: string | null;
        work_mode: string | null;
        description_text: string;
        posted_at: Date | null;
      }>(
        `select id, slug, title, company_name, location, work_mode, description_text, posted_at
         from jobs
         where is_active = true and status = 'live' and source <> 'user_paste'
         order by (case when apply_mode = 'direct' then 0 else 1 end), posted_at desc nulls last
         limit 50`,
      );
      items = res.rows.map((r) => ({
        title: `${r.title} — ${r.company_name}`,
        company: r.company_name,
        link: `${base}/jobs/${r.slug || r.id}`,
        description: `${r.location ?? "Remote"} (${r.work_mode ?? "remote"}). ${r.description_text.slice(0, 280)}`,
        pubDate: (r.posted_at ?? new Date()).toUTCString(),
      }));
    } catch {
      items = [];
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(brand.name)} — Latest Jobs</title>
    <link>${escapeXml(base)}/jobs</link>
    <description>Direct-apply and verified partner roles from ${escapeXml(brand.name)}.</description>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items
  .map(
    (it) => `    <item>
      <title>${escapeXml(it.title)}</title>
      <link>${escapeXml(it.link)}</link>
      <guid isPermaLink="true">${escapeXml(it.link)}</guid>
      <description>${escapeXml(it.description)}</description>
      <pubDate>${escapeXml(it.pubDate)}</pubDate>
    </item>`,
  )
  .join("\n")}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600",
    },
  });
}
