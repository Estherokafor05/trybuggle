// The activity log for learners and organisations: who did what, when, where
// and on which device. Admins read it under Activity, on each learner's page
// and on each organisation's page. The admin team's own actions are in
// admin_audit (see admin.ts).
import type { TransactionSql } from "postgres";
import { after } from "next/server";
import { db } from "./database";
import { origin } from "./request-origin";

type Sql = ReturnType<typeof db>;

export type TrackOptions = {
  /** The learner account (or guest id) who did it. */
  user?: string | null;
  /** The email, when there's no account yet (e.g. a failed sign-in). */
  email?: string | null;
  org?: string | null;
  target?: string | null;
  details?: Record<string, unknown>;
  /** Sent by another service (e.g. Stripe), so the request's address isn't the person's. */
  server?: boolean;
};

/**
 * Writes one entry. Never throws: a problem with the log must never stop a
 * learner from doing what they came to do.
 */
export async function track(action: string, { user = null, email = null, org = null, target = null, details = {}, server = false }: TrackOptions = {}) {
  try {
    const where = server ? { ip: null, country: null, region: null, city: null, device: null } : await origin();
    const sql = db();
    const orgId = org && /^[0-9a-f-]{36}$/i.test(org) ? org : null;
    await sql`INSERT INTO activity(user_id, email, org_id, org_name, action, target, details, ip, country, region, city, device)
      VALUES(
        ${user},
        coalesce((SELECT email FROM "auth_user" WHERE id = ${user ?? ""}), ${email ? email.trim().toLowerCase().slice(0, 254) : null}),
        ${orgId}, (SELECT name FROM organisations WHERE id = ${orgId}),
        ${action.slice(0, 64)}, ${target ? target.slice(0, 300) : null}, ${sql.json(details as never)},
        ${where.ip}, ${where.country}, ${where.region}, ${where.city}, ${where.device})`;
  } catch (error) {
    console.error("Could not write to the activity log", action, error);
  }
}

/** When someone deletes their account: keep what happened, forget who and where. */
export async function forgetActivity(tx: Sql | TransactionSql, user: string) {
  await tx`UPDATE activity SET email = NULL, ip = NULL, region = NULL, city = NULL, device = NULL
    WHERE user_id = ${user} AND (email IS NOT NULL OR ip IS NOT NULL OR city IS NOT NULL OR device IS NOT NULL OR region IS NOT NULL)`;
}

/**
 * Records when and where a signed-in learner was last seen. At most one write
 * every five minutes per learner.
 */
export async function touchLastSeen(user: string, where: Awaited<ReturnType<typeof origin>>) {
  try {
    await db()`UPDATE learners SET last_seen_at = now(), last_seen_ip = ${where.ip}, last_seen_country = ${where.country},
        last_seen_city = ${where.city}, last_seen_device = ${where.device}
      WHERE id = ${user} AND (last_seen_at IS NULL OR last_seen_at < now() - interval '5 minutes')`;
  } catch (error) {
    console.error("Could not record when a learner was last seen", error);
  }
}

// ---------------------------------------------------------------------------
// Reading the log (admin only; callers check requireAdmin first)

export const PEOPLE_KINDS = {
  all: "Everything",
  signins: "Sign-ins",
  failed: "Failed attempts",
  learning: "Learning",
  account: "Account changes",
  community: "Forum and support",
  payments: "Payments",
} as const;
export type PeopleKind = keyof typeof PEOPLE_KINDS;

export const ORG_KINDS = {
  all: "Everything",
  members: "Members and invites",
  settings: "Settings",
  billing: "Plans and payments",
} as const;
export type OrgKind = keyof typeof ORG_KINDS;

export const FAILED_PEOPLE = ["signin.failed", "signup.failed", "password.reset_failed", "password.change_failed", "gift.redeem_failed", "org.join_failed"];

const PREFIXES: Record<Exclude<PeopleKind | OrgKind, "all" | "failed">, string[]> = {
  signins: ["signin", "signout", "signup", "account.created", "email.", "invite."],
  learning: ["lesson.", "check.", "certificate.", "course.", "feedback."],
  account: ["account.", "password.", "profile.", "google.", "settings."],
  community: ["forum.", "support."],
  payments: ["purchase.", "gift.", "refund.", "billing.", "points."],
  members: ["org.member", "org.invite", "org.join", "org.created", "org.left"],
  settings: ["org.settings"],
  billing: ["org.plan", "org.places", "org.billing"],
};

