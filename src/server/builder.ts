// The lesson builder: courses made without code, from modules, lessons and
// blocks (text, tips, images, videos, links and reflection questions), each
// lesson with an optional knowledge check. Buggle Learn admins build courses for
// everyone; organisations on a Platform plan build courses for their members.
import { randomBytes } from "node:crypto";
import { db } from "./database";
import { deleteCourseFiles, deleteUnused, mediaBelongs, mediaIdsIn } from "./builder-media";
import { essentialsItem } from "./essentials-builder";
import { course as essentialsCourse } from "@course";

/** Who is building: a Buggle Learn admin, or an organisation's owner or manager. */
export type Builder = { kind: "admin"; email: string } | { kind: "org"; orgId: string; userId: string };
type Fail = { error: string };

export const BLOCK_KINDS = {
  part: "Lesson part",
  explain: "Explain it",
  text: "Text",
  tip: "Tip or note",
  steps: "Steps",
  compare: "Compare",
  glossary: "Key words",
  chat: "Conversation",
  story: "Narrated story",
  video: "Video",
  audio: "Audio",
  image: "Image",
  question: "Quick question",
  choice: "Your choice",
  sort: "Sort it",
  reflection: "Reflection question",
  link: "Link or download",
} as const;
export type BlockKind = keyof typeof BLOCK_KINDS;

/** What each block is for, shown in the "Add a block" menu. */
export const BLOCK_HINTS: Record<BlockKind, string> = {
  part: "Starts a new part, like Watch, Learn or Try it",
  explain: "A key idea, explained in plain words with an example",
  text: "Paragraphs, with an optional heading",
  tip: "A green tip or a peach \"watch out\" note",
  steps: "Numbered steps to follow",
  compare: "Two sides next to each other",
  glossary: "Words and what they mean",
  chat: "A conversation, e.g. someone asking an AI tool",
  story: "Scenes with a picture, a voice and captions, like the Essentials films",
  video: "Upload a video, or use a YouTube or Vimeo link",
  audio: "A recording, with a written version",
  image: "A picture, with a description",
  question: "One question with instant feedback (not scored)",
  choice: "\"What would you do?\" with a response to each choice",
  sort: "Learners put each card in one of two groups",
  reflection: "A question to think about",
  link: "A button to a page or file",
};

export const BLOCK_GROUPS: { label: string; kinds: BlockKind[] }[] = [
  { label: "Structure", kinds: ["part"] },
  { label: "Teach", kinds: ["explain", "text", "tip", "steps", "compare", "glossary", "chat"] },
  { label: "Watch and listen", kinds: ["story", "video", "audio", "image"] },
  { label: "Do and think", kinds: ["question", "choice", "sort", "reflection"] },
  { label: "Resources", kinds: ["link"] },
];

const TYPE_FOR: Record<BlockKind, string> = {
  text: "text",
  tip: "text",
  image: "image",
  video: "video",
  link: "download",
  reflection: "reflection",
  part: "part",
  explain: "explain",
  steps: "steps",
  compare: "compare",
  glossary: "glossary",
  question: "question",
  choice: "choice",
  chat: "chat",
  story: "story_film",
  audio: "audio",
  sort: "sort",
};

/** The usual shape of a lesson, offered when a lesson is empty. */
export const LESSON_TEMPLATE = [
  { title: "Watch", intro: "" },
  { title: "Learn", intro: "" },
  { title: "Try it", intro: "" },
  { title: "Reflect", intro: "" },
];

/** Up to this many answers in a quick question or choices in "Your choice". */
export const MAX_OPTIONS = 6;

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\p{Cc}]/gu, (c) => (c === "\n" ? c : "")).trim().slice(0, max) : "";
const oneLine = (v: unknown, max: number) => clean(v, max).replace(/\s+/g, " ");

export function slugify(text: string) {
  return text.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/g, "") || "course";
}
const ownerOf = (b: Builder) => (b.kind === "org" ? b.orgId : null);

