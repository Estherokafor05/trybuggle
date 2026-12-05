// Numbers over time for the admin Overview charts: sign-ups by day, active
// learners by week, check results, the learning funnel and revenue by month.
// Every count comes straight from the tables; nothing is stored twice.
import { modules } from "@course";
import { db } from "./database";

const day = (d: Date) => d.toISOString().slice(0, 10);

export async function overviewCharts() {
  const sql = db();
  const [signupRows, activeRows, [checks], [before], moduleRows, [funnelTop], revenueRows, [prev]] = await Promise.all([
    // Sign-ups per day for the last 30 days.
    sql`SELECT date_trunc('day', "createdAt")::date AS d, count(*)::int AS n FROM "auth_user"
        WHERE "createdAt" >= current_date - 29 GROUP BY 1`,
    // Learners who took a check, per week, for the last 8 weeks.
    sql`SELECT date_trunc('week', created_at)::date AS w, count(DISTINCT learner_id)::int AS n FROM (
          SELECT learner_id, created_at FROM assessment_attempts
          UNION ALL SELECT learner_id, created_at FROM module_assessment_attempts
          UNION ALL SELECT learner_id, created_at FROM builder_attempts) a
        WHERE created_at >= date_trunc('week', now()) - interval '7 weeks' GROUP BY 1`,
    // Check results in the last 30 days.
    sql`SELECT count(*) FILTER (WHERE passed)::int AS passed, count(*) FILTER (WHERE NOT passed)::int AS failed FROM (
          SELECT passed, created_at FROM assessment_attempts UNION ALL SELECT passed, created_at FROM module_assessment_attempts
          UNION ALL SELECT passed, created_at FROM builder_attempts) a
        WHERE created_at >= now() - interval '30 days'`,
    sql`SELECT count(*)::int AS n FROM "auth_user" WHERE "createdAt" >= current_date - 59 AND "createdAt" < current_date - 29`,
    // How many learners passed each Essentials module's final check.
    sql`SELECT module_slug, count(DISTINCT learner_id)::int AS n FROM module_assessment_attempts WHERE passed GROUP BY module_slug`,
    sql`SELECT (SELECT count(*) FROM "auth_user")::int AS signed_up,
          (SELECT count(DISTINCT learner_id) FROM assessment_attempts)::int AS started,
          (SELECT count(*) FROM certificates WHERE kind = 'essentials' AND revoked_at IS NULL)::int AS certified,
          (SELECT count(DISTINCT learner_id) FROM course_entitlements WHERE ends_at IS NULL OR ends_at > now())::int AS deep_dive`,
    // Paid revenue per month for the last 6 months, in each currency.
    sql`SELECT date_trunc('month', created_at)::date AS m, currency, sum(amount_paid)::int AS total FROM purchases
        WHERE status = 'paid' AND created_at >= date_trunc('month', now()) - interval '5 months' GROUP BY 1, 2`,
    sql`SELECT count(*)::int AS n FROM "auth_user" WHERE "createdAt" >= current_date - 29`,
  ]);

  // Fill every day and week, so quiet days show as zero rather than gaps.
  const today = new Date(`${day(new Date())}T00:00:00Z`);
  const byDay = new Map(signupRows.map((r) => [day(new Date(r.d as Date)), r.n as number]));
  const signups = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today.getTime() - (29 - i) * 86_400_000);
    return { date: day(d), value: byDay.get(day(d)) ?? 0 };
  });
  const monday = new Date(today);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const byWeek = new Map(activeRows.map((r) => [day(new Date(r.w as Date)), r.n as number]));
  const active = Array.from({ length: 8 }, (_, i) => {
    const w = new Date(monday.getTime() - (7 - i) * 7 * 86_400_000);
    return { week: day(w), value: byWeek.get(day(w)) ?? 0 };
  });
  const thisMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const months = Array.from({ length: 6 }, (_, i) => day(new Date(Date.UTC(thisMonth.getUTCFullYear(), thisMonth.getUTCMonth() - (5 - i), 1))));
  const currencies = [...new Set(revenueRows.map((r) => r.currency as string))];
  const mainCurrency = currencies.includes("usd") ? "usd" : (currencies[0] ?? "usd");
  const revenue = months.map((m) => ({
    month: m,
    value: revenueRows.filter((r) => day(new Date(r.m as Date)) === m && r.currency === mainCurrency).reduce((a, r) => a + (r.total as number), 0),
  }));

  const passedModule = new Map(moduleRows.map((r) => [r.module_slug as string, r.n as number]));
  const built = [...modules].sort((a, b) => a.order - b.order);
  const funnel = [
    { label: "Signed up", value: funnelTop.signed_up as number },
    { label: "Started a lesson", value: funnelTop.started as number },
    ...built.filter((m) => passedModule.has(m.slug) || m.order <= 2).map((m) => ({ label: `Finished Module ${m.order}`, value: passedModule.get(m.slug) ?? 0 })),
    { label: "Essentials certificate", value: funnelTop.certified as number },
    { label: "Deep Dive access", value: funnelTop.deep_dive as number },
  ];

  return {
    signups,
    signupsTotal: prev.n as number,
    signupsBefore: before.n as number,
    active,
    checks: { passed: checks.passed as number, failed: checks.failed as number },
    funnel,
    revenue,
    revenueCurrency: mainCurrency,
    otherCurrencies: currencies.filter((c) => c !== mainCurrency),
  };
}

export type OverviewCharts = Awaited<ReturnType<typeof overviewCharts>>;

/** Percentage change, or null when there's nothing to compare with. */
export function change(now: number, before: number) {
  if (!before) return null;
  return Math.round(((now - before) / before) * 100);
}
