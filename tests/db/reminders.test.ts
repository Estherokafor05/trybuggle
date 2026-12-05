// Reminder emails to learners and the weekly summary for the team, against a
// real in-memory Postgres. Emails are captured instead of sent.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 60000 + Math.floor(Math.random() * 900);
const ORIGIN = "https://test.example";
const DAY = 86_400_000;
let db: PGlite;
let server: PGLiteSocketServer;
let reminders: typeof import("../../src/server/reminders");

type Sent = { to: string[]; subject: string; text: string; html: string; headers?: Record<string, string> };
let sent: Sent[] = [];
const realFetch = globalThis.fetch;

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  process.env.RESEND_API_KEY = "re_test_key";
  process.env.BETTER_AUTH_SECRET = "a-test-secret-that-is-long-enough";
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url).startsWith("https://api.resend.com/")) {
      sent.push(JSON.parse(String(init?.body)));
      return new Response("{}", { status: 200 });
    }
    return realFetch(url, init);
  }) as typeof fetch;
  reminders = await import("../../src/server/reminders");
});
after(async () => {
  globalThis.fetch = realFetch;
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});
beforeEach(() => {
  sent = [];
});

async function person(name: string, { daysAgo = 3, verified = true } = {}) {
  const id = randomUUID();
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified", "createdAt") VALUES($1, $2, $3, $4, now() - make_interval(days => $5))`, [
    id,
    name,
    `${name.toLowerCase().replace(/\W+/g, "")}-${id.slice(0, 4)}@example.com`,
    verified,
    daysAgo,
  ]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return id;
}
async function passed(learner: string, lesson: string, daysAgo: number) {
  await db.query(
    `INSERT INTO assessment_attempts(id, learner_id, lesson_slug, assessment_version, submission_key, answers, correct_count, feedback, created_at)
     VALUES($1, $2, $3, 1, $4, '{}', 9, '[]', now() - make_interval(days => $5))`,
    [randomUUID(), learner, lesson, randomUUID(), daysAgo],
  );
}
const to = (learner: string) => sent.filter((s) => s.text.includes(encodeURIComponent(reminders.unsubscribeToken(learner))));

test("the stop link only works for the person it was made for", () => {
  const token = reminders.unsubscribeToken("learner-123");
  assert.equal(reminders.learnerFromToken(token), "learner-123");
  const [id, mac] = token.split(".");
  assert.equal(reminders.learnerFromToken(`${Buffer.from("someone-else").toString("base64url")}.${mac}`), null);
  assert.equal(reminders.learnerFromToken(`${id}.${mac.slice(0, -1)}x`), null);
  for (const bad of [undefined, "", "nodot", "a.b.c", 42]) assert.equal(reminders.learnerFromToken(bad), null);
});