/** The course, if this builder may change it. Never the AI Literacy course from the files. */
async function ownCourse(b: Builder, courseId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return null;
  const [row] = await db()`SELECT id, slug, kind FROM courses WHERE id = ${courseId} AND source = 'builder'
    AND organization_id IS NOT DISTINCT FROM ${ownerOf(b)}`;
  return row ? { id: row.id as string, slug: row.slug as string, kind: row.kind as "short" | "deep_dive" } : null;
}
/** Whether this builder may change the course (for uploads). Admins may add files to Essentials lessons made in the builder. */
export async function canEditCourse(b: Builder, courseId: string) {
  if (await ownCourse(b, courseId)) return true;
  if (b.kind !== "admin" || !/^[0-9a-f-]{36}$/i.test(courseId)) return false;
  const [row] = await db()`SELECT 1 FROM courses WHERE id = ${courseId} AND slug = ${essentialsCourse.slug}`;
  return Boolean(row);
}
type OwnCourse = { id: string; slug: string; kind: "short" | "deep_dive"; essentials?: string };
async function courseOfItem(b: Builder, itemId: string): Promise<OwnCourse | null> {
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) return null;
  const [row] = await db()`SELECT i.course_id, c.slug FROM course_items i JOIN courses c ON c.id = i.course_id WHERE i.id = ${itemId}`;
  if (!row) return null;
  const own = await ownCourse(b, row.course_id as string);
  if (own) return own;
  // An Essentials lesson the course files don't have yet, being made in the builder (admins only).
  if (b.kind === "admin" && row.slug === essentialsCourse.slug) {
    const e = await essentialsItem(itemId);
    if (e) return { id: row.course_id as string, slug: row.slug as string, kind: "short", essentials: e.slug };
  }
  return null;
}
async function courseOfSection(b: Builder, sectionId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(sectionId)) return null;
  const [row] = await db()`SELECT course_id FROM course_sections WHERE id = ${sectionId}`;
  return row ? ownCourse(b, row.course_id as string) : null;
}
async function itemOfBlock(b: Builder, blockId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(blockId)) return null;
  const [row] = await db()`SELECT item_id FROM content_blocks WHERE id = ${blockId}`;
  return row && (await courseOfItem(b, row.item_id as string)) ? (row.item_id as string) : null;
}

// ---------------------------------------------------------------------------
// Courses

export async function listBuilderCourses(b: Builder) {
  const rows = await db()`SELECT c.id, c.slug, c.title, c.status, c.updated_at,
      (SELECT count(*) FROM course_sections s WHERE s.course_id = c.id)::int AS modules,
      (SELECT count(*) FROM course_items i WHERE i.course_id = c.id)::int AS lessons
    FROM courses c WHERE c.source = 'builder' AND c.organization_id IS NOT DISTINCT FROM ${ownerOf(b)}
    ORDER BY c.updated_at DESC`;
  return rows.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    title: r.title as string,
    status: r.status as string,
    modules: r.modules as number,
    lessons: r.lessons as number,
    updated: new Date(r.updated_at as Date).toISOString(),
  }));
}

export async function createCourse(b: Builder, rawTitle: unknown): Promise<Fail | { id: string }> {
  const title = oneLine(rawTitle, 200);
  if (title.length < 3) return { error: "Give the course a title of at least 3 characters." };
  const sql = db();
  const base = slugify(title);
  for (let i = 0; i < 10; i++) {
    const slug = i === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    const [row] = await sql`INSERT INTO courses(slug, title, organization_id, source, status)
      VALUES(${slug}, ${title}, ${ownerOf(b)}, 'builder', 'draft') ON CONFLICT (slug) DO NOTHING RETURNING id`;
    if (row) {
      await addSection(b, row.id as string, "Module 1");
      return { id: row.id as string };
    }
  }
  return { error: "Please try a slightly different title." };
}

export async function updateCourse(b: Builder, courseId: string, input: { title: unknown; summary: unknown; status: unknown }): Promise<Fail | { ok: true }> {
  const course = await ownCourse(b, courseId);
  if (!course) return { error: "That course no longer exists." };
  const title = oneLine(input.title, 200);
  const summary = clean(input.summary, 600);
  const status = input.status === "published" ? "published" : "draft";
  if (title.length < 3) return { error: "Give the course a title of at least 3 characters." };
  if (status === "published") {
    const [{ n }] = await db()`SELECT count(*)::int AS n FROM course_items i WHERE i.course_id = ${courseId}
      AND EXISTS (SELECT 1 FROM content_blocks k WHERE k.item_id = i.id)`;
    if (!n) return { error: "Add at least one lesson with something in it before publishing." };
  }
  await db()`UPDATE courses SET title = ${title}, summary = ${summary}, status = ${status} WHERE id = ${courseId}`;
  return { ok: true };
}

/**
 * Admins only: whether a course is a free short course or part of the paid
 * Deep Dive, whether it is "What is AI" (the course every other Deep Dive
 * course needs first), how many chapters are free, and its catalogue order.
 */
export async function updateCourseType(
  b: Builder,
  courseId: string,
  input: { kind: unknown; foundation: unknown; freeChapters: unknown; position: unknown },
): Promise<Fail | { ok: true }> {
  if (b.kind !== "admin") return { error: "Only Buggle Learn can put courses in the Deep Dive." };
  if (!(await ownCourse(b, courseId))) return { error: "That course no longer exists." };
  const kind = input.kind === "deep_dive" ? "deep_dive" : "short";
  const foundation = kind === "deep_dive" && input.foundation === true;
  const free = Number(input.freeChapters);
  const position = Number(input.position);
  if (!Number.isInteger(free) || free < 0 || free > 20) return { error: "Free chapters must be a whole number from 0 to 20." };
  if (!Number.isInteger(position) || position < 1 || position > 999) return { error: "Order in the catalogue must be from 1 to 999." };
  await db().begin(async (tx) => {
    if (foundation) await tx`UPDATE courses SET is_foundation = false WHERE is_foundation AND id <> ${courseId}`;
    await tx`UPDATE courses SET kind = ${kind}, is_foundation = ${foundation}, free_chapters = ${kind === "deep_dive" ? free : 0},
      catalogue_position = ${position} WHERE id = ${courseId}`;
  });
  return { ok: true };
}

