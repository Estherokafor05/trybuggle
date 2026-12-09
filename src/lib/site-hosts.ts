// The addresses Buggle Learn answers on, in one place: the live domain, the
// beta test site (beta.bugglelearn.com), the Vercel test sites, and this computer for development. Sign-in only works on
// these, and links in emails and certificates use one of them.

/** The live site. bugglelearn.com redirects here. */
export const LIVE_ORIGIN = "https://www.bugglelearn.com";
/** The test site's old address, used only when nothing better is known. */
const TEST_ORIGIN = "https://trybuggle.vercel.app";

/** Hosts sign-in accepts (Better Auth's allowedHosts format). */
export const AUTH_HOSTS = ["www.bugglelearn.com", "bugglelearn.com", "beta.bugglelearn.com", "trybuggle.vercel.app", "*.vercel.app", "localhost:3000", "127.0.0.1:3000"];

const TRUSTED = /^((www\.|beta\.)?bugglelearn\.com|[a-z0-9-]+\.vercel\.app|localhost(:\d+)?|127\.0\.0\.1(:\d+)?)$/i;

/** Where to send people when the request's own address can't be trusted. */
export function fallbackOrigin(vercelEnv = process.env.VERCEL_ENV) {
  return vercelEnv === "production" ? LIVE_ORIGIN : TEST_ORIGIN;
}

/**
 * The address to use in links for a request to `host`: the host itself when
 * it's one of ours, otherwise the fallback. SITE_URL, when set, always wins.
 */
export function originFor(host: string | null | undefined, env: Record<string, string | undefined> = process.env) {
  if (env.SITE_URL) return env.SITE_URL.replace(/\/+$/, "");
  const h = (host ?? "").trim();
  if (!TRUSTED.test(h)) return fallbackOrigin(env.VERCEL_ENV);
  const local = /^(localhost|127\.0\.0\.1)/.test(h);
  return `${local ? "http" : "https"}://${h}`;
}
