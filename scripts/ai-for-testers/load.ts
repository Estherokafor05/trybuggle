// Loads AI for Testers into the lesson builder as a draft Deep Dive course,
// one chapter at a time, so it can be reviewed and edited in the builder
// before it is published.
//
// Safe to run again: the course is made only if there is none, and a chapter
// is added only if the course has no chapter with that title. Nothing that is
// already there is changed, so edits made in the builder are kept.
//
// Every block goes through the builder's own checks, so content that the
// builder would refuse stops the load and names the unit and block.
import * as builder from "../../src/server/builder";
import { saveQuestions } from "../../src/server/question-editor";
import { db } from "../../src/server/database";
import { AI_FOR_TESTERS } from "../../src/content/testers";
import type { Chapter } from "./types";
import { chapter1 } from "./chapter-1";
import { chapter2 } from "./chapter-2";
import { chapter3 } from "./chapter-3";
import { chapter4 } from "./chapter-4";
import { chapter5 } from "./chapter-5";
import { chapter6 } from "./chapter-6";
import { chapter7 } from "./chapter-7";

export const CHAPTERS: Chapter[] = [chapter1, chapter2, chapter3, chapter4, chapter5, chapter6, chapter7];

const LOADER: builder.Builder = { kind: "admin", email: "course-loader@bugglelearn.com" };
const EDITOR = "AI for Testers course loader";

const ok = <T extends object>(what: string, out: T | { error: string } | null): T => {
  if (!out || "error" in out) throw new Error(`${what}: ${out && "error" in out ? out.error : "not found"}`);
  return out as T;
};

async function findCourse() {
  const [row] = await db()`SELECT id FROM courses WHERE source = 'builder' AND organization_id IS NULL
    AND lower(title) = lower(${AI_FOR_TESTERS.title}) ORDER BY created_at LIMIT 1`;
  return (row?.id as string | undefined) ?? null;
}

/** The course, made as a draft Deep Dive course with Chapter 1 free if there is none yet. */
async function ensureCourse() {
  const found = await findCourse();
  if (found) return { id: found, made: false };
  const { id } = ok("Make the course", await builder.createCourse(LOADER, AI_FOR_TESTERS.title));
  ok("Name the course", await builder.updateCourse(LOADER, id, { title: AI_FOR_TESTERS.title, summary: AI_FOR_TESTERS.summary, status: "draft" }));
  ok(
    "Put the course in the Deep Dive",
    await builder.updateCourseType(LOADER, id, { kind: "deep_dive", foundation: false, freeChapters: AI_FOR_TESTERS.freeChapters, position: 10 }),
  );
  return { id, made: true };
}

const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  return form;
};

/** A chapter being loaded keeps this mark on its title until every lesson in it is complete. */
export const LOADING = " (loading…)";
/** How many lessons are filled at the same time. Each one is a separate database connection. */
export const AT_ONCE = 8;

type Unit = Chapter["units"][number];

/** Fills one lesson: its steps and blocks in order, then its knowledge check. */
async function fillUnit(item: string, unit: Unit) {
  const where = `"${unit.title}"`;
  for (const [s, step] of unit.steps.entries()) {
    const blocks = [{ kind: "part" as const, fields: { title: step.title, intro: step.intro ?? "" } }, ...step.blocks];
    for (const [n, block] of blocks.entries()) {
      const { id } = ok(`${where}, step ${s + 1}`, await builder.addBlock(LOADER, item, block.kind, undefined, "explore"));
      ok(`${where}, step ${s + 1} ("${step.title}"), block ${n + 1} (${block.kind})`, await builder.updateBlock(LOADER, id, formOf(block.fields)));
    }
  }
  const check = await builder.ensureCheck(LOADER, item, unit.check.length);
  if (!check) throw new Error(`${where}: could not add the knowledge check`);
  await saveQuestions(
    check,
    EDITOR,
    unit.check.map((q, i) => ({
      key: `q${i + 1}`,
      prompt: q.prompt,
      options: q.options.map((text, j) => ({ id: String.fromCharCode(97 + j), text })),
      correct: String.fromCharCode(97 + q.correct),
      explanation: q.explanation,
    })),
  );
}