export async function deleteCourse(b: Builder, courseId: string) {
  const course = await ownCourse(b, courseId);
  if (!course) return false;
  await deleteCourseFiles(courseId);
  await db()`DELETE FROM courses WHERE id = ${courseId}`;
  return true;
}

/** Everything about a course for the builder: modules, lessons and checks. */
export async function courseOutlineFor(b: Builder, courseId: string) {
  const course = await ownCourse(b, courseId);
  if (!course) return null;
  const sql = db();
  const [c] = await sql`SELECT id, slug, title, summary, status, kind, is_foundation, free_chapters, catalogue_position FROM courses WHERE id = ${courseId}`;
  const [sections, items] = await Promise.all([
    sql`SELECT id, title, position FROM course_sections WHERE course_id = ${courseId} ORDER BY position`,
    sql`SELECT i.id, i.section_id, i.slug, i.title, i.position, i.estimated_minutes,
          (SELECT count(*) FROM content_blocks k WHERE k.item_id = i.id)::int AS blocks,
          (SELECT a.question_count FROM assessments a WHERE a.item_id = i.id LIMIT 1) AS questions
        FROM course_items i WHERE i.course_id = ${courseId} ORDER BY i.position`,
  ]);
  return {
    id: c.id as string,
    slug: c.slug as string,
    title: c.title as string,
    summary: c.summary as string,
    status: c.status as string,
    kind: c.kind as "short" | "deep_dive",
    isFoundation: Boolean(c.is_foundation),
    freeChapters: c.free_chapters as number,
    position: c.catalogue_position as number,
    sections: sections.map((s) => ({
      id: s.id as string,
      title: s.title as string,
      items: items
        .filter((i) => i.section_id === s.id)
        .map((i) => ({
          id: i.id as string,
          slug: i.slug as string,
          title: i.title as string,
          minutes: i.estimated_minutes as number,
          blocks: i.blocks as number,
          questions: (i.questions as number | null) ?? 0,
        })),
    })),
  };
}

/** Every file the blocks in these rows use. */
async function filesUnder(rows: Promise<readonly Record<string, unknown>[]>) {
  return (await rows).flatMap((r) => mediaIdsIn(r.data as Record<string, unknown>));
}

// ---------------------------------------------------------------------------
// Modules and lessons

export async function addSection(b: Builder, courseId: string, rawTitle: unknown): Promise<Fail | { id: string }> {
  if (!(await ownCourse(b, courseId))) return { error: "That course no longer exists." };
  const title = oneLine(rawTitle, 200) || "New module";
  const sql = db();
  const [{ next }] = await sql`SELECT coalesce(max(position), 0) + 1 AS next FROM course_sections WHERE course_id = ${courseId}`;
  const [row] = await sql`INSERT INTO course_sections(course_id, level, position, slug, title, status)
    VALUES(${courseId}, 'essentials', ${next}, ${`module-${randomBytes(3).toString("hex")}`}, ${title}, 'published') RETURNING id`;
  return { id: row.id as string };
}

export async function renameSection(b: Builder, sectionId: string, rawTitle: unknown): Promise<Fail | { ok: true }> {
  if (!(await courseOfSection(b, sectionId))) return { error: "That module no longer exists." };
  const title = oneLine(rawTitle, 200);
  if (!title) return { error: "Give the module a title." };
  await db()`UPDATE course_sections SET title = ${title} WHERE id = ${sectionId}`;
  return { ok: true };
}

export async function deleteSection(b: Builder, sectionId: string): Promise<Fail | { ok: true }> {
  const course = await courseOfSection(b, sectionId);
  if (!course) return { error: "That module no longer exists." };
  const [{ n }] = await db()`SELECT count(*)::int AS n FROM course_sections WHERE course_id = ${course.id}`;
  if (n <= 1) return { error: "A course needs at least one module." };
  const files = await filesUnder(db()`SELECT k.data FROM content_blocks k JOIN course_items i ON i.id = k.item_id WHERE i.section_id = ${sectionId}`);
  await db()`DELETE FROM course_sections WHERE id = ${sectionId}`;
  await deleteUnused(files);
  return { ok: true };
}

