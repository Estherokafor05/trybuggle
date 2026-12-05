// Lesson feedback and the "How we're doing" report, against a real in-memory Postgres.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 60000 + Math.floor(Math.random() * 900);
let db: PGlite;
let server: PGLiteSocketServer;
let feedback: typeof import("../../src/server/feedback");
let report: typeof import("../../src/server/admin-report");
let accounts: typeof import("../../src/server/accounts");
let builder: typeof import("../../src/server/builder");

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  feedback = await import("../../src/server/feedback");
  report = await import("../../src/server/admin-report");
  accounts = await import("../../src/server/accounts");
  builder = await import("../../src/server/builder");
});
after(async () => {
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});

async function person(name: string) {
  const id = randomUUID();
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified") VALUES($1, $2, $3, true)`, [id, name, `${id}@example.com`]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return id;
}
const lesson1 = { course: "ai-literacy", module: "ai-foundations", lesson: "what-counts-as-ai" };
const lesson2 = { course: "ai-literacy", module: "ai-foundations", lesson: "ai-in-your-day" };

async function pass(learner: string, lesson: string) {
  await db.query(
    `INSERT INTO assessment_attempts(id, learner_id, lesson_slug, assessment_version, submission_key, answers, correct_count, feedback)
     VALUES($1, $2, $3, 1, $4, '{}', 9, '[]')`,
    [randomUUID(), learner, lesson, randomUUID()],
  );
}