/** Runs the jobs, at most `limit` at a time. Stops starting new ones after the first failure, and throws it. */
async function inTurn(jobs: (() => Promise<void>)[], limit: number) {
  let next = 0;
  let failed: unknown = null;
  const worker = async () => {
    while (next < jobs.length && !failed) {
      const job = jobs[next++];
      try {
        await job();
      } catch (error) {
        failed ??= error;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  if (failed) throw failed;
}

/**
 * Adds chapters to the course. Each chapter is marked "(loading…)" until all
 * its lessons are complete, then given its real title. Lessons are added in
 * order, then filled several at a time: one at a time, each block is a round
 * trip to the database, and the whole course took longer than the workflow allows.
 */
async function addChapters(courseId: string, chapters: Chapter[], reuse: string | null) {
  const made: { chapter: Chapter; sectionId: string }[] = [];
  try {
    for (const chapter of chapters) {
      const title = chapter.title + LOADING;
      let sectionId: string;
      if (reuse && !made.length) {
        sectionId = reuse;
        ok(`Name "${chapter.title}"`, await builder.renameSection(LOADER, reuse, title));
      } else sectionId = ok(`Add "${chapter.title}"`, await builder.addSection(LOADER, courseId, title)).id;
      made.push({ chapter, sectionId });
    }
    const jobs: (() => Promise<void>)[] = [];
    for (const { chapter, sectionId } of made)
      for (const unit of chapter.units) {
        const where = `"${unit.title}"`;
        const { id: item } = ok(`Add ${where}`, await builder.addItem(LOADER, sectionId, unit.title));
        ok(
          `Save ${where}`,
          await builder.updateItem(LOADER, item, { title: unit.title, summary: unit.summary, minutes: unit.minutes, layout: "two", computerOnly: Boolean(unit.computerOnly) }),
        );
        jobs.push(() => fillUnit(item, unit));
      }
    await inTurn(jobs, AT_ONCE);
    for (const { chapter, sectionId } of made) ok(`Name "${chapter.title}"`, await builder.renameSection(LOADER, sectionId, chapter.title));
  } catch (error) {
    // Don't leave half a chapter behind. If this run is stopped before it gets
    // here, the next run finds the "(loading…)" chapters and removes them.
    for (const { sectionId } of made) await builder.deleteSection(LOADER, sectionId).catch(() => null);
    throw error;
  }
}

/**
 * Puts the course in the Deep Dive with Chapter 1 free, and publishes it, so
 * it can be seen on a test site. Only run when asked (see the workflow).
 */
export async function publishAiForTesters() {
  const id = await findCourse();
  if (!id) throw new Error("There is no AI for Testers course to publish yet.");
  const [row] = await db()`SELECT title, summary, catalogue_position FROM courses WHERE id = ${id}`;
  ok(
    "Put the course in the Deep Dive",
    await builder.updateCourseType(LOADER, id, { kind: "deep_dive", foundation: false, freeChapters: AI_FOR_TESTERS.freeChapters, position: row.catalogue_position }),
  );
  ok("Publish the course", await builder.updateCourse(LOADER, id, { title: row.title, summary: (row.summary as string) || AI_FOR_TESTERS.summary, status: "published" }));
  return id;
}

/** Loads every chapter the course doesn't have yet. Returns what it did. */
export async function loadAiForTesters(chapters: Chapter[] = CHAPTERS) {
  const course = await ensureCourse();
  const sql = db();
  // A run that was stopped part-way leaves chapters still marked "(loading…)": remove them so they're made again in full.
  const unfinished = await sql`SELECT id, title FROM course_sections WHERE course_id = ${course.id} AND title LIKE ${"%" + LOADING}`;
  for (const s of unfinished) ok(`Remove the unfinished "${s.title}"`, await builder.deleteSection(LOADER, s.id as string));
  const sections = await sql`SELECT s.id, s.title, (SELECT count(*) FROM course_items i WHERE i.section_id = s.id)::int AS items
    FROM course_sections s WHERE s.course_id = ${course.id} ORDER BY s.position`;
  const have = new Set(sections.map((s) => (s.title as string).toLowerCase()));
  const kept = chapters.filter((c) => have.has(c.title.toLowerCase())).map((c) => c.title);
  const todo = chapters.filter((c) => !have.has(c.title.toLowerCase()));
  // A new course starts with an empty "Module 1": use it for the first chapter.
  const empty =
    course.made && sections.length === 1 && sections[0].items === 0 && sections[0].title === "Module 1" && todo.length ? (sections[0].id as string) : null;
  if (todo.length) await addChapters(course.id, todo, empty);
  return { courseId: course.id, madeCourse: course.made, added: todo.map((c) => c.title), kept, removedUnfinished: unfinished.map((s) => (s.title as string).slice(0, -LOADING.length)) };
}
