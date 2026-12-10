// AI for Testers content loads into the lesson builder: every block passes the
// builder's checks, and loading again changes nothing.
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { after, before, describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 63000 + Math.floor(Math.random() * 1000);
let db: PGlite;
let server: PGLiteSocketServer;
let loader: typeof import("../../scripts/ai-for-testers/load");
let builder: typeof import("../../src/server/builder");

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  loader = await import("../../scripts/ai-for-testers/load");
  builder = await import("../../src/server/builder");
});

after(async () => {
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});

const admin = { kind: "admin" as const, email: "admin@example.com" };

describe("AI for Testers", () => {
  test("loads Chapter 1 as a draft Deep Dive course, and loading again changes nothing", async () => {
    const first = await loader.loadAiForTesters();
    assert.equal(first.madeCourse, true);
    assert.deepEqual(first.added, ["Why testing is changing"]);

    const [course] = (await db.query<Record<string, unknown>>(`SELECT * FROM courses WHERE id = $1`, [first.courseId])).rows;
    assert.deepEqual([course.title, course.status, course.kind, course.free_chapters, course.is_foundation], ["AI for Testers", "draft", "deep_dive", 1, false]);

    const outline = (await builder.courseOutlineFor(admin, first.courseId))!;
    assert.deepEqual(outline.sections.map((s) => s.title), ["Why testing is changing"]);
    const units = outline.sections[0].items;
    assert.equal(units.length, loader.CHAPTERS[0].units.length);

    for (const [i, unit] of loader.CHAPTERS[0].units.entries()) {
      const lesson = (await builder.lessonFor(admin, units[i].id))!;
      assert.equal(lesson.title, unit.title);
      assert.equal(lesson.layout, "two");
      // Chapter 1 works on phones.
      assert.equal(lesson.computerOnly, false);
      const parts = lesson.blocks.filter((b) => b.kind === "part").map((b) => b.data.title);
      assert.deepEqual(parts, unit.steps.map((s) => s.title));
      assert.ok(lesson.blocks.every((b) => b.route === "explore"));
      const [{ n }] = (await db.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM assessment_questions q JOIN assessments a ON a.id = q.assessment_id WHERE a.item_id = $1`,
        [units[i].id],
      )).rows;
      assert.equal(n, unit.check.length, `${unit.title}: knowledge check`);
    }

    // Loading again adds nothing, and keeps edits made in the builder.
    ok(await builder.renameSection(admin, outline.sections[0].id, "Why testing is changing"));
    const again = await loader.loadAiForTesters();
    assert.deepEqual([again.courseId, again.madeCourse, again.added, again.kept], [first.courseId, false, [], ["Why testing is changing"]]);
    const [{ n }] = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM course_items WHERE course_id = $1`, [first.courseId])).rows;
    assert.equal(n, units.length);

    // Published on a test site when asked: in the Deep Dive, Chapter 1 free.
    await loader.publishAiForTesters();
    const [published] = (await db.query<Record<string, unknown>>(`SELECT status, kind, free_chapters FROM courses WHERE id = $1`, [first.courseId])).rows;
    assert.deepEqual([published.status, published.kind, published.free_chapters], ["published", "deep_dive", 1]);
  });

  test("every knowledge check question has a valid right answer", () => {
    for (const unit of loader.CHAPTERS.flatMap((c) => c.units))
      for (const q of unit.check) {
        assert.ok(q.correct >= 0 && q.correct < q.options.length, `${unit.title}: ${q.prompt}`);
        assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, q.options.length, `${unit.title}: ${q.prompt}`);
        assert.ok(q.prompt.length >= 5 && q.prompt.length <= 500 && q.explanation.length >= 10 && q.explanation.length <= 1000);
        assert.ok(q.options.every((o) => o.length <= 200));
      }
  });
});

function ok<T extends object>(value: T | { error: string }): T {
  if ("error" in value && value.error) throw new Error(value.error);
  return value as T;
}
