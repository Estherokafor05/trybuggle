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

async function addChapter(courseId: string, chapter: Chapter, reuse: string | null) {
  const sectionId = reuse ?? ok(`Add "${chapter.title}"`, await builder.addSection(LOADER, courseId, chapter.title)).id;
  if (reuse) ok(`Name "${chapter.title}"`, await builder.renameSection(LOADER, reuse, chapter.title));
  try {
    for (const unit of chapter.units) {
      const where = `"${unit.title}"`;
      const { id: item } = ok(`Add ${where}`, await builder.addItem(LOADER, sectionId, unit.title));
      ok(
        `Save ${where}`,
        await builder.updateItem(LOADER, item, { title: unit.title, summary: unit.summary, minutes: unit.minutes, layout: "two", computerOnly: Boolean(unit.computerOnly) }),
      );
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
  } catch (error) {
    // Don't leave half a chapter behind: the next run would skip it.
    await builder.deleteSection(LOADER, sectionId);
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
  const added: string[] = [];
  const kept: string[] = [];
  for (const chapter of chapters) {
    const sections = await sql`SELECT s.id, s.title, (SELECT count(*) FROM course_items i WHERE i.section_id = s.id)::int AS items
      FROM course_sections s WHERE s.course_id = ${course.id} ORDER BY s.position`;
    if (sections.some((s) => (s.title as string).toLowerCase() === chapter.title.toLowerCase())) {
      kept.push(chapter.title);
      continue;
    }
    // A new course starts with an empty "Module 1": use it for the first chapter.
    const empty = course.made && sections.length === 1 && sections[0].items === 0 && sections[0].title === "Module 1" ? (sections[0].id as string) : null;
    await addChapter(course.id, chapter, empty);
    added.push(chapter.title);
  }
  return { courseId: course.id, madeCourse: course.made, added, kept };
}
