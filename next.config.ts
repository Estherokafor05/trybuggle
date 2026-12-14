import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Lesson builder images are up to 1.5 MB, sent through a server action.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  // AI for Testers moved from its own early-access page into the Deep Dive.
  async redirects() {
    return [{ source: "/testers", destination: "/deep-dive#ai-for-testers", permanent: true }];
  },
  // Certificate PDFs embed the bundled Inter fonts (src/server/fonts).
  outputFileTracingIncludes: {
    "/api/me/certificates/**": ["src/server/fonts/**/*"],
    "/api/me/course-certificates/**": ["src/server/fonts/**/*"],
    "/verify/**": ["src/server/fonts/**/*"],
  },
};

export default nextConfig;
