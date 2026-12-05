// Reminder emails to learners who've stopped, and the Monday summary email to
// the Buggle Learn team. Both run from the daily job (/api/cron/emails).
//
// Reminders, at most two per quiet spell and never two within 14 days:
//   start        signed up 2+ days ago, hasn't started the first lesson
//   continue     started, quiet for 7+ days, lessons still to do
//   certificate  finished everything, hasn't made their certificate
// Learners can turn reminders off in Settings or from the link in any reminder.
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./database";
import { sendNotice } from "./email";
import { welcomeFor } from "./welcome";
import { money, weeklyReport, mondayOf } from "./admin-report";
import { change } from "./admin-stats";

const DAY = 86_400_000;
export const QUIET_DAYS = { start: 2, continue: 7 } as const;
export const GAP_DAYS = 14;
export const PER_SPELL = 2;
const BATCH = 100;

// ---------------------------------------------------------------------------
// Turning reminders off

function secret() {
  const s = process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET;
  if (!s && process.env.VERCEL_ENV === "production") throw new Error("BETTER_AUTH_SECRET is not set");
  return s || "buggle-local-only";
}
const sign = (learner: string) => createHmac("sha256", secret()).update(`reminders:${learner}`).digest("base64url").slice(0, 32);

/** A token for the "stop reminder emails" link. It can only turn reminders off. */
export const unsubscribeToken = (learner: string) => `${Buffer.from(learner).toString("base64url")}.${sign(learner)}`;

export function learnerFromToken(token: unknown): string | null {
  if (typeof token !== "string" || token.length > 300) return null;
  const [id, mac] = token.split(".");
  if (!id || !mac) return null;
  const learner = Buffer.from(id, "base64url").toString("utf8");
  if (!learner) return null;
  const expected = Buffer.from(sign(learner));
  const given = Buffer.from(mac);
  return given.length === expected.length && timingSafeEqual(given, expected) ? learner : null;
}

export async function remindersOn(learner: string) {
  const [row] = await db()`SELECT reminder_emails FROM learner_preferences WHERE learner_id = ${learner}`;
  return row ? (row.reminder_emails as boolean) : true;
}

export async function setReminders(learner: string, on: boolean) {
  const sql = db();
  await sql`INSERT INTO learners(id) VALUES(${learner}) ON CONFLICT DO NOTHING`;
  await sql`INSERT INTO learner_preferences(learner_id, reminder_emails) VALUES(${learner}, ${on})
    ON CONFLICT (learner_id) DO UPDATE SET reminder_emails = EXCLUDED.reminder_emails, updated_at = now()`;
}

// ---------------------------------------------------------------------------
// Learner reminders

type Candidate = { id: string; name: string; email: string; started: boolean; quietDays: number; since: number; lastSent: Date | null };

/** People who might need a nudge today, before checking where they are in the course. */
export async function candidates(now = new Date(), limit = BATCH * 3): Promise<Candidate[]> {
  const rows = await db()`
    WITH people AS (
      SELECT u.id, u.name, u.email,
        GREATEST(u."createdAt",
          (SELECT max(created_at) FROM assessment_attempts a WHERE a.learner_id = u.id),
          (SELECT max(created_at) FROM module_assessment_attempts m WHERE m.learner_id = u.id),
          (SELECT max(created_at) FROM builder_attempts b WHERE b.learner_id = u.id),
          (SELECT max(updated_at) FROM learning_checkpoints c WHERE c.learner_id = u.id)) AS last_active,
        EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.learner_id = u.id)
          OR EXISTS (SELECT 1 FROM learning_checkpoints c WHERE c.learner_id = u.id) AS started
      FROM "auth_user" u
      LEFT JOIN learner_preferences p ON p.learner_id = u.id
      WHERE u."emailVerified" AND coalesce(p.reminder_emails, true)
        AND NOT EXISTS (SELECT 1 FROM certificates c WHERE c.learner_id = u.id AND c.kind = 'essentials' AND c.revoked_at IS NULL)
    )
    SELECT p.*,
      (SELECT count(*) FROM reminder_log r WHERE r.learner_id = p.id AND r.sent_at > p.last_active)::int AS since,
      (SELECT max(sent_at) FROM reminder_log r WHERE r.learner_id = p.id) AS last_sent
    FROM people p
    WHERE p.last_active < ${new Date(now.getTime() - QUIET_DAYS.start * DAY)}
    ORDER BY p.last_active DESC
    LIMIT ${limit}`;
  return rows.map((r) => ({
    id: r.id as string,
    name: (r.name as string) ?? "",
    email: r.email as string,
    started: r.started as boolean,
    quietDays: Math.floor((now.getTime() - new Date(r.last_active as Date).getTime()) / DAY),
    since: r.since as number,
    lastSent: r.last_sent ? new Date(r.last_sent as Date) : null,
  }));
}

