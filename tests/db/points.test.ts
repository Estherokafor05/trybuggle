// Inviting friends, and opening Deep Dive courses with points, against a real
// in-memory Postgres.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 60000 + Math.floor(Math.random() * 900);
let db: PGlite;
let server: PGLiteSocketServer;
let points: typeof import("../../src/server/points");
let rewards: typeof import("../../src/server/rewards");
let builder: typeof import("../../src/server/builder");
let deep: typeof import("../../src/server/deep-dive");

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  // The migrations run again on every deploy, so running them twice must be safe.
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  points = await import("../../src/server/points");
  rewards = await import("../../src/server/rewards");
  builder = await import("../../src/server/builder");
  deep = await import("../../src/server/deep-dive");
});
after(async () => {
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});

const admin = { kind: "admin" as const, email: "admin@example.com" };
function ok<T extends object>(value: T | { error: string }): T {
  if ("error" in value && value.error) throw new Error(value.error);
  return value as T;
}
function failed(value: object): string {
  assert.ok("error" in value, `expected an error, got ${JSON.stringify(value)}`);
  return (value as { error: string }).error;
}
async function person(name = "Ada Obi", verified = true) {
  const id = randomUUID();
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified") VALUES($1, $2, $3, $4)`, [id, name, `${id}@example.com`, verified]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return id;
}
/** The learner passes a knowledge check (10 points, or 15 on a first try). */
async function passCheck(learner: string, at = "now()") {
  const slug = `lesson-${randomUUID().slice(0, 8)}`;
  await db.query(`INSERT INTO learning_lessons(slug, title) VALUES($1, $1) ON CONFLICT DO NOTHING`, [slug]);
  await db.query(
    `INSERT INTO assessment_attempts(id, learner_id, lesson_slug, assessment_version, submission_key, answers, correct_count, question_count, feedback, pass_percent, created_at)
     VALUES($1, $2, $3, 1, $4, '{}', 5, 5, '[]', 70, ${at})`,
    [randomUUID(), learner, slug, randomUUID()],
  );
}
async function deepCourse(title: string) {
  const { id } = ok(await builder.createCourse(admin, title));
  const outline = (await builder.courseOutlineFor(admin, id))!;
  const unit = ok(await builder.addItem(admin, outline.sections[0].id, "A unit"));
  const block = ok(await builder.addBlock(admin, unit.id, "text"));
  const f = new FormData();
  f.set("body", "Read this.");
  ok(await builder.updateBlock(admin, block.id, f));
  ok(await builder.updateCourseType(admin, id, { kind: "deep_dive", foundation: false, freeChapters: "0", position: "3" }));
  ok(await builder.updateCourse(admin, id, { title, summary: "", status: "published" }));
  return { id, slug: (await builder.courseOutlineFor(admin, id))!.slug };
}
const total = async (learner: string) => (await rewards.myRewards(learner)).total;

describe("invite links", () => {
  test("each learner has one code that stays the same, and typed codes are checked", async () => {
    const ada = await person();
    const code = await points.inviteCode(ada);
    assert.match(code, /^[2-9a-hjkmnp-z]{8}$/);
    assert.equal(await points.inviteCode(ada), code);
    assert.equal(points.cleanInviteCode(` ${code.toUpperCase()} `), code);
    assert.equal(points.cleanInviteCode("short"), null);
    assert.equal(points.cleanInviteCode("<script>"), null);
    assert.deepEqual(await points.inviter(code), { id: ada, firstName: "Ada" });
    assert.equal(await points.inviter("zzzzzzzz"), null);
  });

  test("a new account is recorded once, never as its own inviter", async () => {
    const ada = await person();
    const code = await points.inviteCode(ada);
    const ben = await person("Ben Eze");
    assert.equal(await points.recordInvite(ada, code), false, "not yourself");
    assert.equal(await points.recordInvite(ben, "nope"), false);
    assert.equal(await points.recordInvite(ben, code), true);
    const chi = await person("Chi");
    assert.equal(await points.recordInvite(ben, await points.inviteCode(chi)), false, "only one inviter");
    const mine = await points.myInvites(ada);
    assert.equal(mine.joined, 1);
    assert.equal(mine.counted, 0);
  });

  test("the inviter earns points once the friend has confirmed their email and passed a check", async () => {
    const ada = await person();
    const code = await points.inviteCode(ada);
    const before = await total(ada);

    const unconfirmed = await person("Dan", false);
    await points.recordInvite(unconfirmed, code);
    await passCheck(unconfirmed);
    assert.equal(await total(ada), before, "no points until the friend confirms their email");

    const ben = await person("Ben");
    await points.recordInvite(ben, code);
    assert.equal(await total(ada), before, "no points until the friend passes a check");
    await passCheck(ben);
    assert.equal(await total(ada), before + points.POINTS.invite);
    const mine = await points.myInvites(ada);
    assert.equal(mine.joined, 2);
    assert.equal(mine.counted, 1);

    await db.query(`UPDATE auth_user SET "emailVerified" = true WHERE id = $1`, [unconfirmed]);
    assert.equal(await total(ada), before + 2 * points.POINTS.invite);
    const board = await rewards.leaderboard(ada, { period: "all" });
    assert.equal(board.you?.points, before + 2 * points.POINTS.invite);
  });

  test(`at most ${10} friends a month earn points`, async () => {
    assert.equal(points.INVITES_PER_MONTH, 10);
    const ada = await person();
    const code = await points.inviteCode(ada);
    for (let i = 0; i < 12; i++) {
      const friend = await person(`Friend ${i}`);
      await points.recordInvite(friend, code);
      await passCheck(friend);
    }
    assert.equal(await total(ada), 10 * points.POINTS.invite);
    // A friend who passes next month counts again.
    const later = await person("Later");
    await points.recordInvite(later, code);
    await passCheck(later, "now() + interval '40 days'");
    assert.equal(await total(ada), 11 * points.POINTS.invite);
  });
});