test("one answer per learner per lesson, which can be changed, with an optional comment", async () => {
  const ada = await person("Ada");
  assert.equal(await feedback.myFeedback(ada, lesson1), null);

  const first = await feedback.saveFeedback(ada, lesson1, { helpful: true });
  assert.ok("ok" in first && first.feedback.helpful === true && first.feedback.comment === null);

  // A comment, then changing the answer keeps the comment.
  await feedback.saveFeedback(ada, lesson1, { helpful: true, comment: "  The robot story made it click.  " });
  await feedback.saveFeedback(ada, lesson1, { helpful: false });
  const now = await feedback.myFeedback(ada, lesson1);
  assert.deepEqual([now?.helpful, now?.comment], [false, "The robot story made it click."]);

  // Clearing the comment.
  await feedback.saveFeedback(ada, lesson1, { helpful: false, comment: "" });
  assert.equal((await feedback.myFeedback(ada, lesson1))?.comment, null);
  const [{ n }] = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM lesson_feedback WHERE learner_id = $1`, [ada])).rows;
  assert.equal(n, 1);
});

test("bad answers and unknown lessons are refused", async () => {
  const bo = await person("Bo");
  assert.match(((await feedback.saveFeedback(bo, lesson1, { helpful: "yes" })) as { error: string }).error, /yes or no/);
  for (const where of [
    { course: "ai-literacy", module: "ai-foundations", lesson: "not-a-lesson" },
    { course: "ai-literacy", module: "not-a-module", lesson: "what-counts-as-ai" },
    { course: "ai-literacy", lesson: "what-counts-as-ai" },
    { course: "no-such-course", lesson: "anything" },
    { course: "Bad Slug!", lesson: "x" },
  ])
    assert.match(((await feedback.saveFeedback(bo, where, { helpful: true })) as { error: string }).error, /couldn't find/, JSON.stringify(where));
  assert.match(((await feedback.saveFeedback(bo, lesson1, { helpful: true, comment: "x".repeat(1001) })) as { error: string }).error, /under 1000/);
});

test("course-builder lessons: feedback only for lessons the learner can open", async () => {
  const cy = await person("Cy");
  const admin = { kind: "admin" as const, email: "admin@example.com" };
  const ok = <T extends object>(v: T | { error: string }): T => {
    if ("error" in v && v.error) throw new Error(v.error);
    return v as T;
  };
  const { id } = ok(await builder.createCourse(admin, "Spotting scams"));
  const section = (await builder.courseOutlineFor(admin, id))!.sections[0].id;
  for (const title of ["What a scam looks like", "What to do next"]) {
    const item = ok(await builder.addItem(admin, section, title));
    const block = ok(await builder.addBlock(admin, item.id, "text"));
    const f = new FormData();
    f.set("heading", "");
    f.set("body", "Scams rush you.");
    ok(await builder.updateBlock(admin, block.id, f));
    if (title.startsWith("What a")) await builder.ensureCheck(admin, item.id, 2);
  }
  ok(await builder.updateCourse(admin, id, { title: "Spotting scams", summary: "Stay safe.", status: "published" }));
  const slug = (await builder.courseOutlineFor(admin, id))!.slug;

  const view = (await (await import("../../src/server/builder-learn")).courseForLearner(slug, cy)) as { lessons: { slug: string }[] };
  const [one, two] = view.lessons.map((l) => l.slug);
  const first = await feedback.saveFeedback(cy, { course: slug, lesson: one }, { helpful: true });
  assert.ok("ok" in first, JSON.stringify(first));
  const [row] = (await db.query<{ lesson_title: string; module_slug: string | null }>(`SELECT lesson_title, module_slug FROM lesson_feedback WHERE learner_id = $1`, [cy])).rows;
  assert.deepEqual({ ...row }, { lesson_title: "What a scam looks like", module_slug: null });
  // The second lesson stays locked until the first one's check is passed.
  assert.match(((await feedback.saveFeedback(cy, { course: slug, lesson: two }, { helpful: true })) as { error: string }).error, /couldn't find/);
});

test("admins see lessons least helpful first, with comments, and deleting an account removes its feedback", async () => {
  const people = await Promise.all(["Di", "Ed", "Flo", "Gus"].map(person));
  for (const [i, p] of people.entries()) {
    await feedback.saveFeedback(p, lesson2, { helpful: i === 0, comment: i === 1 ? "Too long, and the quiz was confusing." : undefined });
    await feedback.saveFeedback(p, lesson1, { helpful: true });
  }
  const scores = await feedback.lessonScores();
  const two = scores.find((s) => s.lesson === lesson2.lesson)!;
  assert.equal(scores[0].lesson, lesson2.lesson);
  assert.deepEqual([two.answers, two.helpful, two.percent, two.needsWork, two.comments], [4, 1, 25, true, 1]);
  assert.equal(two.title, "AI Is Already in Your Day");
  assert.deepEqual((await feedback.lessonScores("attention")).map((s) => s.lesson), [lesson2.lesson]);
  assert.ok((await feedback.lessonScores("comments")).some((s) => s.lesson === lesson2.lesson));

  const comments = await feedback.feedbackComments({ course: "ai-literacy", lesson: lesson2.lesson });
  assert.deepEqual(comments.map((c) => [c.name, c.helpful, c.comment]), [["Ed", false, "Too long, and the quiz was confusing."]]);
  const totals = await feedback.feedbackTotals(30);
  assert.ok(totals.answers >= 8 && totals.percent !== null);
  assert.equal(feedback.lessonHref(two), "/modules/ai-foundations/lessons/ai-in-your-day");

  await accounts.deleteLearnerData(people[1]);
  assert.equal((await feedback.feedbackComments({ lesson: lesson2.lesson })).length, 0);
});

test("the report counts each week, the last 7 days, and finds where learners stop", async () => {
  const learners = await Promise.all(Array.from({ length: 6 }, (_, i) => person(`R${i}`)));
  // Six pass lesson 1, four pass lesson 2, one passes lesson 3.
  for (const l of learners) await pass(l, "what-counts-as-ai");
  for (const l of learners.slice(0, 4)) await pass(l, "ai-in-your-day");
  await pass(learners[0], "ai-in-your-day"); // A second pass doesn't count twice.
  await pass(learners[0], "before-chatgpt");
  await db.query(`INSERT INTO support_tickets(email, category, subject) VALUES('a@example.com', 'other', 'Hello there')`);

  const r = await report.weeklyReport({ weeks: 8 });
  assert.equal(r.weeks.length, 8);
  assert.ok(r.weeks[0].current && !r.weeks[1].current);
  assert.equal(r.weeks[0].start, report.mondayOf(new Date()).toISOString().slice(0, 10));
  assert.equal(r.weeks[0].lessonsFinished, 11);
  assert.equal(r.weeks[0].activeLearners, 6);
  assert.equal(r.weeks[0].support, 1);
  const newLearners = r.headline.find((h) => h.label === "New learners")!;
  assert.ok(newLearners.now >= 6 && newLearners.before === 0);

  const steps = r.steps.map((s) => [s.slug, s.learners, s.kept]);
  assert.deepEqual(steps.slice(0, 3), [
    ["what-counts-as-ai", 6, null],
    ["ai-in-your-day", 4, 67],
    ["before-chatgpt", 1, 25],
  ]);
  assert.equal(r.steps.find((s) => s.biggestDrop)?.slug, "before-chatgpt");
  assert.equal(r.steps.length, 3);
  assert.ok(r.leastHelpful.some((s) => s.lesson === "ai-in-your-day"));
  assert.equal(report.money(2900), "$29");
  assert.equal(report.money(1999), "$19.99");
});
