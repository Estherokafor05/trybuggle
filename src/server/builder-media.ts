// Files uploaded in the lesson builder: images, audio and video.
//
// Uploading takes three steps, all from the browser:
// 1. startUpload: we check the file and make a record for it.
// 2. The browser sends the file: straight to R2 when R2 is set up, or to us
//    (small files only), and we keep it in the database.
// 3. finishUpload: we check it arrived and mark it ready.
// A block then refers to the file by its id. Files no block uses any more are
// deleted.
import { randomUUID } from "node:crypto";
import { db } from "./database";
import { deleteObject, objectSize, presign, r2Configured } from "./r2";

export const MEDIA_TYPES: Record<string, "image" | "audio" | "video"> = {
  "image/png": "image",
  "image/jpeg": "image",
  "image/webp": "image",
  "image/gif": "image",
  "audio/mpeg": "audio",
  "audio/mp4": "audio",
  "audio/aac": "audio",
  "audio/wav": "audio",
  "audio/webm": "audio",
  "audio/ogg": "audio",
  "video/mp4": "video",
  "video/webm": "video",
  "video/quicktime": "video",
};

/** Kept in the database when R2 isn't set up (requests to our servers are limited to about 4.5 MB). */
export const DB_LIMIT = 4_000_000;
/** The most for one file in R2. */
export const LIMITS = { image: 10_000_000, audio: 50_000_000, video: 300_000_000 };
/** R2's free storage is 10 GB; uploads stop before then unless R2_LIMIT_GB says otherwise. */
export const storageLimit = () => Math.round(Number(process.env.R2_LIMIT_GB || 9.5) * 1e9);
export const storageWarning = () => Math.round(storageLimit() * 0.8);

const mb = (n: number) => `${Math.round(n / 1e5) / 10} MB`;

export async function storageUsed() {
  // Unfinished uploads count too, so two uploads at once can't go over.
  const [row] = await db()`SELECT coalesce(sum(size) FILTER (WHERE storage = 'r2'), 0)::bigint AS r2,
      count(*) FILTER (WHERE storage = 'r2' AND ready)::int AS files,
      coalesce(sum(size) FILTER (WHERE storage = 'db'), 0)::bigint AS dbbytes
    FROM course_media`;
  return { r2: Number(row.r2), files: row.files as number, database: Number(row.dbbytes), limit: storageLimit(), warning: storageWarning(), r2On: r2Configured() };
}

type Start = { error: string } | { id: string; method: "r2" | "direct"; uploadUrl: string };

/** Step 1: checks the file and returns where the browser should send it. */
export async function startUpload(courseId: string, input: { name: unknown; type: unknown; size: unknown; want?: unknown }): Promise<Start> {
  const type = typeof input.type === "string" ? input.type.split(";")[0].trim().toLowerCase() : "";
  const kind = MEDIA_TYPES[type];
  const size = Number(input.size);
  const name = typeof input.name === "string" ? input.name.normalize("NFC").replace(/[\p{Cc}/\\]/gu, "").slice(0, 120) : "file";
  if (!kind) return { error: "That kind of file isn't supported. Use MP4 or WebM for video, MP3, M4A, WAV or WebM for audio, and PNG, JPEG, GIF or WebP for images." };
  if (input.want && input.want !== kind) return { error: `Choose ${input.want === "audio" ? "an audio" : input.want === "video" ? "a video" : "an image"} file here.` };
  if (!Number.isFinite(size) || size <= 0) return { error: "That file is empty." };
  if (size > LIMITS[kind]) return { error: `That file is ${mb(size)}. The most for ${kind === "image" ? "an image" : `a${kind === "audio" ? "n audio" : " video"} file`} is ${mb(LIMITS[kind])}.` };
  const sql = db();
  if (r2Configured()) {
    const used = await storageUsed();
    if (used.r2 + size > used.limit)
      return { error: `Storage is nearly full (${mb(used.r2)} of ${mb(used.limit)}). Delete videos you no longer use, or raise the limit.` };
    const key = `builder/${courseId}/${randomUUID()}`;
    const [row] = await sql`INSERT INTO course_media(course_id, type, storage, object_key, size, name, ready)
      VALUES(${courseId}, ${type}, 'r2', ${key}, ${size}, ${name}, false) RETURNING id`;
    return { id: row.id as string, method: "r2", uploadUrl: presign("PUT", key, 3600) };
  }
  if (size > DB_LIMIT)
    return {
      error: `That file is ${mb(size)}. Until video storage is switched on, files can be up to ${mb(DB_LIMIT)}. Use a YouTube or Vimeo link for longer videos.`,
    };
  const [row] = await sql`INSERT INTO course_media(course_id, type, storage, size, name, ready)
    VALUES(${courseId}, ${type}, 'db', ${size}, ${name}, false) RETURNING id`;
  return { id: row.id as string, method: "direct", uploadUrl: `/api/builder-media/${row.id}` };
}

