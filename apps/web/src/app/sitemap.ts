import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { ROLE_SEO_GUIDES } from "@/data/roles";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = brand.appUrl.replace(/\/+$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/jobs`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/resume`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/tailor`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/interview`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/coach`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/salary-calculator`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/resume-examples`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/linkedin-audit`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/cover-letter`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/pricing`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/for-employers`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/employer/shortlist`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/employer/post-job`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const roleRoutes: MetadataRoute.Sitemap = ROLE_SEO_GUIDES.flatMap((role) => [
    {
      url: `${base}/ats-checker/${role.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${base}/resume-screening/${role.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ]);

  return [...staticRoutes, ...roleRoutes];
}
