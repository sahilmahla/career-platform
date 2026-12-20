import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  const base = brand.appUrl.replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/admin", "/employer/", "/settings", "/tracker"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