/** Whether the rules allow a reminder now, before looking at the course. */
export function mayRemind(c: Pick<Candidate, "since" | "lastSent">, now = new Date()) {
  if (c.since >= PER_SPELL) return false;
  return !c.lastSent || now.getTime() - c.lastSent.getTime() >= GAP_DAYS * DAY;
}

export type Reminder = { kind: "start" | "continue" | "certificate"; subject: string; heading: string; message: string; action: { label: string; url: string } };

/** What to say to this person, or null if a reminder wouldn't help them. */
export async function reminderFor(c: Pick<Candidate, "id" | "name" | "quietDays">, origin: string): Promise<Reminder | null> {
  const { next } = await welcomeFor({ id: c.id });
  const first = c.name.trim().split(/\s+/)[0] || "there";
  const url = (path: string) => `${origin}${path}`;
  if (next.kind === "start")
    return {
      kind: "start",
      subject: "Your first AI lesson takes about 10 minutes",
      heading: `Ready for your first lesson, ${first}?`,
      message: `You signed up for Buggle Learn but haven't started yet. The first lesson, "${next.title}", is short, free and works on your phone. No technical knowledge needed.`,
      action: { label: "Start the first lesson", url: url(next.href) },
    };
  if (next.kind === "continue" && c.quietDays >= QUIET_DAYS.continue) {
    const left = next.total - next.done;
    return {
      kind: "continue",
      subject: left === 1 ? "You're 1 lesson from your certificate" : `You're ${left} lessons from your certificate`,
      heading: `Pick up where you left off, ${first}`,
      message: `You've finished ${next.done} of ${next.total} lessons in AI Literacy Essentials. Next up: ${next.label}, "${next.title}". It only takes a few minutes, and your place is saved.`,
      action: { label: "Continue learning", url: url(next.href) },
    };
  }
  if (next.kind === "certificate")
    return {
      kind: "certificate",
      subject: "Your certificate is ready",
      heading: `You've earned your certificate, ${first} 🎉`,
      message: "You've finished AI Literacy Essentials. Check the name you'd like on it, download your certificate, and share it on LinkedIn or WhatsApp.",
      action: { label: "Get my certificate", url: url(next.href) },
    };
  return null;
}

async function log(learner: string, kind: Reminder["kind"] | "skipped") {
  const sql = db();
  await sql`INSERT INTO learners(id) VALUES(${learner}) ON CONFLICT DO NOTHING`;
  await sql`INSERT INTO reminder_log(learner_id, kind) VALUES(${learner}, ${kind})`;
}

