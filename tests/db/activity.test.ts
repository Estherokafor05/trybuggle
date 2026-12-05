// The learner and organisation activity log: what's recorded, how admins
// filter it, "last seen", and that nobody can change or delete it.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 59000 + Math.floor(Math.random() * 900);
let db: PGlite;
let server: PGLiteSocketServer;
let act: typeof import("../../src/server/activity");
let accounts: typeof import("../../src/server/accounts");

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  act = await import("../../src/server/activity");
  accounts = await import("../../src/server/accounts");
});
after(async () => {
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});

async function person(name: string) {
  const id = randomUUID();
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified") VALUES($1, $2, $3, true)`, [id, name, `${name.split(" ")[0].toLowerCase()}-${id.slice(0, 6)}@example.com`]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return id;
}
const emailOf = async (id: string) => (await db.query<{ email: string }>(`SELECT email FROM auth_user WHERE id = $1`, [id])).rows[0].email;

test("each action is saved with the learner's email, the organisation's name and the details", async () => {
  const ada = await person("Ada Obi");
  const [org] = (await db.query<{ id: string }>(`INSERT INTO organisations(slug, name, created_by) VALUES('acme-log', 'Acme Learning', $1) RETURNING id`, [ada])).rows;
  await db.query(`INSERT INTO organisation_members(org_id, user_id, role) VALUES($1, $2, 'owner')`, [org.id, ada]);
  await act.track("signin", { user: ada, details: { method: "Email and password" } });
  await act.track("lesson.completed", { user: ada, target: "ai-basics/what-is-ai", details: { course: "ai-basics" } });
  await act.track("org.invite_sent", { user: ada, org: org.id, target: "bola@example.com", details: { role: "member" } });
  // Failed sign-ins have no account, only the email that was typed.
  await act.track("signin.failed", { email: "  Someone@Example.com ", details: { reason: "INVALID_EMAIL_OR_PASSWORD" } });

  const mine = await act.listActivity({ user: ada });
  assert.deepEqual(mine.entries.map((e) => e.action), ["org.invite_sent", "lesson.completed", "signin"]);
  assert.equal(mine.entries[0].email, await emailOf(ada));
  assert.equal(mine.entries[0].orgName, "Acme Learning");
  assert.equal(mine.entries[2].details.method, "Email and password");

  const failed = await act.listActivity({ kind: "failed" });
  assert.equal(failed.entries[0].email, "someone@example.com");
  assert.equal(failed.entries[0].user, null);

  assert.deepEqual((await act.listActivity({ kind: "learning", user: ada })).entries.map((e) => e.action), ["lesson.completed"]);
  assert.deepEqual((await act.listActivity({ kind: "signins", user: ada })).entries.map((e) => e.action), ["signin"]);
  const orgOnly = await act.listActivity({ scope: "orgs" });
  assert.ok(orgOnly.entries.every((e) => e.org));
  assert.deepEqual((await act.listActivity({ scope: "orgs", org: org.id, kind: "members" })).entries.map((e) => e.action), ["org.invite_sent"]);
  assert.equal((await act.listActivity({ q: "acme learn" })).entries[0].action, "org.invite_sent");
  // Search is plain text: % and _ match only themselves.
  assert.equal((await act.listActivity({ q: "%" })).entries.length, 0);

  const page = await act.listActivity({ limit: 2 });
  assert.equal(page.entries.length, 2);
  assert.equal(page.hasMore, true);
});

test("last seen is saved at most every five minutes; lesson opens are logged once per half hour", async () => {
  const bola = await person("Bola Ade");
  const lagos = { ip: "102.89.34.17", country: "NG", region: "LA", city: "Lagos", device: "Chrome on Windows" };
  await act.touchLastSeen(bola, lagos);
  await act.touchLastSeen(bola, { ...lagos, city: "Abuja" });
  let mine = await act.learnerActivity(bola);
  assert.equal(mine.lastSeen?.city, "Lagos");
  assert.equal(mine.lastSeen?.device, "Chrome on Windows");
  await db.query(`UPDATE learners SET last_seen_at = now() - interval '6 minutes' WHERE id = $1`, [bola]);
  await act.touchLastSeen(bola, { ...lagos, city: "Abuja" });
  mine = await act.learnerActivity(bola);
  assert.equal(mine.lastSeen?.city, "Abuja");

  await act.trackView(bola, "lesson.opened", "m1/lesson-1", { title: "What is AI?" });
  await act.trackView(bola, "lesson.opened", "m1/lesson-1", { title: "What is AI?" });
  await act.trackView(bola, "lesson.opened", "m1/lesson-2", { title: "AI at home" });
  mine = await act.learnerActivity(bola);
  assert.equal(mine.recent.filter((e) => e.action === "lesson.opened").length, 2);

  await act.track("signin", { user: bola });
  await act.track("signin.failed", { user: bola });
  mine = await act.learnerActivity(bola);
  assert.equal(mine.counts.signins, 1);
  assert.equal(mine.counts.failed, 1);

  const latest = await act.latestActivity();
  assert.equal(latest.learner?.user, bola);
  assert.ok(latest.online >= 1);
  assert.ok(latest.day.signins >= 1);
});

