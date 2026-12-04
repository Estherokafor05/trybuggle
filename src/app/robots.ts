import type { MetadataRoute } from "next";
import { LIVE_ORIGIN } from "@/lib/site-hosts";

// Search engines may list the public pages of the live site, never private
// pages, and nothing at all on test sites.
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV !== "production") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/account", "/dashboard", "/org/", "/support/requests", "/learn/"],
    },
    sitemap: `${LIVE_ORIGIN}/sitemap.xml`,
    host: LIVE_ORIGIN,
  };
}