export async function sendReminders(origin: string, now = new Date()) {
  const result = { sent: 0, skipped: 0, failed: 0 };
  for (const c of await candidates(now)) {
    if (result.sent >= BATCH) break;
    if (!mayRemind(c, now)) continue;
    const reminder = await reminderFor(c, origin);
    // Started recently: only a ready certificate is worth an email this early.
    if (c.started && c.quietDays < QUIET_DAYS.continue && reminder?.kind !== "certificate") continue;
    if (!reminder) {
      // Nothing useful to say (for example, waiting for new lessons). Counted
      // so we don't look again until they're active.
      await log(c.id, "skipped");
      result.skipped++;
      continue;
    }
    const stop = `${origin}/email/unsubscribe?t=${encodeURIComponent(unsubscribeToken(c.id))}`;
    const ok = await sendNotice({
      to: c.email,
      subject: reminder.subject,
      heading: reminder.heading,
      message: reminder.message,
      action: reminder.action,
      footer: { text: "You're getting this because you have a Buggle Learn account. We send a reminder at most every two weeks.", link: { label: "Stop reminder emails", url: stop } },
      headers: { "List-Unsubscribe": `<${origin}/api/email/unsubscribe?t=${encodeURIComponent(unsubscribeToken(c.id))}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    if (ok) {
      await log(c.id, reminder.kind);
      result.sent++;
    } else result.failed++;
  }
  return result;
}

// ---------------------------------------------------------------------------
// The Monday summary for the team

export async function summaryOn(adminId: string) {
  const [row] = await db()`SELECT weekly_summary FROM admin_email_prefs WHERE admin_id = ${adminId}`;
  return row ? (row.weekly_summary as boolean) : true;
}

export async function setSummary(adminId: string, on: boolean) {
  await db()`INSERT INTO admin_email_prefs(admin_id, weekly_summary) VALUES(${adminId}, ${on})
    ON CONFLICT (admin_id) DO UPDATE SET weekly_summary = EXCLUDED.weekly_summary, updated_at = now()`;
}

/** The summary's text, from the same numbers as the "How we're doing" page. */
export function summaryText(report: Awaited<ReturnType<typeof weeklyReport>>) {
  const line = (h: (typeof report.headline)[number]) => {
    const value = h.money ? money(h.now, report.currency) : String(h.now);
    const diff = change(h.now, h.before);
    return `• ${h.label}: ${value}${diff === null ? "" : ` (${diff >= 0 ? "up" : "down"} ${Math.abs(diff)}%)`}`;
  };
  const worst = report.steps.find((s) => s.biggestDrop);
  const parts = [
    "The last 7 days, compared with the 7 before:",
    report.headline.map(line).join("\n"),
    worst ? `Where learners stop: the biggest drop is at ${worst.label}, "${worst.title}". ${worst.kept}% of learners who passed the lesson before passed this one.` : null,
    report.leastHelpful.length
      ? `Lessons to look at:\n${report.leastHelpful
          .slice(0, 3)
          .map((s) => `• ${s.title}: ${s.percent}% said it was helpful (${s.answers} answers)`)
          .join("\n")}`
      : null,
    report.supportOpen ? `${report.supportOpen} support ${report.supportOpen === 1 ? "request needs" : "requests need"} a reply.` : "No support requests are waiting.",
  ];
  return parts.filter(Boolean).join("\n\n");
}

/**
 * Sends the summary once a week (weeks start on Monday, UTC) to every admin who
 * wants it. The daily job runs it, so it normally goes out on Monday; if that
 * fails, the next day's run tries again.
 */
export async function sendWeeklySummary(origin: string, now = new Date()) {
  const week = mondayOf(now).toISOString().slice(0, 10);
  const sql = db();
  const [claimed] = await sql`INSERT INTO weekly_summaries(week) VALUES(${week}) ON CONFLICT DO NOTHING RETURNING week`;
  if (!claimed) return { sent: 0, reason: "already sent" as const };
  const admins = await sql`SELECT a.email FROM "admin_user" a LEFT JOIN admin_email_prefs p ON p.admin_id = a.id WHERE coalesce(p.weekly_summary, true)`;
  if (!admins.length) return { sent: 0, reason: "no admins" as const };
  const report = await weeklyReport({ now });
  const ok = await sendNotice({
    to: admins.map((a) => a.email as string),
    subject: `Buggle Learn this week: ${report.headline[0].now} new learners, ${report.headline[2].now} certificates`,
    heading: "How we're doing",
    message: summaryText(report),
    action: { label: "Open the full report", url: `${origin}/admin/report` },
    footer: { text: "Sent every Monday to the Buggle Learn team. Turn it off in the admin area, under Team." },
  });
  if (!ok) {
    // Let tomorrow's run try again.
    await sql`DELETE FROM weekly_summaries WHERE week = ${week}`;
    return { sent: 0, reason: "email failed" as const };
  }
  await sql`UPDATE weekly_summaries SET recipients = ${admins.length} WHERE week = ${week}`;
  return { sent: admins.length, reason: "sent" as const };
}
