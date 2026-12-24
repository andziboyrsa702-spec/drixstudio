import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/login", "/help", "/docs", "/legal/privacy", "/legal/terms", "/legal/cookies"],
      disallow: ["/api/", "/admin", "/settings", "/billing", "/team"]
    },
    sitemap: `${siteUrl}/sitemap.xml`
  };
}