describe("opening courses with points", () => {
  test("an admin sets the points; a learner with enough opens the course for good, keeping their leaderboard total", async () => {
    const course = await deepCourse("AI for Point Collectors");
    const learner = await person();
    assert.match(failed(await points.openWithPoints(learner, course.slug)), /can't be opened with points/);
    assert.equal(await points.pointsOffer(learner, course.id), null);

    assert.match(
      failed(await builder.updateCourseType(admin, course.id, { kind: "deep_dive", foundation: false, freeChapters: "0", position: "3", pointsToOpen: "1.5" })),
      /whole number/,
    );
    ok(await builder.updateCourseType(admin, course.id, { kind: "deep_dive", foundation: false, freeChapters: "0", position: "3", pointsToOpen: "40" }));
    assert.equal((await builder.courseOutlineFor(admin, course.id))!.pointsToOpen, 40);

    await passCheck(learner); // 15 points
    assert.deepEqual(await points.pointsOffer(learner, course.id), { cost: 40, balance: 15 });
    assert.match(failed(await points.openWithPoints(learner, course.slug)), /needs 40 points\. You have 15/);
    await passCheck(learner);
    await passCheck(learner); // 45 points
    const opened = ok(await points.openWithPoints(learner, course.slug));
    assert.deepEqual(opened, { slug: course.slug, title: "AI for Point Collectors", points: 40 });
    assert.equal(await deep.entitlement(learner, course.id), "course");
    assert.equal(await points.pointsToSpend(learner), 5);
    assert.equal(await total(learner), 45, "the leaderboard total stays the same");
    assert.match(failed(await points.openWithPoints(learner, course.slug)), /already have/);
    const [listed] = (await points.pointsCourses(learner)).filter((c) => c.id === course.id);
    assert.equal(listed.has, true);
    const [e] = (await db.query<{ source: string; ends_at: Date | null }>(`SELECT source, ends_at FROM course_entitlements WHERE learner_id = $1`, [learner])).rows;
    assert.equal(e.source, "points");
    assert.equal(e.ends_at, null, "kept for good");
  });

  test("points can't be spent twice at the same time", async () => {
    const a = await deepCourse("AI Twice One");
    const b = await deepCourse("AI Twice Two");
    for (const c of [a, b]) ok(await builder.updateCourseType(admin, c.id, { kind: "deep_dive", foundation: false, freeChapters: "0", position: "3", pointsToOpen: "30" }));
    const learner = await person();
    await passCheck(learner);
    await passCheck(learner); // 30 points: enough for one course
    const results = await Promise.all([points.openWithPoints(learner, a.slug), points.openWithPoints(learner, b.slug)]);
    assert.equal(results.filter((r) => !("error" in r)).length, 1);
    assert.equal(await points.pointsToSpend(learner), 0);
  });

  test("short courses never keep points, and empty means not with points", async () => {
    const course = await deepCourse("AI Short Again");
    ok(await builder.updateCourseType(admin, course.id, { kind: "deep_dive", foundation: false, freeChapters: "0", position: "3", pointsToOpen: "10" }));
    ok(await builder.updateCourseType(admin, course.id, { kind: "short", foundation: false, freeChapters: "0", position: "3", pointsToOpen: "10" }));
    assert.equal((await builder.courseOutlineFor(admin, course.id))!.pointsToOpen, null);
    ok(await builder.updateCourseType(admin, course.id, { kind: "deep_dive", foundation: false, freeChapters: "0", position: "3", pointsToOpen: "" }));
    assert.equal((await builder.courseOutlineFor(admin, course.id))!.pointsToOpen, null);
    assert.deepEqual(points.parsePointsToOpen("  "), { points: null });
    assert.match(failed(points.parsePointsToOpen("0")), /from 1/);
    assert.match(failed(points.parsePointsToOpen("2000000")), /1,000,000/);
  });
});