/** The course an unfinished upload belongs to, for checking who may finish it. */
export async function pendingUpload(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db()`SELECT course_id, storage, type, size, ready FROM course_media WHERE id = ${id}`;
  return row ? { courseId: row.course_id as string, storage: row.storage as "db" | "r2", type: row.type as string, size: Number(row.size), ready: Boolean(row.ready) } : null;
}

/** Step 2 for small files: keeps the bytes, after checking they really are that kind of file. */
export async function storeDirect(id: string, bytes: Uint8Array): Promise<{ error: string } | { ok: true }> {
  const pending = await pendingUpload(id);
  if (!pending || pending.storage !== "db" || pending.ready) return { error: "Start the upload again." };
  if (bytes.byteLength > DB_LIMIT) return { error: `Files can be up to ${mb(DB_LIMIT)} until video storage is switched on.` };
  if (!looksLike(pending.type, bytes)) return { error: "That file doesn't match its type. Export it again and try once more." };
  await db()`UPDATE course_media SET bytes = ${bytes}, size = ${bytes.byteLength}, ready = true WHERE id = ${id}`;
  return { ok: true };
}

/** Step 3 for R2: checks the file arrived and isn't bigger than allowed. */
export async function finishUpload(id: string): Promise<{ error: string } | { ok: true }> {
  const pending = await pendingUpload(id);
  if (!pending) return { error: "Start the upload again." };
  if (pending.ready) return { ok: true };
  if (pending.storage !== "r2") return { error: "The file didn't arrive. Try again." };
  const [row] = await db()`SELECT object_key FROM course_media WHERE id = ${id}`;
  const size = await objectSize(row.object_key as string);
  if (size === null) return { error: "The file didn't arrive. Check your connection and try again." };
  const kind = MEDIA_TYPES[pending.type];
  if (size > LIMITS[kind]) {
    await deleteMedia([id]);
    return { error: `That file is bigger than ${mb(LIMITS[kind])}.` };
  }
  await db()`UPDATE course_media SET size = ${size}, ready = true WHERE id = ${id}`;
  return { ok: true };
}