/** Swaps a module or lesson with its neighbour. */
async function move(table: "course_sections" | "course_items", id: string, groupColumn: "course_id" | "section_id", direction: "up" | "down") {
  const sql = db();
  await sql.begin(async (tx) => {
    const [row] = await tx`SELECT ${tx(groupColumn)} AS g, position FROM ${tx(table)} WHERE id = ${id} FOR UPDATE`;
    if (!row) return;
    const [other] =
      direction === "up"
        ? await tx`SELECT id, position FROM ${tx(table)} WHERE ${tx(groupColumn)} = ${row.g} AND position < ${row.position} ORDER BY position DESC LIMIT 1`
        : await tx`SELECT id, position FROM ${tx(table)} WHERE ${tx(groupColumn)} = ${row.g} AND position > ${row.position} ORDER BY position LIMIT 1`;
    if (!other) return;
    await tx`UPDATE ${tx(table)} SET position = ${other.position} WHERE id = ${id}`;
    await tx`UPDATE ${tx(table)} SET position = ${row.position} WHERE id = ${other.id}`;
  });
}
export async function moveSection(b: Builder, id: string, direction: "up" | "down") {
  if (await courseOfSection(b, id)) await move("course_sections", id, "course_id", direction);
}
export async function moveItem(b: Builder, id: string, direction: "up" | "down") {
  if (await courseOfItem(b, id)) await move("course_items", id, "section_id", direction);
}

export async function addItem(b: Builder, sectionId: string, rawTitle: unknown): Promise<Fail | { id: string }> {
  const course = await courseOfSection(b, sectionId);
  if (!course) return { error: "That module no longer exists." };
  const title = oneLine(rawTitle, 200);
  if (title.length < 3) return { error: "Give the lesson a title of at least 3 characters." };
  const sql = db();
  const [{ next }] = await sql`SELECT coalesce(max(position), 0) + 1 AS next FROM course_items WHERE section_id = ${sectionId}`;
  const slug = `${slugify(title)}-${randomBytes(2).toString("hex")}`;
  const [row] = await sql`INSERT INTO course_items(course_id, section_id, position, slug, title, status)
    VALUES(${course.id}, ${sectionId}, ${next}, ${slug}, ${title}, 'published') RETURNING id`;
  return { id: row.id as string };
}

export async function updateItem(b: Builder, itemId: string, input: { title: unknown; summary: unknown; minutes: unknown }): Promise<Fail | { ok: true }> {
  const owner = await courseOfItem(b, itemId);
  if (!owner) return { error: "That lesson no longer exists." };
  if (owner.essentials) {
    // Title and place come from the course plan; only the time to complete is set here.
    const minutes = Number(input.minutes);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 120) return { error: "Time to complete must be 0 to 120 minutes." };
    await db()`UPDATE course_items SET estimated_minutes = ${minutes} WHERE id = ${itemId}`;
    return { ok: true };
  }
  const title = oneLine(input.title, 200);
  const minutes = Number(input.minutes);
  if (title.length < 3) return { error: "Give the lesson a title of at least 3 characters." };
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 120) return { error: "Time to complete must be 0 to 120 minutes." };
  await db()`UPDATE course_items SET title = ${title}, summary = ${clean(input.summary, 600)}, estimated_minutes = ${minutes} WHERE id = ${itemId}`;
  return { ok: true };
}

export async function deleteItem(b: Builder, itemId: string) {
  const owner = await courseOfItem(b, itemId);
  if (!owner || owner.essentials) return false;
  const files = await filesUnder(db()`SELECT data FROM content_blocks WHERE item_id = ${itemId}`);
  await db()`DELETE FROM course_items WHERE id = ${itemId}`;
  await deleteUnused(files);
  return true;
}

// ---------------------------------------------------------------------------
// Blocks

export type Block = { id: string; kind: BlockKind; type: string; data: Record<string, string> };

export const kindOf = (type: string, data: Record<string, unknown>): BlockKind =>
  type === "text" ? (data.tone ? "tip" : "text") : type === "download" ? "link" : type === "story_film" ? "story" : (type as BlockKind);

/** Most scenes in one narrated story. */
export const MAX_SCENES = 20;

export async function lessonFor(b: Builder, itemId: string) {
  const course = await courseOfItem(b, itemId);
  if (!course) return null;
  const sql = db();
  const [item] = await sql`SELECT i.id, i.slug, i.title, i.summary, i.estimated_minutes, s.title AS section_title
    FROM course_items i JOIN course_sections s ON s.id = i.section_id WHERE i.id = ${itemId}`;
  const [blocks, [assessment]] = await Promise.all([
    sql`SELECT id, type, data FROM content_blocks WHERE item_id = ${itemId} ORDER BY position`,
    sql`SELECT id, pass_percent FROM assessments WHERE item_id = ${itemId} LIMIT 1`,
  ]);
  return {
    course,
    essentials: course.essentials ? await essentialsItem(itemId) : null,
    id: item.id as string,
    slug: item.slug as string,
    title: item.title as string,
    summary: item.summary as string,
    minutes: item.estimated_minutes as number,
    section: item.section_title as string,
    blocks: blocks.map((k): Block => ({
      id: k.id as string,
      kind: kindOf(k.type as string, k.data as Record<string, unknown>),
      type: k.type as string,
      data: k.data as Record<string, string>,
    })),
    assessmentId: (assessment?.id as string) ?? null,
  };
}

