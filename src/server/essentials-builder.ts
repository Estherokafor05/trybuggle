// Essentials lessons made in the lesson builder.
//
// The Essentials course (AI Literacy) comes from the course files, and some of
// its lessons aren't in the files yet. An admin can build any of those in the
// lesson builder instead:
// - its blocks are kept on the AI Literacy course's own item for that lesson,
// - its knowledge check is that lesson's Essentials check, so results count
//   towards progress, the dashboard and the Essentials certificate as usual,
// - learners see it only once an admin switches it on (it needs content and a
//   check first).
// If the files later get their own version of a lesson, that version wins.
import { course, getBuiltLesson, modules, setBuilderLessons } from "@course";
import { db } from "./database";

type Fail = { error: string };

/** Where an Essentials lesson sits: its module, number and label (e.g. "Episode 3.2"). */
export function essentialsLesson(slug: string) {
  for (const mod of modules) {
    const index = mod.lessons.findIndex((l) => l.slug === slug);
    if (index >= 0)
      return {
        module: mod,
        lesson: mod.lessons[index],
        index,
        label: mod.order === 1 ? `Lesson ${index + 1}` : `Episode ${mod.order}.${index + 1}`,
      };
  }
  return null;
}

// ---------------------------------------------------------------------------
// What learners can see. Read often, so kept for a few seconds.

const FRESH_FOR = 10_000;
let loaded = { at: 0, pending: null as Promise<void> | null };

/**
 * Makes sure the course knows which builder lessons are switched on. Call it
 * before anything works out a learner's path (journeyFor, coursePath).
 */
export async function loadEssentialsLessons(force = false) {
  if (!force && Date.now() - loaded.at < FRESH_FOR) return;
  if (!force && loaded.pending) return loaded.pending;
  loaded.pending = (async () => {
    try {
      const rows = await db()`SELECT e.slug, i.estimated_minutes FROM essentials_lessons e JOIN course_items i ON i.id = e.item_id WHERE e.published`;
      setBuilderLessons(new Map(rows.filter((r) => !getBuiltLesson(r.slug as string)).map((r) => [r.slug as string, { minutes: Number(r.estimated_minutes) || 0 }])));
      loaded.at = Date.now();
    } catch {
      // Not set up yet (or the database is away): the files' lessons still work.
    } finally {
      loaded.pending = null;
    }
  })();
  return loaded.pending;
}

/** After an admin switches a lesson on or off, so this server sees it straight away. */
export async function reloadEssentialsLessons() {
  loaded = { at: 0, pending: null };
  await loadEssentialsLessons(true);
}

// ---------------------------------------------------------------------------
// Admin

async function aiLiteracyCourse() {
  const [row] = await db()`SELECT id FROM courses WHERE slug = ${course.slug}`;
  return (row?.id as string) ?? null;
}

/** Every builder lesson for the Essentials tab, by slug. */
export async function essentialsBuilderState() {
  const rows = await db()`SELECT e.slug, e.item_id, e.published, e.updated_at,
      (SELECT count(*) FROM content_blocks k WHERE k.item_id = e.item_id)::int AS blocks,
      (SELECT count(*) FROM assessment_questions q JOIN assessments a ON a.id = q.assessment_id WHERE a.item_id = e.item_id)::int AS questions
    FROM essentials_lessons e`;
  return new Map(
    rows.map((r) => [
      r.slug as string,
      { itemId: r.item_id as string, published: Boolean(r.published), blocks: r.blocks as number, questions: r.questions as number },
    ]),
  );
}

/** The builder lesson for this AI Literacy item, if it is one. */
export async function essentialsItem(itemId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) return null;
  const [row] = await db()`SELECT slug, published FROM essentials_lessons WHERE item_id = ${itemId}`;
  if (!row || getBuiltLesson(row.slug as string)) return null;
  const where = essentialsLesson(row.slug as string);
  return where ? { slug: row.slug as string, published: Boolean(row.published), ...where } : null;
}

/** Starts building an Essentials lesson the files don't have. Returns where to edit it. */
export async function startEssentialsLesson(slug: string): Promise<Fail | { courseId: string; itemId: string }> {
  const where = essentialsLesson(slug);
  if (!where) return { error: "That lesson isn't part of the Essentials course." };
  if (getBuiltLesson(slug)) return { error: "That lesson is already made in the course files, so it's edited there." };
  const courseId = await aiLiteracyCourse();
  if (!courseId) return { error: "The Essentials course hasn't been loaded into the database yet." };
  const sql = db();
  const [item] = await sql`SELECT id FROM course_items WHERE course_id = ${courseId} AND slug = ${slug}`;
  if (!item) return { error: "The Essentials course in the database is out of date. Ask for the course to be imported again." };
  await sql.begin(async (tx) => {
    // Results for this lesson's check are saved against the lesson.
    await tx`INSERT INTO learning_lessons(slug, title) VALUES(${slug}, ${where.lesson.title}) ON CONFLICT (slug) DO NOTHING`;
    await tx`INSERT INTO essentials_lessons(slug, item_id) VALUES(${slug}, ${item.id}) ON CONFLICT (slug) DO NOTHING`;
  });
  return { courseId, itemId: item.id as string };
}

/** Shows a builder lesson to learners, or hides it. It needs content and a knowledge check to be shown. */
export async function setEssentialsPublished(slug: string, on: boolean): Promise<Fail | { ok: true }> {
  const state = (await essentialsBuilderState()).get(slug);
  if (!state || getBuiltLesson(slug)) return { error: "That lesson isn't being built in the lesson builder." };
  if (on) {
    const [{ n }] = await db()`SELECT count(*)::int AS n FROM content_blocks WHERE item_id = ${state.itemId} AND type <> 'part'`;
    if (!n) return { error: "Add some content to the lesson before showing it to learners." };
    if (!state.questions) return { error: "Add a knowledge check before showing the lesson to learners. Every Essentials lesson ends with one." };
  }
  await db()`UPDATE essentials_lessons SET published = ${on}, published_at = CASE WHEN ${on} THEN now() ELSE published_at END, updated_at = now()
    WHERE slug = ${slug}`;
  await reloadEssentialsLessons();
  return { ok: true };
}

/** A switched-on builder lesson's blocks and details, for the Essentials lesson page. */
export async function essentialsLessonContent(slug: string) {
  const [item] = await db()`SELECT i.id, i.estimated_minutes FROM essentials_lessons e JOIN course_items i ON i.id = e.item_id
    WHERE e.slug = ${slug} AND e.published`;
  if (!item || getBuiltLesson(slug)) return null;
  const blocks = await db()`SELECT id, type, data FROM content_blocks WHERE item_id = ${item.id} ORDER BY position`;
  return {
    minutes: Number(item.estimated_minutes) || 0,
    blocks: blocks.map((b) => ({ id: b.id as string, type: b.type as string, data: b.data as Record<string, string> })),
  };
}