/** Checks the first bytes of a file match its type, so nothing else can be passed off as media. */
export function looksLike(type: string, b: Uint8Array) {
  const at = (offset: number, ...bytes: number[]) => bytes.every((x, i) => b[offset + i] === x);
  const ascii = (offset: number, text: string) => at(offset, ...[...text].map((c) => c.charCodeAt(0)));
  switch (type) {
    case "image/png":
      return at(0, 0x89, 0x50, 0x4e, 0x47);
    case "image/jpeg":
      return at(0, 0xff, 0xd8, 0xff);
    case "image/gif":
      return ascii(0, "GIF8");
    case "image/webp":
      return ascii(0, "RIFF") && ascii(8, "WEBP");
    case "audio/wav":
      return ascii(0, "RIFF") && ascii(8, "WAVE");
    case "audio/mpeg":
      return ascii(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
    case "audio/ogg":
      return ascii(0, "OggS");
    case "audio/aac":
      return b[0] === 0xff && (b[1] & 0xf6) === 0xf0;
    case "audio/webm":
    case "video/webm":
      return at(0, 0x1a, 0x45, 0xdf, 0xa3);
    case "audio/mp4":
    case "video/mp4":
    case "video/quicktime":
      return ascii(4, "ftyp") || ascii(4, "moov") || ascii(4, "mdat") || ascii(4, "free") || ascii(4, "wide");
  }
  return false;
}

/** Every file id a block's data refers to. */
export function mediaIdsIn(data: Record<string, unknown>): string[] {
  const ids = new Set<string>();
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  for (const [k, v] of Object.entries(data ?? {})) {
    if (typeof v !== "string") continue;
    if ((k === "mediaId" || k.endsWith("Id")) && uuid.test(v)) ids.add(v);
    if (k === "scenes") {
      try {
        for (const scene of JSON.parse(v) as Record<string, unknown>[])
          for (const f of ["image", "audio"]) if (typeof scene[f] === "string" && uuid.test(scene[f] as string)) ids.add(scene[f] as string);
      } catch {}
    }
  }
  return [...ids];
}

/** Whether every file is a finished upload for this course, of the right kind. */
export async function mediaBelongs(courseId: string, ids: { id: string; kind: "image" | "audio" | "video" }[]) {
  if (!ids.length) return true;
  const rows = await db()`SELECT id, type FROM course_media WHERE course_id = ${courseId} AND ready AND id IN ${db()(ids.map((i) => i.id))}`;
  const found = new Map(rows.map((r) => [r.id as string, MEDIA_TYPES[r.type as string]]));
  return ids.every((i) => found.get(i.id) === i.kind);
}

/** Deletes files that no block in their course refers to any more. */
export async function deleteUnused(ids: string[]) {
  if (!ids.length) return;
  const unused: string[] = [];
  for (const id of ids) {
    const [used] = await db()`SELECT 1 FROM content_blocks WHERE data::text LIKE ${`%${id}%`} LIMIT 1`;
    if (!used) unused.push(id);
  }
  await deleteMedia(unused);
}

export async function deleteMedia(ids: string[]) {
  if (!ids.length) return;
  const rows = await db()`DELETE FROM course_media WHERE id IN ${db()(ids)} RETURNING object_key`;
  for (const r of rows) if (r.object_key) await deleteObject(r.object_key as string);
}

/** Before a course is deleted: its files in R2 (the database rows go with the course). */
export async function deleteCourseFiles(courseId: string) {
  const rows = await db()`SELECT object_key FROM course_media WHERE course_id = ${courseId} AND object_key IS NOT NULL`;
  for (const r of rows) await deleteObject(r.object_key as string);
}

/** A file to send to a viewer: bytes from the database, or a short-lived link to R2. */
export async function mediaFile(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = await db()`SELECT m.type, m.storage, m.object_key, m.size, m.ready, c.status, c.organization_id
    FROM course_media m JOIN courses c ON c.id = m.course_id WHERE m.id = ${id}`;
  if (!row || !row.ready) return null;
  return {
    type: row.type as string,
    storage: row.storage as "db" | "r2",
    key: (row.object_key as string) ?? null,
    size: Number(row.size),
    published: row.status === "published",
    orgId: (row.organization_id as string) ?? null,
  };
}

/**
 * The Deep Dive course a file belongs to when the file is used only in paid
 * chapters (so it should go only to learners who have the course), or null.
 * Files used in a free chapter, or in any other kind of course, stay open.
 */
export async function paidOnlyCourse(id: string) {
  const [row] = await db()`
    WITH chapters AS (
      SELECT s.id, row_number() OVER (ORDER BY s.position) - 1 AS n
      FROM course_sections s WHERE s.course_id = (SELECT course_id FROM course_media WHERE id = ${id})
    )
    SELECT c.id, c.kind, c.free_chapters,
      (SELECT min(ch.n) FROM chapters ch JOIN course_items i ON i.section_id = ch.id
         JOIN content_blocks k ON k.item_id = i.id
        WHERE strpos(k.data::text, ${id}) > 0) AS first_chapter
    FROM course_media m JOIN courses c ON c.id = m.course_id WHERE m.id = ${id}`;
  if (!row || row.kind !== "deep_dive") return null;
  const first = row.first_chapter === null ? null : Number(row.first_chapter);
  if (first !== null && first < Number(row.free_chapters)) return null;
  return row.id as string;
}

/** A byte range of a file kept in the database (for seeking in audio and video). */
export async function mediaBytes(id: string, start?: number, end?: number) {
  const sql = db();
  if (start === undefined) {
    const [row] = await sql`SELECT bytes FROM course_media WHERE id = ${id}`;
    return row?.bytes as Uint8Array | undefined;
  }
  const [row] = await sql`SELECT substring(bytes FROM ${start + 1} FOR ${end! - start + 1}) AS part FROM course_media WHERE id = ${id}`;
  return row?.part as Uint8Array | undefined;
}
