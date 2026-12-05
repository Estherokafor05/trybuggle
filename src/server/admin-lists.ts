// The admin lists: learners, payments and certificates with quick filters,
// search and pages of 25. Everything is read straight from the tables.
import { db } from "./database";
import { paymentLabel } from "./admin-insight";

export const PAGE_SIZE = 25;
const like = (q: string) => `%${q.trim().toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const pageOf = (raw: unknown) => Math.min(Math.max(Number.parseInt(String(raw ?? "1"), 10) || 1, 1), 400);
const clean = (raw: unknown) => String(raw ?? "").normalize("NFKC").trim().slice(0, 100);

// ---------------------------------------------------------------------------
// Learners

export const LEARNER_FILTERS = { all: "All", week: "New this week", paid: "Paid access", org: "In an organisation", certified: "Certified", unconfirmed: "Email not confirmed" } as const;
export type LearnerFilter = keyof typeof LEARNER_FILTERS;

export async function listLearners(input: { q?: unknown; filter?: unknown; page?: unknown }) {
  const sql = db();
  const q = clean(input.q);
  const filter = (String(input.filter ?? "all") in LEARNER_FILTERS ? String(input.filter ?? "all") : "all") as LearnerFilter;
  const page = pageOf(input.page);
  const paid = sql`EXISTS (SELECT 1 FROM course_entitlements e WHERE e.learner_id = u.id AND (e.ends_at IS NULL OR e.ends_at > now()))`;
  const org = sql`EXISTS (SELECT 1 FROM organisation_members m WHERE m.user_id = u.id)`;
  const certified = sql`EXISTS (SELECT 1 FROM certificates c WHERE c.learner_id = u.id AND c.kind = 'essentials' AND c.revoked_at IS NULL)`;
  const conditions = {
    all: sql`true`,
    week: sql`u."createdAt" > now() - interval '7 days'`,
    paid,
    org,
    certified,
    unconfirmed: sql`NOT u."emailVerified"`,
  };
  const search = q ? sql`AND (lower(u.email) LIKE ${like(q)} ESCAPE '\\' OR lower(u.name) LIKE ${like(q)} ESCAPE '\\')` : sql``;
  const [rows, [counts]] = await Promise.all([
    sql`SELECT u.id, u.name, u.email, u."createdAt", u."emailVerified",
          (SELECT count(*) FROM assessment_attempts a WHERE a.learner_id = u.id AND a.passed)::int AS passed,
          greatest((SELECT max(created_at) FROM assessment_attempts a WHERE a.learner_id = u.id),
                   (SELECT max(created_at) FROM module_assessment_attempts a WHERE a.learner_id = u.id)) AS last_active,
          ${paid} AS paid, ${org} AS in_org, ${certified} AS certified
        FROM "auth_user" u WHERE ${conditions[filter]} ${search}
        ORDER BY u."createdAt" DESC LIMIT ${PAGE_SIZE + 1} OFFSET ${(page - 1) * PAGE_SIZE}`,
    sql`SELECT count(*)::int AS all,
          count(*) FILTER (WHERE u."createdAt" > now() - interval '7 days')::int AS week,
          count(*) FILTER (WHERE ${paid})::int AS paid,
          count(*) FILTER (WHERE ${org})::int AS org,
          count(*) FILTER (WHERE ${certified})::int AS certified,
          count(*) FILTER (WHERE NOT u."emailVerified")::int AS unconfirmed
        FROM "auth_user" u`,
  ]);
  return {
    q,
    filter,
    page,
    hasMore: rows.length > PAGE_SIZE,
    counts: counts as unknown as Record<LearnerFilter, number>,
    learners: rows.slice(0, PAGE_SIZE).map((r) => ({
      id: r.id as string,
      name: (r.name as string) || "",
      email: r.email as string,
      joined: new Date(r.createdAt as Date).toISOString(),
      confirmed: Boolean(r.emailVerified),
      checksPassed: r.passed as number,
      lastActive: r.last_active ? new Date(r.last_active as Date).toISOString() : null,
      access: r.paid ? ("paid" as const) : r.in_org ? ("org" as const) : ("free" as const),
      certified: Boolean(r.certified),
    })),
  };
}

// ---------------------------------------------------------------------------
// Payments

export const PAYMENT_FILTERS = { all: "All", paid: "Paid", refunded: "Refunded", course: "Courses", all_access: "All-access", gift: "Gifts", org: "Organisations" } as const;
export type PaymentFilter = keyof typeof PAYMENT_FILTERS;

export async function listPayments(input: { q?: unknown; filter?: unknown; page?: unknown }) {
  const sql = db();
  const q = clean(input.q);
  const filter = (String(input.filter ?? "all") in PAYMENT_FILTERS ? String(input.filter ?? "all") : "all") as PaymentFilter;
  const page = pageOf(input.page);
  const conditions = {
    all: sql`true`,
    paid: sql`p.status = 'paid'`,
    refunded: sql`p.status = 'refunded'`,
    course: sql`p.kind = 'course'`,
    all_access: sql`p.kind = 'all_access'`,
    gift: sql`p.kind IN ('gift', 'team_courses')`,
    org: sql`p.kind IN ('org_plan', 'team_courses')`,
  };
  const search = q
    ? sql`AND (lower(coalesce(u.email, '')) LIKE ${like(q)} ESCAPE '\\' OR lower(coalesce(o.name, '')) LIKE ${like(q)} ESCAPE '\\'
          OR lower(coalesce(p.course_title, '')) LIKE ${like(q)} ESCAPE '\\' OR lower(coalesce(p.discount, '')) LIKE ${like(q)} ESCAPE '\\')`
    : sql``;
  const [rows, [counts]] = await Promise.all([
    sql`SELECT p.id, p.kind, p.course_title, p.interval, p.quantity, p.amount_paid, p.currency, p.discount, p.status, p.created_at,
          p.learner_id, u.email, u.name, p.org_id, o.name AS org_name
        FROM purchases p LEFT JOIN "auth_user" u ON u.id = p.learner_id LEFT JOIN organisations o ON o.id = p.org_id
        WHERE ${conditions[filter]} ${search}
        ORDER BY p.created_at DESC LIMIT ${PAGE_SIZE + 1} OFFSET ${(page - 1) * PAGE_SIZE}`,
    sql`SELECT count(*)::int AS all, count(*) FILTER (WHERE status = 'paid')::int AS paid, count(*) FILTER (WHERE status = 'refunded')::int AS refunded,
          count(*) FILTER (WHERE kind = 'course')::int AS course, count(*) FILTER (WHERE kind = 'all_access')::int AS all_access,
          count(*) FILTER (WHERE kind IN ('gift', 'team_courses'))::int AS gift, count(*) FILTER (WHERE kind IN ('org_plan', 'team_courses'))::int AS org
        FROM purchases`,
  ]);
  return {
    q,
    filter,
    page,
    hasMore: rows.length > PAGE_SIZE,
    counts: counts as unknown as Record<PaymentFilter, number>,
    payments: rows.slice(0, PAGE_SIZE).map((r) => ({
      id: r.id as string,
      what: paymentLabel(r),
      kind: r.kind as string,
      amount: r.amount_paid as number,
      currency: r.currency as string,
      discount: (r.discount as string | null) ?? null,
      status: r.status as string,
      at: new Date(r.created_at as Date).toISOString(),
      learner: r.learner_id ? { id: r.learner_id as string, email: (r.email as string) ?? "", name: (r.name as string) ?? "" } : null,
      org: r.org_id ? { id: r.org_id as string, name: (r.org_name as string) ?? "" } : null,
    })),
  };
}
