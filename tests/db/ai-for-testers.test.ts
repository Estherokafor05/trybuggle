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
  test("loads every chapter as a draft Deep Dive course, and loading again changes nothing", async () => {
    const first = await loader.loadAiForTesters();
    assert.equal(first.madeCourse, true);
    const titles = loader.CHAPTERS.map((c) => c.title);
    assert.equal(titles.length, 7);
    assert.deepEqual(first.added, titles);

    const [course] = (await db.query<Record<string, unknown>>(`SELECT * FROM courses WHERE id = $1`, [first.courseId])).rows;
    assert.deepEqual([course.title, course.status, course.kind, course.free_chapters, course.is_foundation], ["AI for Testers", "draft", "deep_dive", 1, false]);

    const outline = (await builder.courseOutlineFor(admin, first.courseId))!;
    assert.deepEqual(outline.sections.map((s) => s.title), titles);
    const units = outline.sections.flatMap((s) => s.items);
    const all = loader.CHAPTERS.flatMap((c, ci) => c.units.map((u) => ({ ...u, chapter: ci + 1 })));
    assert.equal(units.length, all.length);

    for (const [i, unit] of all.entries()) {
      const lesson = (await builder.lessonFor(admin, units[i].id))!;
      assert.equal(lesson.title, unit.title);
      assert.equal(lesson.layout, "two");
      // Chapter 1 works on phones; after that, only the labs and the capstone need a computer.
      const hands = /^(Lab|Capstone): /.test(unit.title);
      assert.equal(lesson.computerOnly, unit.chapter > 1 && hands, unit.title);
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
    ok(await builder.renameSection(admin, outline.sections[0].id, titles[0]));
    const again = await loader.loadAiForTesters();
    assert.deepEqual([again.courseId, again.madeCourse, again.added, again.kept], [first.courseId, false, [], titles]);
    const [{ n }] = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM course_items WHERE course_id = $1`, [first.courseId])).rows;
    assert.equal(n, units.length);

    // Published on a test site when asked: in the Deep Dive, Chapter 1 free.
    await loader.publishAiForTesters();
    const [published] = (await db.query<Record<string, unknown>>(`SELECT status, kind, free_chapters FROM courses WHERE id = $1`, [first.courseId])).rows;
    assert.deepEqual([published.status, published.kind, published.free_chapters], ["published", "deep_dive", 1]);
  });

  test("a load that was stopped part-way is finished properly by the next run", async () => {
    const [{ id: courseId }] = (await db.query<{ id: string }>(`SELECT id FROM courses WHERE title = 'AI for Testers'`)).rows;
    const last = loader.CHAPTERS[loader.CHAPTERS.length - 1];
    const [section] = (await db.query<{ id: string }>(`SELECT id FROM course_sections WHERE course_id = $1 AND title = $2`, [courseId, last.title])).rows;
    // As a stopped run leaves it: the chapter still marked as loading, with only some of its lessons.
    await db.query(`UPDATE course_sections SET title = title || $2 WHERE id = $1`, [section.id, loader.LOADING]);
    const [{ id: firstItem }] = (await db.query<{ id: string }>(`SELECT id FROM course_items WHERE section_id = $1 ORDER BY position LIMIT 1`, [section.id])).rows;
    await db.query(`DELETE FROM course_items WHERE section_id = $1 AND id <> $2`, [section.id, firstItem]);

    const out = await loader.loadAiForTesters();
    assert.deepEqual(out.removedUnfinished, [last.title]);
    assert.deepEqual(out.added, [last.title]);
    assert.equal(out.kept.length, loader.CHAPTERS.length - 1);
    const outline = (await builder.courseOutlineFor(admin, courseId))!;
    assert.deepEqual(outline.sections.map((s) => s.title), loader.CHAPTERS.map((c) => c.title), "back in order, with no loading mark");
    assert.equal(outline.sections[outline.sections.length - 1].items.length, last.units.length);
    const [{ n }] = (await db.query<{ n: number }>(`SELECT count(*)::int AS n FROM course_sections WHERE title LIKE $1`, [`%${loader.LOADING}`])).rows;
    assert.equal(n, 0);
  });

  test("lessons are filled several at a time without mixing up their blocks", async () => {
    // The first test ran with one connection. Each lesson's blocks must stay in its own order with more.
    const [{ id: courseId }] = (await db.query<{ id: string }>(`SELECT id FROM courses WHERE title = 'AI for Testers'`)).rows;
    const outline = (await builder.courseOutlineFor(admin, courseId))!;
    const units = loader.CHAPTERS.flatMap((c) => c.units);
    for (const [i, item] of outline.sections.flatMap((s) => s.items).entries()) {
      const lesson = (await builder.lessonFor(admin, item.id))!;
      assert.deepEqual(lesson.blocks.filter((b) => b.kind === "part").map((b) => b.data.title), units[i].steps.map((s) => s.title), units[i].title);
    }
    assert.equal(loader.AT_ONCE, 8);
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