const MAX_BLOCKS = 80;

/**
 * Adds an empty block at the end of the lesson, or straight after another
 * block (`after`).
 */
export async function addBlock(b: Builder, itemId: string, kind: unknown, after?: string): Promise<Fail | { id: string }> {
  if (!(await courseOfItem(b, itemId))) return { error: "That lesson no longer exists." };
  if (typeof kind !== "string" || !Object.hasOwn(BLOCK_KINDS, kind)) return { error: "Choose what to add." };
  const data = kind === "tip" ? { tone: "tip", body: "" } : {};
  return db().begin(async (tx) => {
    await tx`SELECT id FROM course_items WHERE id = ${itemId} FOR UPDATE`;
    const [{ last, n }] = await tx`SELECT coalesce(max(position), 0) AS last, count(*)::int AS n FROM content_blocks WHERE item_id = ${itemId}`;
    if (n >= MAX_BLOCKS) return { error: `A lesson can have up to ${MAX_BLOCKS} blocks. Split it into two lessons.` };
    let position = Number(last) + 1;
    if (after && /^[0-9a-f-]{36}$/i.test(after)) {
      const [ref] = await tx`SELECT position FROM content_blocks WHERE id = ${after} AND item_id = ${itemId}`;
      if (ref) {
        position = Number(ref.position) + 1;
        await tx`UPDATE content_blocks SET position = position + 1 WHERE item_id = ${itemId} AND position >= ${position}`;
      }
    }
    const [row] = await tx`INSERT INTO content_blocks(item_id, position, type, data)
      VALUES(${itemId}, ${position}, ${TYPE_FOR[kind as BlockKind]}, ${tx.json(data)}) RETURNING id`;
    return { id: row.id as string };
  });
}

/** Gives an empty lesson the usual parts: Watch, Learn, Try it, Reflect. */
export async function addTemplate(b: Builder, itemId: string): Promise<Fail | { ok: true }> {
  if (!(await courseOfItem(b, itemId))) return { error: "That lesson no longer exists." };
  return db().begin(async (tx) => {
    await tx`SELECT id FROM course_items WHERE id = ${itemId} FOR UPDATE`;
    const [{ n }] = await tx`SELECT count(*)::int AS n FROM content_blocks WHERE item_id = ${itemId}`;
    if (n > 0) return { error: "The lesson already has blocks. Add parts one at a time instead." };
    let position = 1;
    for (const part of LESSON_TEMPLATE)
      await tx`INSERT INTO content_blocks(item_id, position, type, data) VALUES(${itemId}, ${position++}, 'part', ${tx.json(part)})`;
    return { ok: true as const };
  });
}

/** Puts the lesson's blocks in this order (from drag and drop). Every block must be listed once. */
export async function reorderBlocks(b: Builder, itemId: string, order: string[]): Promise<Fail | { ok: true }> {
  if (!(await courseOfItem(b, itemId))) return { error: "That lesson no longer exists." };
  return db().begin(async (tx) => {
    const rows = await tx`SELECT id FROM content_blocks WHERE item_id = ${itemId} FOR UPDATE`;
    const ids = new Set(rows.map((r) => r.id as string));
    if (order.length !== ids.size || new Set(order).size !== order.length || order.some((id) => !ids.has(id)))
      return { error: "The lesson changed since you opened it. Reload the page and try again." };
    for (let i = 0; i < order.length; i++) await tx`UPDATE content_blocks SET position = ${i + 1} WHERE id = ${order[i]}`;
    return { ok: true as const };
  });
}

/** Copies a block to just below it. */
export async function duplicateBlock(b: Builder, blockId: string): Promise<Fail | { id: string }> {
  const itemId = await itemOfBlock(b, blockId);
  if (!itemId) return { error: "That block no longer exists." };
  return db().begin(async (tx) => {
    await tx`SELECT id FROM course_items WHERE id = ${itemId} FOR UPDATE`;
    const [{ n }] = await tx`SELECT count(*)::int AS n FROM content_blocks WHERE item_id = ${itemId}`;
    if (n >= MAX_BLOCKS) return { error: `A lesson can have up to ${MAX_BLOCKS} blocks. Split it into two lessons.` };
    const [block] = await tx`SELECT position, type, data FROM content_blocks WHERE id = ${blockId}`;
    // The copy uses the same files; a file is deleted only when no block uses it.
    const data = { ...(block.data as Record<string, string>) };
    await tx`UPDATE content_blocks SET position = position + 1 WHERE item_id = ${itemId} AND position > ${block.position}`;
    const [row] = await tx`INSERT INTO content_blocks(item_id, position, type, data)
      VALUES(${itemId}, ${Number(block.position) + 1}, ${block.type}, ${tx.json(data)}) RETURNING id`;
    return { id: row.id as string };
  });
}

