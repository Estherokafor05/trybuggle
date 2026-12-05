// The browser tests create and delete people, and reset shared settings
// (admin accounts, prices, organisation plans, check settings) when they
// finish. They must only ever touch a database on this computer.
//
// Imported first by every browser test file. Throws before any test runs if
// DATABASE_URL points anywhere else. There is no switch to turn this off:
// to test against a hosted database, use the test site, by hand.
const LOCAL = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

// This file is imported before the test file's own code runs, so load the
// local settings here too.
if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // No .env.local: localDatabaseUrl() explains what's missing.
  }
}

export function localDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("DATABASE_URL isn't set. Point it at your local database (see .env.example).");
  let host: string;
  try {
    host = new URL(raw).hostname;
  } catch {
    throw new Error("DATABASE_URL isn't a valid address.");
  }
  if (!LOCAL.has(host))
    throw new Error(
      `Refusing to run: the browser tests would wipe admin accounts and reset prices on ${host}. ` +
        "They only run against a database on this computer (localhost).",
    );
  return raw;
}

/** The site under test: only one running on this computer. */
export function localBase(): string {
  const base = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
  if (!LOCAL.has(new URL(base).hostname))
    throw new Error(`Refusing to run the browser tests against ${base}: they only run against a site on this computer.`);
  return base;
}

// Check both as soon as a test file loads, before any test starts.
localDatabaseUrl();
localBase();