export type ActivityItem = {
  id: string;
  user: string | null;
  email: string | null;
  org: string | null;
  orgName: string | null;
  action: string;
  target: string | null;
  details: Record<string, unknown>;
  at: string;
  ip: string | null;
  country: string | null;
  region: string | null;
  city: string | null;
  device: string | null;
};

const toItem = (r: Record<string, unknown>): ActivityItem => ({
  id: String(r.id),
  user: (r.user_id as string) ?? null,
  email: (r.email as string) ?? null,
  org: (r.org_id as string) ?? null,
  orgName: (r.org_name as string) ?? null,
  action: r.action as string,
  target: (r.target as string) ?? null,
  details: (r.details as Record<string, unknown>) ?? {},
  at: new Date(r.created_at as Date).toISOString(),
  ip: (r.ip as string) ?? null,
  country: (r.country as string) ?? null,
  region: (r.region as string) ?? null,
  city: (r.city as string) ?? null,
  device: (r.device as string) ?? null,
});

export const ACTIVITY_PAGE_SIZE = 50;

export async function listActivity({
  scope = "people",
  kind = "all",
  q = "",
  page = 1,
  user,
  org,
  limit = ACTIVITY_PAGE_SIZE,
}: {
  scope?: "people" | "orgs";
  kind?: string;
  q?: string;
  page?: number;
  user?: string;
  org?: string;
  limit?: number;
}) {
  const sql = db();
  const search = q.trim().toLowerCase().slice(0, 100);
  const like = `%${search.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const prefixes = (PREFIXES as Record<string, string[]>)[kind];
  const patterns = prefixes ? prefixes.map((p) => `${p.replace(/[\\%_]/g, (c) => `\\${c}`)}%`) : null;
  const orgId = org && /^[0-9a-f-]{36}$/i.test(org) ? org : null;
  const rows = await sql`SELECT * FROM activity
    WHERE ${scope === "orgs" ? sql`org_id IS NOT NULL` : sql`true`}
      AND ${kind === "failed" ? sql`action = ANY(${FAILED_PEOPLE})` : patterns ? sql`action LIKE ANY(${patterns})` : sql`true`}
      AND ${user ? sql`user_id = ${user}` : sql`true`}
      AND ${org ? sql`org_id = ${orgId}` : sql`true`}
      AND (${search} = '' OR lower(coalesce(email, '')) LIKE ${like} OR action LIKE ${like} OR lower(coalesce(target, '')) LIKE ${like}
           OR lower(coalesce(org_name, '')) LIKE ${like} OR coalesce(ip, '') LIKE ${like}
           OR lower(coalesce(city, '')) LIKE ${like} OR lower(coalesce(country, '')) LIKE ${like} OR coalesce(user_id, '') = ${search})
    ORDER BY created_at DESC, id DESC
    LIMIT ${limit + 1} OFFSET ${(Math.max(1, page) - 1) * limit}`;
  return { entries: rows.slice(0, limit).map(toItem), hasMore: rows.length > limit };
}

/** When and where a learner was last seen, and their last few actions. */
export async function learnerActivity(user: string, limit = 15) {
  const sql = db();
  const [seen] = await sql`SELECT last_seen_at, last_seen_ip, last_seen_country, last_seen_city, last_seen_device FROM learners WHERE id = ${user}`;
  const rows = await sql`SELECT * FROM activity WHERE user_id = ${user} ORDER BY created_at DESC, id DESC LIMIT ${limit}`;
  // What admins did to this learner's account.
  const byAdmins = await sql`SELECT admin_email, action, created_at, city, country FROM admin_audit
    WHERE target = ${user} ORDER BY created_at DESC, id DESC LIMIT 10`;
  const [counts] = await sql`SELECT count(*)::int AS total,
      count(*) FILTER (WHERE action = 'signin')::int AS signins,
      count(*) FILTER (WHERE action = ANY(${FAILED_PEOPLE}))::int AS failed,
      count(DISTINCT ip)::int AS places,
      count(DISTINCT device)::int AS devices
    FROM activity WHERE user_id = ${user}`;
  return {
    lastSeen: seen?.last_seen_at
      ? {
          at: new Date(seen.last_seen_at as Date).toISOString(),
          ip: (seen.last_seen_ip as string) ?? null,
          country: (seen.last_seen_country as string) ?? null,
          city: (seen.last_seen_city as string) ?? null,
          device: (seen.last_seen_device as string) ?? null,
        }
      : null,
    recent: rows.map(toItem),
    byAdmins: byAdmins.map((r) => ({
      admin: r.admin_email as string,
      action: r.action as string,
      at: new Date(r.created_at as Date).toISOString(),
      city: (r.city as string) ?? null,
      country: (r.country as string) ?? null,
    })),
    counts: counts as { total: number; signins: number; failed: number; places: number; devices: number },
  };
}

/** An organisation's last few actions, and who was last active there. */
export async function organisationActivity(org: string, limit = 15) {
  const sql = db();
  const rows = await sql`SELECT * FROM activity WHERE org_id = ${org} ORDER BY created_at DESC, id DESC LIMIT ${limit}`;
  // Members' last visit to the site, most recent first.
  const members = await sql`SELECT u.id, u.name, u.email, m.role, l.last_seen_at, l.last_seen_city, l.last_seen_country, l.last_seen_device
    FROM organisation_members m JOIN "auth_user" u ON u.id = m.user_id LEFT JOIN learners l ON l.id = m.user_id
    WHERE m.org_id = ${org} ORDER BY l.last_seen_at DESC NULLS LAST LIMIT 50`;
  const byAdmins = await sql`SELECT admin_email, action, created_at, city, country FROM admin_audit
    WHERE target = ${org} ORDER BY created_at DESC, id DESC LIMIT 10`;
  return {
    recent: rows.map(toItem),
    members: members.map((m) => ({
      id: m.id as string,
      name: m.name as string,
      email: m.email as string,
      role: m.role as string,
      lastSeen: m.last_seen_at ? new Date(m.last_seen_at as Date).toISOString() : null,
      city: (m.last_seen_city as string) ?? null,
      country: (m.last_seen_country as string) ?? null,
      device: (m.last_seen_device as string) ?? null,
    })),
    byAdmins: byAdmins.map((r) => ({
      admin: r.admin_email as string,
      action: r.action as string,
      at: new Date(r.created_at as Date).toISOString(),
      city: (r.city as string) ?? null,
      country: (r.country as string) ?? null,
    })),
  };
}

/** The most recent entry of each kind, for the "Latest" panel. */
export async function latestActivity() {
  const sql = db();
  const [learner] = await sql`SELECT * FROM activity WHERE org_id IS NULL ORDER BY created_at DESC, id DESC LIMIT 1`;
  const [organisation] = await sql`SELECT * FROM activity WHERE org_id IS NOT NULL ORDER BY created_at DESC, id DESC LIMIT 1`;
  const [signin] = await sql`SELECT * FROM activity WHERE action = 'signin' ORDER BY created_at DESC, id DESC LIMIT 1`;
  const [stats] = await sql`SELECT
      count(*) FILTER (WHERE action = 'signin' AND created_at > now() - interval '24 hours')::int AS signins,
      count(*) FILTER (WHERE action = ANY(${FAILED_PEOPLE}) AND created_at > now() - interval '24 hours')::int AS failed,
      count(DISTINCT user_id) FILTER (WHERE created_at > now() - interval '24 hours')::int AS people
    FROM activity WHERE created_at > now() - interval '24 hours'`;
  const [online] = await sql`SELECT count(*)::int AS n FROM learners WHERE last_seen_at > now() - interval '15 minutes'`;
  return {
    learner: learner ? toItem(learner) : null,
    organisation: organisation ? toItem(organisation) : null,
    signin: signin ? toItem(signin) : null,
    day: stats as { signins: number; failed: number; people: number },
    online: online.n as number,
  };
}

/**
 * Who last used each part of the admin area, and from where. Areas are worked
 * out from the action names in admin_audit.
 */
export const ADMIN_AREAS: { key: string; label: string; href: string; prefixes: string[] }[] = [
  { key: "signin", label: "Admin sign-in", href: "/admin/activity?scope=admin&kind=signins", prefixes: ["signin.", "signout"] },
  { key: "builder", label: "Builder", href: "/admin/builder", prefixes: ["builder."] },
  { key: "course", label: "Course checks", href: "/admin/course", prefixes: ["check."] },
  { key: "learners", label: "Learners", href: "/admin/learners", prefixes: ["learner."] },
  { key: "certificates", label: "Certificates", href: "/admin/certificates", prefixes: ["certificate."] },
  { key: "organisations", label: "Organisations", href: "/admin/organisations", prefixes: ["organisation.", "plan."] },
  { key: "pricing", label: "Pricing", href: "/admin/pricing", prefixes: ["pricing."] },
  { key: "forum", label: "Forum", href: "/admin/forum", prefixes: ["forum."] },
  { key: "support", label: "Support", href: "/admin/support", prefixes: ["support."] },
  { key: "team", label: "Team", href: "/admin/team", prefixes: ["admin."] },
  { key: "activity", label: "Activity downloads", href: "/admin/activity", prefixes: ["activity."] },
];

export async function adminAreasLastUsed() {
  const sql = db();
  const cases = ADMIN_AREAS.map((a) => ({ key: a.key, patterns: a.prefixes.map((p) => `${p}%`) }));
  const results = await Promise.all(
    cases.map(
      ({ key, patterns }) =>
        sql`SELECT admin_email, action, created_at, ip, city, country, device FROM admin_audit
          WHERE action LIKE ANY(${patterns}) ORDER BY created_at DESC, id DESC LIMIT 1`.then(([r]) => [key, r] as const),
    ),
  );
  return Object.fromEntries(
    results.map(([key, r]) => [
      key,
      r
        ? {
            admin: r.admin_email as string,
            action: r.action as string,
            at: new Date(r.created_at as Date).toISOString(),
            ip: (r.ip as string) ?? null,
            city: (r.city as string) ?? null,
            country: (r.country as string) ?? null,
            device: (r.device as string) ?? null,
          }
        : null,
    ]),
  ) as Record<string, { admin: string; action: string; at: string; ip: string | null; city: string | null; country: string | null; device: string | null } | null>;
}

/** Each admin's last action and where it came from, for the Team page. */
export async function adminsLastActive() {
  const rows = await db()`SELECT DISTINCT ON (lower(admin_email)) lower(admin_email) AS email, action, created_at, city, country, device
    FROM admin_audit ORDER BY lower(admin_email), created_at DESC, id DESC`;
  return new Map(
    rows.map((r) => [
      r.email as string,
      { action: r.action as string, at: new Date(r.created_at as Date).toISOString(), city: (r.city as string) ?? null, country: (r.country as string) ?? null, device: (r.device as string) ?? null },
    ]),
  );
}

/**
 * Logs a knowledge check or final assessment result, after the response has
 * been sent. Guests aren't logged.
 */
export function trackCheck(learner: string, title: string, target: string, data: Record<string, unknown>) {
  if (learner.startsWith("guest:")) return;
  const run = () =>
    track(data.passed ? "check.passed" : "check.failed", {
      user: learner,
      target,
      details: { title, score: `${data.correct_count} of ${data.question_count}` },
    });
  try {
    after(run);
  } catch {
    void run();
  }
}

/**
 * Logs that a signed-in learner opened a page (a lesson, an assessment), after
 * the page is sent. The same page by the same learner is logged at most once
 * every 30 minutes, so refreshing doesn't fill the log.
 */
export async function trackView(user: string, action: string, target: string, details: Record<string, unknown> = {}) {
  const where = await origin();
  const run = async () => {
    try {
      await db()`INSERT INTO activity(user_id, email, action, target, details, ip, country, region, city, device)
        SELECT ${user}, (SELECT email FROM "auth_user" WHERE id = ${user}), ${action}, ${target.slice(0, 300)}, ${db().json(details as never)},
          ${where.ip}, ${where.country}, ${where.region}, ${where.city}, ${where.device}
        WHERE NOT EXISTS (SELECT 1 FROM activity WHERE user_id = ${user} AND action = ${action} AND target = ${target.slice(0, 300)}
          AND created_at > now() - interval '30 minutes')`;
    } catch (error) {
      console.error("Could not write to the activity log", action, error);
    }
  };
  try {
    after(run);
  } catch {
    await run();
  }
}