/** Non-empty lines of a text box, each trimmed and shortened. */
const lines = (v: unknown, maxLines: number, maxEach: number) =>
  clean(v, maxLines * (maxEach + 1))
    .split("\n")
    .map((l) => l.trim().slice(0, maxEach))
    .filter(Boolean);

/** Turns a YouTube or Vimeo address into its privacy-friendly embed address. */
export function videoEmbed(raw: string) {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    let id = "";
    if (host === "youtu.be") id = url.pathname.slice(1);
    else if (host === "youtube.com") id = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] ?? "";
    if (/^[A-Za-z0-9_-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const v = url.pathname.match(/(\d{6,12})/)?.[1];
      if (v) return `https://player.vimeo.com/video/${v}`;
    }
  } catch {}
  return null;
}

const LIMIT_IMAGE = 1_500_000;
const IMAGE_MAGIC: [string, number[]][] = [
  ["image/png", [0x89, 0x50, 0x4e, 0x47]],
  ["image/jpeg", [0xff, 0xd8, 0xff]],
  ["image/gif", [0x47, 0x49, 0x46, 0x38]],
  ["image/webp", [0x52, 0x49, 0x46, 0x46]],
];

export async function updateBlock(b: Builder, blockId: string, form: FormData): Promise<Fail | { ok: true }> {
  const itemId = await itemOfBlock(b, blockId);
  if (!itemId) return { error: "That block no longer exists." };
  const sql = db();
  const [block] = await sql`SELECT type, data FROM content_blocks WHERE id = ${blockId}`;
  const kind = kindOf(block.type as string, block.data as Record<string, unknown>);
  let data: Record<string, string> = {};
  const media: { id: string; kind: "image" | "audio" | "video" }[] = [];
  if (kind === "text") {
    data = { heading: oneLine(form.get("heading"), 160), body: clean(form.get("body"), 8000) };
    if (!data.body && !data.heading) return { error: "Write some text, or remove this block." };
  } else if (kind === "tip") {
    data = { tone: form.get("tone") === "warning" ? "warning" : "tip", body: clean(form.get("body"), 1000) };
    if (!data.body) return { error: "Write the tip, or remove this block." };
  } else if (kind === "video") {
    const title = oneLine(form.get("title"), 160) || "Video";
    const extra = { title, caption: oneLine(form.get("caption"), 300), transcript: clean(form.get("transcript"), 20000) };
    const mediaId = oneLine(form.get("mediaId"), 40);
    if (form.get("source") === "upload") {
      if (!mediaId) return { error: "Upload a video file, or choose \"YouTube or Vimeo link\"." };
      data = { source: "upload", mediaId, ...extra };
      media.push({ id: mediaId, kind: "video" });
    } else {
      const embed = videoEmbed(oneLine(form.get("url"), 400));
      if (!embed) return { error: "Use a YouTube or Vimeo link." };
      data = { source: "link", url: oneLine(form.get("url"), 400), embed, ...extra };
    }
  } else if (kind === "audio") {
    const mediaId = oneLine(form.get("mediaId"), 40);
    if (!mediaId) return { error: "Upload or record the audio." };
    data = { mediaId, title: oneLine(form.get("title"), 160), transcript: clean(form.get("transcript"), 20000) };
    media.push({ id: mediaId, kind: "audio" });
  } else if (kind === "story") {
    let raw: unknown;
    try {
      raw = JSON.parse(String(form.get("scenes") ?? "[]"));
    } catch {
      return { error: "Reload the page and try again." };
    }
    if (!Array.isArray(raw)) return { error: "Reload the page and try again." };
    const uuid = /^[0-9a-f-]{36}$/i;
    const scenes = raw
      .slice(0, MAX_SCENES + 1)
      .map((x: Record<string, unknown>) => ({
        image: typeof x?.image === "string" && uuid.test(x.image) ? x.image : "",
        alt: oneLine(x?.alt, 300),
        audio: typeof x?.audio === "string" && uuid.test(x.audio) ? x.audio : "",
        script: clean(x?.script, 2000),
      }))
      .filter((x) => x.image || x.audio || x.script);
    if (!scenes.length) return { error: "Add at least one scene with a picture, a voice recording or a script." };
    if (scenes.length > MAX_SCENES) return { error: `A story can have up to ${MAX_SCENES} scenes. Split it into two.` };
    const n = scenes.findIndex((x) => x.image && !x.alt);
    if (n >= 0) return { error: `Describe the picture in scene ${n + 1} for people who can't see it.` };
    const m = scenes.findIndex((x) => x.audio && !x.script);
    if (m >= 0) return { error: `Write the script for scene ${m + 1}. It becomes the captions.` };
    for (const x of scenes) {
      if (x.image) media.push({ id: x.image, kind: "image" });
      if (x.audio) media.push({ id: x.audio, kind: "audio" });
    }
    data = { title: oneLine(form.get("title"), 160), intro: clean(form.get("intro"), 600), scenes: JSON.stringify(scenes) };
  } else if (kind === "sort") {
    const a = lines(form.get("itemsA"), 12, 200);
    const b2 = lines(form.get("itemsB"), 12, 200);
    data = {
      prompt: clean(form.get("prompt"), 500),
      groupA: oneLine(form.get("groupA"), 60),
      groupB: oneLine(form.get("groupB"), 60),
      itemsA: a.join("\n"),
      itemsB: b2.join("\n"),
      explanation: clean(form.get("explanation"), 800),
    };
    if (!data.groupA || !data.groupB) return { error: "Name both groups, e.g. \"AI\" and \"Not AI\"." };
    if (!a.length || !b2.length) return { error: "Write at least one card for each group, one on each line." };
    if (a.length + b2.length > 12) return { error: "Use up to 12 cards in one block." };
    if (data.prompt.length < 5) return { error: "Tell learners what to sort, e.g. \"Which of these use AI?\"" };
  } else if (kind === "link") {
    const url = oneLine(form.get("url"), 600);
    if (!/^https:\/\/[^\s]+$/.test(url)) return { error: "Links must start with https://" };
    data = { url, label: oneLine(form.get("label"), 120) || "Open the link" };
  } else if (kind === "reflection") {
    data = { prompt: clean(form.get("prompt"), 500) };
    if (data.prompt.length < 5) return { error: "Write a question for learners to think about." };
  } else if (kind === "part") {
    data = { title: oneLine(form.get("title"), 80), intro: clean(form.get("intro"), 400) };
    if (!data.title) return { error: "Give the part a name, like Watch, Learn or Try it." };
  } else if (kind === "explain") {
    data = {
      idea: oneLine(form.get("idea"), 200),
      body: clean(form.get("body"), 4000),
      plain: oneLine(form.get("plain"), 300),
      example: clean(form.get("example"), 1000),
    };
    if (!data.idea) return { error: "Write the key idea in one sentence." };
    if (!data.body && !data.example) return { error: "Explain the idea, or give an example." };
  } else if (kind === "steps") {
    const list = lines(form.get("steps"), 15, 300);
    if (list.length < 2) return { error: "Write at least 2 steps, one on each line." };
    if (list.length > 12) return { error: "Use up to 12 steps. Split longer ones into two blocks." };
    data = { title: oneLine(form.get("title"), 160), steps: list.join("\n") };
  } else if (kind === "compare") {
    const left = lines(form.get("left"), 12, 300);
    const right = lines(form.get("right"), 12, 300);
    data = {
      title: oneLine(form.get("title"), 160),
      leftLabel: oneLine(form.get("leftLabel"), 80),
      left: left.join("\n"),
      rightLabel: oneLine(form.get("rightLabel"), 80),
      right: right.join("\n"),
    };
    if (!data.leftLabel || !data.rightLabel) return { error: "Name both sides, e.g. \"AI tool\" and \"Ordinary software\"." };
    if (!left.length || !right.length) return { error: "Write at least one point on each side, one on each line." };
  } else if (kind === "glossary") {
    const list = lines(form.get("terms"), 25, 400);
    const bad = list.find((l) => !/^[^:]{1,80}:\s*\S/.test(l));
    if (!list.length) return { error: "Add at least one word, written as Word: what it means." };
    if (bad) return { error: `Write each line as Word: what it means. Check "${bad.slice(0, 40)}".` };
    if (list.length > 20) return { error: "Use up to 20 words in one block." };
    data = { title: oneLine(form.get("title"), 160), terms: list.join("\n") };
  } else if (kind === "chat") {
    const list = lines(form.get("lines"), 25, 1200);
    const bad = list.find((l) => !/^[^:]{1,40}:\s*\S/.test(l));
    if (list.length < 2) return { error: "Write at least 2 messages, each as Name: message." };
    if (bad) return { error: `Write each line as Name: message. Check "${bad.slice(0, 40)}".` };
    if (list.length > 20) return { error: "Use up to 20 messages in one conversation." };
    data = { title: oneLine(form.get("title"), 160), lines: list.join("\n") };
  } else if (kind === "question" || kind === "choice") {
    data = { prompt: clean(form.get("prompt"), 500) };
    if (data.prompt.length < 5) return { error: kind === "question" ? "Write the question." : "Describe the situation and what to decide." };
    let filled = 0;
    for (let i = 1; i <= MAX_OPTIONS; i++) {
      const option = oneLine(form.get(`option${i}`), 300);
      const response = clean(form.get(`response${i}`), 800);
      if (!option) continue;
      filled++;
      data[`option${filled}`] = option;
      if (kind === "choice") {
        if (!response) return { error: `Write what happens when a learner picks "${option.slice(0, 40)}".` };
        data[`response${filled}`] = response;
      } else if (String(form.get("correct")) === String(i)) data.correct = String(filled);
    }
    if (filled < 2) return { error: "Write at least 2 answers." };
    if (kind === "question") {
      if (!data.correct) return { error: "Choose which answer is right." };
      data.explanation = clean(form.get("explanation"), 800);
    }
  } else if (kind === "image") {
    const alt = oneLine(form.get("alt"), 300);
    if (!alt) return { error: "Describe the image for people who can't see it (alt text)." };
    const existing = block.data as Record<string, string>;
    let mediaId = existing.mediaId ?? "";
    const file = form.get("file");
    if (file instanceof File && file.size > 0) {
      if (file.size > LIMIT_IMAGE) return { error: "Use an image smaller than 1.5 MB." };
      const bytes = new Uint8Array(await file.arrayBuffer());
      const type = IMAGE_MAGIC.find(([, m]) => m.every((x, i) => bytes[i] === x))?.[0];
      if (!type) return { error: "Use a PNG, JPEG, GIF or WebP image." };
      const [{ course_id }] = await sql`SELECT course_id FROM course_items WHERE id = ${itemId}`;
      const [saved] = await sql`INSERT INTO course_media(course_id, bytes, type, size) VALUES(${course_id}, ${bytes}, ${type}, ${bytes.byteLength}) RETURNING id`;
      mediaId = saved.id as string;
    }
    if (!mediaId) return { error: "Choose an image to upload." };
    data = { mediaId, alt, caption: oneLine(form.get("caption"), 300) };
  }
  if (media.length) {
    const [{ course_id }] = await sql`SELECT course_id FROM course_items WHERE id = ${itemId}`;
    if (!(await mediaBelongs(course_id as string, media))) return { error: "A file didn't finish uploading. Upload it again." };
  }
  await sql`UPDATE content_blocks SET data = ${sql.json(data)} WHERE id = ${blockId}`;
  // Files this block no longer uses (replaced or removed).
  const before = mediaIdsIn(block.data as Record<string, unknown>);
  const after = new Set(mediaIdsIn(data));
  await deleteUnused(before.filter((m) => !after.has(m)));
  return { ok: true };
}

