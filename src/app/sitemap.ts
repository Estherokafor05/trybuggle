import type { MetadataRoute } from "next";
import { modules } from "@course";
import { ORGANISATIONS_OPEN } from "@/lib/features";
import { LIVE_ORIGIN } from "@/lib/site-hosts";

// The public pages search engines should know about.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/", "/welcome", "/curriculum", "/deep-dive", "/pricing", "/gift", ...(ORGANISATIONS_OPEN ? ["/organisations"] : []), "/forum", "/leaderboard", "/support", "/verify", "/privacy", "/terms", "/testers"];
  return [
    ...pages.map((path) => ({ url: `${LIVE_ORIGIN}${path === "/" ? "" : path}`, changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.7 })),
    ...modules.map((m) => ({ url: `${LIVE_ORIGIN}/modules/${m.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
