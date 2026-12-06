// Essentials lessons made in the lesson builder: starting one, what it needs
// before learners see it, and that it counts like any other Essentials lesson.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { planCourse, writeCourse } from "../../src/server/course-import";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 61000 + Math.floor(Math.random() * 900);
let db: PGlite;
let server: PGLiteSocketServer;
let ess: typeof import("../../src/server/essentials-builder");
let builder: typeof import("../../src/server/builder");
let checks: typeof import("../../src/server/checks");
let progression: typeof import("../../src/server/progression");
let editor: typeof import("../../src/server/question-editor");
let course: typeof import("../../courses/ai-literacy/index");

const importCourse = () =>
  db.transaction((tx) => writeCourse({ query: async (text, params) => (await tx.query<Record<string, unknown>>(text, params)).rows }, planCourse()));

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  await importCourse();
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  ess = await import("../../src/server/essentials-builder");
  builder = await import("../../src/server/builder");
  checks = await import("../../src/server/checks");
  progression = await import("../../src/server/progression");
  editor = await import("../../src/server/question-editor");
  course = await import("../../courses/ai-literacy/index");
});
after(async () => {
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});

const admin = { kind: "admin" as const, email: "admin@example.com" };
const err = (v: unknown) => (v as { error: string }).error;
const SLUG = "mum-its-me";
const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

test("only Essentials lessons that aren't in the course files can be built", async () => {
  assert.match(err(await ess.startEssentialsLesson("not-a-lesson")), /isn't part of the Essentials course/);
  assert.match(err(await ess.startEssentialsLesson("the-volunteer-list")), /already made in the course files/);
  assert.equal(ess.essentialsLesson(SLUG)?.label, "Episode 3.2");
});

test("an admin builds Episode 3.2; it needs content and a check before learners see it, then counts like any lesson", async () => {
  const started = await ess.startEssentialsLesson(SLUG);
  assert.ok("itemId" in started);
  const { itemId } = started as { itemId: string; courseId: string };
  // Starting again is harmless.
  assert.deepEqual(await ess.startEssentialsLesson(SLUG), started);

  // Organisations can't touch it, and it can't be renamed or deleted from the builder.
  const org = { kind: "org" as const, orgId: randomUUID(), userId: "x" };
  assert.ok("error" in (await builder.addBlock(org, itemId, "text")));
  assert.equal(await builder.deleteItem(admin, itemId), false);
  ok(await builder.updateItem(admin, itemId, { title: "Renamed", summary: "", minutes: "6" }));
  const lesson = (await builder.lessonFor(admin, itemId))!;
  assert.equal(lesson.title, "Mum, It's Me", "the title comes from the course plan");
  assert.equal(lesson.minutes, 6);
  assert.equal(lesson.essentials?.label, "Episode 3.2");

  assert.match(err(await ess.setEssentialsPublished(SLUG, true)), /Add some content/);
  const block = ok(await builder.addBlock(admin, itemId, "explain"));
  ok(await builder.updateBlock(admin, block.id, form({ idea: "A cloned voice can sound like someone you love.", body: "A few seconds is enough." })));
  assert.match(err(await ess.setEssentialsPublished(SLUG, true)), /Add a knowledge check/);

  // Its check is the Essentials check for this lesson.
  const checkId = (await builder.ensureCheck(admin, itemId, 1))!;
  await editor.saveQuestions(checkId, admin.email, [
    { key: "q1", prompt: "What do you do first?", options: [{ id: "a", text: "Call back on a number you know" }, { id: "b", text: "Pay" }], correct: "a", explanation: "Check first." },
  ]);
  const a = await db.query<{ legacy_key: string }>(`SELECT legacy_key FROM assessments WHERE id = $1`, [checkId]);
  assert.equal(a.rows[0].legacy_key, SLUG);

  // Hidden: not on the learning path yet.
  await ess.loadEssentialsLessons(true);
  assert.equal(course.lessonReady(SLUG), false);
  assert.equal(checks.lessonCheck(SLUG), null);

  ok(await ess.setEssentialsPublished(SLUG, true));
  assert.equal(course.lessonReady(SLUG), true);
  assert.ok(progression.coursePath().some((s) => s.id === SLUG));
  assert.equal(course.journeyFor("staying-safe-with-ai").find((s) => s.id === SLUG)?.duration, "6 minutes");
  const content = (await ess.essentialsLessonContent(SLUG))!;
  assert.equal(content.blocks[0].type, "explain");

  // A learner passes its check, and it counts as a passed step.
  const learner = randomUUID();
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [learner]);
  const ref = checks.lessonCheck(SLUG)!;
  const wrong = await checks.submitCheck(ref, learner, { version: 1, submissionKey: randomUUID(), answers: { q1: "b" } });
  assert.equal(wrong.data?.passed, false);
  const right = await checks.submitCheck(ref, learner, { version: 1, submissionKey: randomUUID(), answers: { q1: "a" } });
  assert.equal(right.data?.passed, true);
  assert.ok((await progression.passedSteps(learner)).has(`staying-safe-with-ai/${SLUG}`));

  // Importing the course files again keeps the builder's blocks.
  await importCourse();
  assert.equal((await builder.lessonFor(admin, itemId))!.blocks.length, 1);

  // Hidden again: off the path, results kept.
  ok(await ess.setEssentialsPublished(SLUG, false));
  assert.equal(course.lessonReady(SLUG), false);
  const [kept] = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM assessment_attempts WHERE lesson_slug = $1`, [SLUG])).rows;
  assert.equal(kept.n, 2);

  const state = (await ess.essentialsBuilderState()).get(SLUG)!;
  assert.deepEqual([state.published, state.blocks, state.questions], [false, 1, 1]);
});

function ok<T extends object>(value: T | { error: string }): T {
  if ("error" in value && value.error) throw new Error(value.error);
  return value as T;
}