export async function moveBlock(b: Builder, blockId: string, direction: "up" | "down") {
  const itemId = await itemOfBlock(b, blockId);
  if (!itemId) return;
  await db().begin(async (tx) => {
    const [row] = await tx`SELECT position FROM content_blocks WHERE id = ${blockId} FOR UPDATE`;
    const [other] =
      direction === "up"
        ? await tx`SELECT id, position FROM content_blocks WHERE item_id = ${itemId} AND position < ${row.position} ORDER BY position DESC LIMIT 1`
        : await tx`SELECT id, position FROM content_blocks WHERE item_id = ${itemId} AND position > ${row.position} ORDER BY position LIMIT 1`;
    if (!other) return;
    await tx`UPDATE content_blocks SET position = ${other.position} WHERE id = ${blockId}`;
    await tx`UPDATE content_blocks SET position = ${row.position} WHERE id = ${other.id}`;
  });
}

export async function deleteBlock(b: Builder, blockId: string) {
  const itemId = await itemOfBlock(b, blockId);
  if (!itemId) return;
  const [block] = await db()`DELETE FROM content_blocks WHERE id = ${blockId} RETURNING data`;
  if (block) await deleteUnused(mediaIdsIn(block.data as Record<string, unknown>));
}

/** The lesson's knowledge check, made the first time questions are saved. */
export async function ensureCheck(b: Builder, itemId: string, questionCount: number) {
  const course = await courseOfItem(b, itemId);
  if (!course) return null;
  const sql = db();
  const [existing] = await sql`SELECT id FROM assessments WHERE item_id = ${itemId} LIMIT 1`;
  if (existing) return existing.id as string;
  // An Essentials lesson's check is that lesson's Essentials check (found by its lesson slug).
  const [row] = await sql`INSERT INTO assessments(course_id, scope, item_id, legacy_key, question_count, pass_percent, shuffle_options, status)
    VALUES(${course.id}, 'item', ${itemId}, ${course.essentials ?? null}, ${Math.max(1, questionCount)}, 70, false, 'published') RETURNING id`;
  return row.id as string;
}

export async function removeCheck(b: Builder, itemId: string) {
  if (!(await courseOfItem(b, itemId))) return;
  await db()`DELETE FROM assessments WHERE item_id = ${itemId}`;
}

export async function media(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db()`SELECT bytes, type FROM course_media WHERE id = ${id}`;
  return row ? { bytes: row.bytes as Uint8Array, type: row.type as string } : null;
}
