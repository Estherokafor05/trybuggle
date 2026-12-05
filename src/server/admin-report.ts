// "How we're doing": the numbers that matter, week by week, plus where
// learners stop and which lessons they found least helpful. Used by the admin
// report page and the weekly summary email. Weeks start on Monday (UTC).
import { modules } from "@course";
import { db } from "./database";
import { lessonScores, type LessonScore } from "./feedback";

const DAY = 86_400_000;
const day = (d: Date) => d.toISOString().slice(0, 10);

export type Week = {
  /** Monday, as YYYY-MM-DD. */
  start: string;
  /** True for the week still going on. */
  current: boolean;
  newLearners: number;
  activeLearners: number;
  lessonsFinished: number;
  certificates: number;
  /** Paid purchases, in the smallest unit of `currency`. */
  moneyIn: number;
  support: number;
  feedbackAnswers: number;
  feedbackHelpful: number;
};

export type Headline = { label: string; now: number; before: number; money?: boolean; percent?: boolean };

export type Step = { slug: string; label: string; title: string; href: string; learners: number; kept: number | null; biggestDrop: boolean };

export function mondayOf(date: Date) {
  const d = new Date(`${day(date)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
}

/** The lessons of the core course with a check, in the order learners meet them. */
function corePath() {
  return [...modules]
    .sort((a, b) => a.order - b.order)
    .flatMap((m) =>
      m.lessons.map((l, i) => ({
        slug: l.slug,
        title: l.title,
        label: m.order === 1 ? `Lesson ${i + 1}` : `Episode ${m.order}.${i + 1}`,
        href: `/modules/${m.slug}/lessons/${l.slug}`,
      })),
    );
}

export async function weeklyReport(opts: { weeks?: number; now?: Date } = {}) {
  const weeks = Math.min(Math.max(opts.weeks ?? 8, 2), 26);
  const now = opts.now ?? new Date();
  const thisMonday = mondayOf(now);
  const from = new Date(thisMonday.getTime() - (weeks - 1) * 7 * DAY);
  const last7 = new Date(now.getTime() - 7 * DAY);
  const prev7 = new Date(now.getTime() - 14 * DAY);
  const sql = db();

  const [signups, active, finished, certs, money, support, feedback, passedBy, [totals], window] = await Promise.all([
    sql`SELECT date_trunc('week', "createdAt")::date AS w, count(*)::int AS n FROM "auth_user" WHERE "createdAt" >= ${from} GROUP BY 1`,
    sql`SELECT date_trunc('week', created_at)::date AS w, count(DISTINCT learner_id)::int AS n FROM (
          SELECT learner_id, created_at FROM assessment_attempts
          UNION ALL SELECT learner_id, created_at FROM module_assessment_attempts
          UNION ALL SELECT learner_id, created_at FROM builder_attempts) a
        WHERE created_at >= ${from} AND learner_id NOT LIKE 'guest:%' GROUP BY 1`,
    // A lesson counts as finished in the week its check was first passed.
    sql`SELECT date_trunc('week', first)::date AS w, count(*)::int AS n FROM (
          SELECT min(created_at) AS first FROM assessment_attempts WHERE passed GROUP BY learner_id, lesson_slug
          UNION ALL SELECT min(created_at) FROM builder_attempts WHERE passed GROUP BY learner_id, assessment_id) f
        WHERE first >= ${from} GROUP BY 1`,
    sql`SELECT date_trunc('week', issued_at)::date AS w, count(*)::int AS n FROM certificates WHERE issued_at >= ${from} AND revoked_at IS NULL GROUP BY 1`,
    sql`SELECT date_trunc('week', created_at)::date AS w, currency, sum(amount_paid)::int AS n FROM purchases
        WHERE created_at >= ${from} AND status = 'paid' GROUP BY 1, 2`,
    sql`SELECT date_trunc('week', created_at)::date AS w, count(*)::int AS n FROM support_tickets WHERE created_at >= ${from} GROUP BY 1`,
    sql`SELECT date_trunc('week', updated_at)::date AS w, count(*)::int AS n, count(*) FILTER (WHERE helpful)::int AS helpful
        FROM lesson_feedback WHERE updated_at >= ${from} GROUP BY 1`,
    sql`SELECT lesson_slug, count(DISTINCT learner_id)::int AS n FROM assessment_attempts WHERE passed AND learner_id NOT LIKE 'guest:%' GROUP BY 1`,
    sql`SELECT (SELECT count(*) FROM "auth_user")::int AS learners`,
    // Rolling 7 days against the 7 before, for the headline numbers.
    sql`SELECT
        (SELECT count(*) FROM "auth_user" WHERE "createdAt" >= ${last7})::int AS signups_now,
        (SELECT count(*) FROM "auth_user" WHERE "createdAt" >= ${prev7} AND "createdAt" < ${last7})::int AS signups_before,
        (SELECT count(DISTINCT learner_id) FROM (SELECT learner_id, created_at FROM assessment_attempts UNION ALL SELECT learner_id, created_at FROM module_assessment_attempts UNION ALL SELECT learner_id, created_at FROM builder_attempts) a
           WHERE created_at >= ${last7} AND learner_id NOT LIKE 'guest:%')::int AS active_now,
        (SELECT count(DISTINCT learner_id) FROM (SELECT learner_id, created_at FROM assessment_attempts UNION ALL SELECT learner_id, created_at FROM module_assessment_attempts UNION ALL SELECT learner_id, created_at FROM builder_attempts) a
           WHERE created_at >= ${prev7} AND created_at < ${last7} AND learner_id NOT LIKE 'guest:%')::int AS active_before,
        (SELECT count(*) FROM certificates WHERE issued_at >= ${last7} AND revoked_at IS NULL)::int AS certs_now,
        (SELECT count(*) FROM certificates WHERE issued_at >= ${prev7} AND issued_at < ${last7} AND revoked_at IS NULL)::int AS certs_before,
        (SELECT coalesce(sum(amount_paid), 0) FROM purchases WHERE status = 'paid' AND currency = 'usd' AND created_at >= ${last7})::int AS money_now,
        (SELECT coalesce(sum(amount_paid), 0) FROM purchases WHERE status = 'paid' AND currency = 'usd' AND created_at >= ${prev7} AND created_at < ${last7})::int AS money_before,
        (SELECT count(*) FROM support_tickets WHERE created_at >= ${last7})::int AS support_now,
        (SELECT count(*) FROM support_tickets WHERE created_at >= ${prev7} AND created_at < ${last7})::int AS support_before,
        (SELECT count(*) FROM support_tickets WHERE status = 'open')::int AS support_open`,
  ]);

  const at = (rows: readonly Record<string, unknown>[], w: string, key = "n") =>
    rows.filter((r) => day(new Date(r.w as Date)) === w).reduce((a, r) => a + ((r[key] as number) ?? 0), 0);
  const currency = "usd";
  const usdMoney = money.filter((r) => r.currency === currency);
  const weekList: Week[] = Array.from({ length: weeks }, (_, i) => {
    const w = day(new Date(from.getTime() + i * 7 * DAY));
    return {
      start: w,
      current: i === weeks - 1,
      newLearners: at(signups, w),
      activeLearners: at(active, w),
      lessonsFinished: at(finished, w),
      certificates: at(certs, w),
      moneyIn: at(usdMoney, w),
      support: at(support, w),
      feedbackAnswers: at(feedback, w),
      feedbackHelpful: at(feedback, w, "helpful"),
    };
  }).reverse();

  const [r] = window;
  const headline: Headline[] = [
    { label: "New learners", now: r.signups_now as number, before: r.signups_before as number },
    { label: "Active learners", now: r.active_now as number, before: r.active_before as number },
    { label: "Certificates earned", now: r.certs_now as number, before: r.certs_before as number },
    { label: "Money in", now: r.money_now as number, before: r.money_before as number, money: true },
    { label: "Support requests", now: r.support_now as number, before: r.support_before as number },
  ];

  // Where learners stop: how many passed each lesson's check, in order.
  const passed = new Map(passedBy.map((p) => [p.lesson_slug as string, p.n as number]));
  const path = corePath();
  const lastReached = path.reduce((last, s, i) => (passed.get(s.slug) ? i : last), 1);
  const steps: Step[] = path.slice(0, Math.max(lastReached + 1, 2)).map((s, i, all) => {
    const learners = passed.get(s.slug) ?? 0;
    const prev = i ? (passed.get(all[i - 1].slug) ?? 0) : null;
    return { ...s, learners, kept: prev ? Math.round((learners / prev) * 100) : null, biggestDrop: false };
  });
  const drops = steps.filter((s) => s.kept !== null && steps[steps.indexOf(s) - 1].learners >= 3);
  const worst = drops.reduce<Step | null>((w, s) => (w === null || (s.kept ?? 100) < (w.kept ?? 100) ? s : w), null);
  if (worst && (worst.kept ?? 100) < 100) worst.biggestDrop = true;

  const scores = await lessonScores("attention");

  return {
    weeks: weekList,
    headline,
    supportOpen: r.support_open as number,
    learnersTotal: totals.learners as number,
    steps,
    leastHelpful: scores.slice(0, 5) as LessonScore[],
    currency,
  };
}

export type WeeklyReport = Awaited<ReturnType<typeof weeklyReport>>;

export const money = (cents: number, currency = "usd") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase(), maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
