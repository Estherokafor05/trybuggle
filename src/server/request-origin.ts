// Where a request came from: IP address, place and device. Shared by the
// admin log and the learner and organisation activity log.
import { headers } from "next/headers";

/** A short name for the browser and system, e.g. "Chrome on Windows". */
export function deviceName(ua: string | null) {
  if (!ua) return null;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /SamsungBrowser/.test(ua)
          ? "Samsung Internet"
          : /Chrome\//.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : "a browser";
  const system = /iPhone|iPad|iPod/.test(ua)
    ? "iPhone or iPad"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/.test(ua)
          ? "Mac"
          : /Linux/.test(ua)
            ? "Linux"
            : "another system";
  return `${browser} on ${system}`;
}

/** Where a request came from: IP address, place (from Vercel) and device. */
export async function origin() {
  try {
    const h = await headers();
    const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().slice(0, 64) || null;
    const city = h.get("x-vercel-ip-city");
    let cityName: string | null = null;
    try {
      cityName = city ? decodeURIComponent(city).slice(0, 80) : null;
    } catch {
      cityName = null;
    }
    return {
      ip,
      country: h.get("x-vercel-ip-country")?.slice(0, 8) ?? null,
      region: h.get("x-vercel-ip-country-region")?.slice(0, 16) ?? null,
      city: cityName,
      device: deviceName(h.get("user-agent"))?.slice(0, 80) ?? null,
    };
  } catch {
    // Not in a request (a script or a scheduled job).
    return { ip: null, country: null, region: null, city: null, device: null };
  }
}
