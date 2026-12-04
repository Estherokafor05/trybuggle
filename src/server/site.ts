// The address of this site, for links that leave it (certificate verification,
// LinkedIn, emails). SITE_URL, when set, always wins.
import { headers } from "next/headers";
import { originFor } from "@/lib/site-hosts";

export async function siteOrigin() {
  if (process.env.SITE_URL) return originFor(null);
  const list = await headers();
  return originFor(list.get("x-forwarded-host") ?? list.get("host"));
}

export const verifyPath = (code: string) => `/verify/${encodeURIComponent(code)}`;
