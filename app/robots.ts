import type { MetadataRoute } from "next";

const site = process.env.SITE_URL ?? "https://www.wearenifa.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/preview"] }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