test("new learners who haven't started get one nudge, a second after two weeks, then no more", async () => {
  const ada = await person("Ada Obi", { daysAgo: 3 });
  const fresh = await person("Fresh", { daysAgo: 1 });
  const unverified = await person("Unverified", { daysAgo: 5, verified: false });

  let result = await reminders.sendReminders(ORIGIN);
  const [mail] = to(ada);
  assert.ok(mail, "Ada gets a reminder");
  assert.equal(mail.subject, "Your first AI lesson takes about 10 minutes");
  assert.match(mail.text, /Ready for your first lesson, Ada\?/);
  assert.match(mail.text, new RegExp(`${ORIGIN}/modules/`));
  assert.match(mail.text, /Stop reminder emails: https:\/\/test\.example\/email\/unsubscribe\?t=/);
  assert.match(mail.headers?.["List-Unsubscribe"] ?? "", /^<https:\/\/test\.example\/api\/email\/unsubscribe\?t=.+>$/);
  assert.equal(mail.headers?.["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
  assert.equal(to(fresh).length + to(unverified).length, 0);
  assert.ok(result.sent >= 1);

  // The same day again: nothing new for Ada.
  sent = [];
  await reminders.sendReminders(ORIGIN);
  assert.equal(to(ada).length, 0);

  // Two weeks later: one more. A month later: no more until she's active again.
  sent = [];
  await reminders.sendReminders(ORIGIN, new Date(Date.now() + 15 * DAY));
  assert.equal(to(ada).length, 1);
  sent = [];
  result = await reminders.sendReminders(ORIGIN, new Date(Date.now() + 40 * DAY));
  assert.equal(to(ada).length, 0);
  const [{ n }] = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM reminder_log WHERE learner_id = $1 AND kind = 'start'`, [ada])).rows;
  assert.equal(n, 2);
});

test("learners who stopped partway are told how close they are; recently active ones are left alone", async () => {
  const bo = await person("Bo", { daysAgo: 20 });
  await passed(bo, "what-counts-as-ai", 10);
  const cy = await person("Cy", { daysAgo: 20 });
  await passed(cy, "what-counts-as-ai", 3);

  await reminders.sendReminders(ORIGIN);
  const [mail] = to(bo);
  assert.ok(mail, "Bo gets a reminder");
  assert.match(mail.subject, /^You're \d+ lessons? from your certificate$/);
  assert.match(mail.text, /You've finished 1 of \d+ lessons/);
  assert.match(mail.text, /Continue learning: https:\/\/test\.example\/modules\//);
  assert.equal(to(cy).length, 0);
});

test("turning reminders off stops them", async () => {
  const di = await person("Di", { daysAgo: 4 });
  assert.equal(await reminders.remindersOn(di), true);
  await reminders.setReminders(di, false);
  assert.equal(await reminders.remindersOn(di), false);
  await reminders.sendReminders(ORIGIN);
  assert.equal(to(di).length, 0);
  await reminders.setReminders(di, true);
  await reminders.sendReminders(ORIGIN);
  assert.equal(to(di).length, 1);
});

test("the weekly summary goes to admins who want it, once a week", async () => {
  const admin = (email: string) =>
    db.query(`INSERT INTO "admin_user"(id, name, email, "emailVerified") VALUES($1, 'Admin', $2, true) RETURNING id`, [randomUUID(), email]).then((r) => (r.rows[0] as { id: string }).id);
  await admin("esther@example.com");
  const quiet = await admin("quiet@example.com");
  await reminders.setSummary(quiet, false);
  assert.equal(await reminders.summaryOn(quiet), false);

  const monday = new Date("2026-12-07T09:00:00Z");
  const first = await reminders.sendWeeklySummary(ORIGIN, monday);
  assert.deepEqual(first, { sent: 1, reason: "sent" });
  const [mail] = sent;
  assert.deepEqual(mail.to, ["esther@example.com"]);
  assert.match(mail.subject, /^Buggle Learn this week: \d+ new learners, \d+ certificates$/);
  assert.match(mail.text, /The last 7 days, compared with the 7 before:/);
  assert.match(mail.text, /• New learners: \d+/);
  assert.match(mail.text, /Open the full report: https:\/\/test\.example\/admin\/report/);

  assert.deepEqual(await reminders.sendWeeklySummary(ORIGIN, new Date("2026-12-08T09:00:00Z")), { sent: 0, reason: "already sent" });
  assert.equal((await reminders.sendWeeklySummary(ORIGIN, new Date("2026-12-14T09:00:00Z"))).reason, "sent");
});

test("a failed summary email is tried again the next day", async () => {
  globalThis.fetch = (async () => new Response("{}", { status: 500 })) as typeof fetch;
  try {
    assert.equal((await reminders.sendWeeklySummary(ORIGIN, new Date("2026-12-21T09:00:00Z"))).reason, "email failed");
  } finally {
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).startsWith("https://api.resend.com/")) {
        sent.push(JSON.parse(String(init?.body)));
        return new Response("{}", { status: 200 });
      }
      return realFetch(url, init);
    }) as typeof fetch;
  }
  assert.equal((await reminders.sendWeeklySummary(ORIGIN, new Date("2026-12-22T09:00:00Z"))).reason, "sent");
});