test("an organisation's page lists its activity and members by last visit", async () => {
  const owner = await person("Chi Eze");
  const member = await person("Dayo Lawal");
  const [org] = (await db.query<{ id: string }>(`INSERT INTO organisations(slug, name, created_by) VALUES('chi-team', 'Chi Team', $1) RETURNING id`, [owner])).rows;
  await db.query(`INSERT INTO organisation_members(org_id, user_id, role) VALUES($1, $2, 'owner'), ($1, $3, 'member')`, [org.id, owner, member]);
  await act.touchLastSeen(member, { ip: null, country: "GB", region: null, city: "Salford", device: "Safari on Mac" });
  await act.track("org.settings_saved", { user: owner, org: org.id, details: { name: "Chi Team" } });
  await db.query(`INSERT INTO admin_audit(admin_email, action, target, details) VALUES('another-admin@example.com', 'organisation.rename', $1, '{}')`, [org.id]);
  const o = await act.organisationActivity(org.id);
  assert.deepEqual(o.recent.map((e) => e.action), ["org.settings_saved"]);
  assert.equal(o.members[0].id, member);
  assert.equal(o.members[0].city, "Salford");
  assert.equal(o.members[1].lastSeen, null);
  assert.equal(o.byAdmins[0].action, "organisation.rename");
});

test("deleting an account keeps what happened but forgets who and where", async () => {
  const eve = await person("Eve Uche");
  await act.track("signin", { user: eve });
  await db.query(`UPDATE activity SET ip = NULL WHERE false`); // a no-op update is fine
  await db.query(`INSERT INTO activity(user_id, email, action, ip, city, region, device, country) VALUES($1, 'eve@example.com', 'signout', '1.2.3.4', 'Lagos', 'LA', 'Chrome on Windows', 'NG')`, [eve]);
  await accounts.deleteLearnerData(eve);
  const rows = (await db.query<{ email: string | null; ip: string | null; city: string | null; device: string | null; country: string | null; action: string }>(
    `SELECT email, ip, city, device, country, action FROM activity WHERE user_id = $1 ORDER BY id`,
    [eve],
  )).rows;
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => r.email === null && r.ip === null && r.city === null && r.device === null));
  assert.equal(rows[1].country, "NG");
});

test("nobody can change, delete or empty the activity log", async () => {
  const fay = await person("Fay Bello");
  await act.track("signin", { user: fay });
  await assert.rejects(db.query(`UPDATE activity SET action = 'signout' WHERE user_id = $1`, [fay]), /can't be changed or deleted/);
  await assert.rejects(db.query(`UPDATE activity SET email = 'other@example.com' WHERE user_id = $1`, [fay]), /can't be changed or deleted/);
  await assert.rejects(db.query(`DELETE FROM activity WHERE user_id = $1`, [fay]), /can't be changed or deleted/);
  await assert.rejects(db.query(`DELETE FROM activity`), /can't be changed or deleted/);
  await assert.rejects(db.query(`TRUNCATE activity`), /can't be changed or deleted/);
  assert.equal((await act.listActivity({ user: fay })).entries.length, 1);
});

test("who last used each part of the admin, and each admin's last action", async () => {
  await db.query(`INSERT INTO admin_audit(admin_email, action, details, city, country, device, created_at) VALUES
    ('Esther@example.com', 'builder.lesson_saved', '{}', 'Lagos', 'NG', 'Chrome on Windows', now() - interval '1 hour'),
    ('qa@example.com', 'builder.block_added', '{}', 'Abuja', 'NG', 'Firefox on Linux', now()),
    ('esther@example.com', 'pricing.offers', '{}', 'Lagos', 'NG', 'Chrome on Windows', now() - interval '2 hours')`);
  const areas = await act.adminAreasLastUsed();
  assert.equal(areas.builder?.admin, "qa@example.com");
  assert.equal(areas.builder?.city, "Abuja");
  assert.equal(areas.pricing?.action, "pricing.offers");
  assert.equal(areas.forum, null);
  const last = await act.adminsLastActive();
  assert.equal(last.get("esther@example.com")?.action, "builder.lesson_saved");
  assert.equal(last.get("qa@example.com")?.device, "Firefox on Linux");
});
