// The lesson builder and builder courses for learners, against a real
// in-memory Postgres served over a socket.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 62000 + Math.floor(Math.random() * 1000);
let db: PGlite;
let server: PGLiteSocketServer;
let builder: typeof import("../../src/server/builder");
let learn: typeof import("../../src/server/builder-learn");
let editor: typeof import("../../src/server/question-editor");
let orgs: typeof import("../../src/server/organisations");

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  builder = await import("../../src/server/builder");
  learn = await import("../../src/server/builder-learn");
  editor = await import("../../src/server/question-editor");
  orgs = await import("../../src/server/organisations");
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
async function person(name = "Ada Obi") {
  const id = randomUUID();
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified") VALUES($1, $2, $3, true)`, [id, name, `${id}@example.com`]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return id;
}
const form = (fields: Record<string, string | File>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
async function textBlock(itemId: string, body: string, who: import("../../src/server/builder").Builder = admin) {
  const { id } = ok(await builder.addBlock(who, itemId, "text"));
  ok(await builder.updateBlock(who, id, form({ heading: "", body })));
  return id;
}
const question = (key: string) => ({
  key,
  prompt: `Which one is right for ${key}?`,
  options: [
    { id: "a", text: "The right one" },
    { id: "b", text: "A wrong one" },
  ],
  correct: "a",
  explanation: "Because it is the right one, as the lesson said.",
});

/** A published admin course: module 1 has a lesson with a check, then a plain lesson. */
async function publishedCourse(title = "Spotting scams") {
  const { id } = ok(await builder.createCourse(admin, title));
  const outline = (await builder.courseOutlineFor(admin, id))!;
  const sectionId = outline.sections[0].id;
  const first = ok(await builder.addItem(admin, sectionId, "What a scam looks like"));
  await textBlock(first.id, "Scams rush you.");
  const check = (await builder.ensureCheck(admin, first.id, 2))!;
  await editor.saveQuestions(check, admin.email, [question("q1"), question("q2")]);
  const second = ok(await builder.addItem(admin, sectionId, "What to do next"));
  await textBlock(second.id, "Stop and check.");
  ok(await builder.updateCourse(admin, id, { title, summary: "Stay safe.", status: "published" }));
  const slug = (await builder.courseOutlineFor(admin, id))!.slug;
  return { id, slug, first: first.id, second: second.id, check };
}

describe("building a course", () => {
  test("a new course is a draft with one module, and needs content before publishing", async () => {
    const { id } = ok(await builder.createCourse(admin, "Money and AI"));
    const outline = (await builder.courseOutlineFor(admin, id))!;
    assert.equal(outline.slug, "money-and-ai");
    assert.equal(outline.status, "draft");
    assert.deepEqual(outline.sections.map((s) => s.title), ["Module 1"]);
    const refused = await builder.updateCourse(admin, id, { title: "Money and AI", summary: "", status: "published" });
    assert.match((refused as { error: string }).error, /at least one lesson/);
    assert.ok("error" in (await builder.createCourse(admin, "ab")));
    // A second course with the same title still gets its own address.
    const again = ok(await builder.createCourse(admin, "Money and AI"));
    assert.notEqual((await builder.courseOutlineFor(admin, again.id))!.slug, "money-and-ai");
  });

  test("blocks are checked and stored as plain values", async () => {
    const { id } = ok(await builder.createCourse(admin, "Blocks course"));
    const section = (await builder.courseOutlineFor(admin, id))!.sections[0].id;
    const item = ok(await builder.addItem(admin, section, "All the blocks"));

    const video = ok(await builder.addBlock(admin, item.id, "video"));
    assert.match((await builder.updateBlock(admin, video.id, form({ url: "https://example.com/video" })) as { error: string }).error, /YouTube or Vimeo/);
    ok(await builder.updateBlock(admin, video.id, form({ url: "https://youtu.be/dQw4w9WgXcQ", title: "Intro" })));

    const link = ok(await builder.addBlock(admin, item.id, "link"));
    assert.ok("error" in (await builder.updateBlock(admin, link.id, form({ url: "javascript:alert(1)" }))));
    ok(await builder.updateBlock(admin, link.id, form({ url: "https://example.com/guide.pdf", label: "The guide" })));

    const image = ok(await builder.addBlock(admin, item.id, "image"));
    const fake = new File([new TextEncoder().encode("<svg onload=alert(1)>")], "x.png", { type: "image/png" });
    assert.match((await builder.updateBlock(admin, image.id, form({ alt: "A chart", file: fake })) as { error: string }).error, /PNG, JPEG/);
    const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])], "x.png", { type: "image/png" });
    assert.match((await builder.updateBlock(admin, image.id, form({ alt: "", file: png })) as { error: string }).error, /alt text/);
    ok(await builder.updateBlock(admin, image.id, form({ alt: "A chart", file: png })));

    const tip = ok(await builder.addBlock(admin, item.id, "tip"));
    ok(await builder.updateBlock(admin, tip.id, form({ tone: "warning", body: "Never share codes." })));

    const lesson = (await builder.lessonFor(admin, item.id))!;
    assert.deepEqual(lesson.blocks.map((b) => b.kind), ["video", "link", "image", "tip"]);
    assert.equal(lesson.blocks[0].data.embed, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    const media = (await builder.media(lesson.blocks[2].data.mediaId))!;
    assert.equal(media.type, "image/png");

    await builder.moveBlock(admin, tip.id, "up");
    assert.deepEqual((await builder.lessonFor(admin, item.id))!.blocks.map((b) => b.kind), ["video", "link", "tip", "image"]);
    await builder.deleteBlock(admin, image.id);
    assert.equal(await builder.media(lesson.blocks[2].data.mediaId), null, "the image goes with its block");
  });

  test("video links become privacy-friendly embeds", () => {
    assert.equal(builder.videoEmbed("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10"), "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    assert.equal(builder.videoEmbed("https://youtube.com/shorts/abcDEF12345"), "https://www.youtube-nocookie.com/embed/abcDEF12345");
    assert.equal(builder.videoEmbed("https://vimeo.com/123456789"), "https://player.vimeo.com/video/123456789");
    assert.equal(builder.videoEmbed("https://evil.example/watch?v=dQw4w9WgXcQ"), null);
    assert.equal(builder.videoEmbed("not a link"), null);
  });

  test("modules and lessons can be reordered, and a course keeps at least one module", async () => {
    const { id } = ok(await builder.createCourse(admin, "Order course"));
    const first = (await builder.courseOutlineFor(admin, id))!.sections[0].id;
    assert.ok("error" in (await builder.deleteSection(admin, first)));
    const second = ok(await builder.addSection(admin, id, "Module 2"));
    await builder.moveSection(admin, second.id, "up");
    assert.deepEqual((await builder.courseOutlineFor(admin, id))!.sections.map((s) => s.title), ["Module 2", "Module 1"]);
    const a = ok(await builder.addItem(admin, first, "Lesson A"));
    ok(await builder.addItem(admin, first, "Lesson B"));
    await builder.moveItem(admin, a.id, "down");
    assert.deepEqual((await builder.courseOutlineFor(admin, id))!.sections[1].items.map((i) => i.title), ["Lesson B", "Lesson A"]);
    ok(await builder.deleteSection(admin, second.id));
  });

  test("the AI Literacy course from the files can't be changed in the builder", async () => {
    const [files] = (await db.query<{ id: string }>(`INSERT INTO courses(slug, title, source) VALUES('from-files', 'From files', 'files') RETURNING id`)).rows;
    assert.equal(await builder.courseOutlineFor(admin, files.id), null);
    assert.ok("error" in (await builder.updateCourse(admin, files.id, { title: "Hacked", summary: "", status: "draft" })));
    assert.equal(await builder.deleteCourse(admin, files.id), false);
    assert.ok(!(await builder.listBuilderCourses(admin)).some((c) => c.id === files.id));
  });
});

describe("organisation courses", () => {
  test("only that organisation's managers can build them, and only its members see them", async () => {
    const owner = await person("Olu Owner");
    const outsider = await person("Out Sider");
    const { slug } = ok(await orgs.createOrganisation(owner, "Sunrise School"));
    const { org } = (await orgs.orgForMember(slug, owner))!;
    const team = { kind: "org" as const, orgId: org.id, userId: owner };
    const { id } = ok(await builder.createCourse(team, "Staff training"));
    const section = (await builder.courseOutlineFor(team, id))!.sections[0].id;
    const item = ok(await builder.addItem(team, section, "Welcome to the team"));
    await textBlock(item.id, "Hello.", team);
    ok(await builder.updateCourse(team, id, { title: "Staff training", summary: "", status: "published" }));

    // Admins and other organisations don't see or change it in their builder.
    assert.equal(await builder.courseOutlineFor(admin, id), null);
    const other = ok(await orgs.createOrganisation(outsider, "Other Org"));
    const otherOrg = (await orgs.orgForMember(other.slug, outsider))!.org;
    assert.equal(await builder.courseOutlineFor({ kind: "org", orgId: otherOrg.id, userId: outsider }, id), null);

    const courseSlug = (await builder.courseOutlineFor(team, id))!.slug;
    assert.ok((await learn.visibleCourses(owner)).some((c) => c.slug === courseSlug && c.from === "Sunrise School"));
    assert.ok(!(await learn.visibleCourses(outsider)).some((c) => c.slug === courseSlug));
    assert.ok(!(await learn.visibleCourses(null)).some((c) => c.slug === courseSlug));
    assert.equal(await learn.courseForLearner(courseSlug, outsider), null);
    assert.deepEqual(await learn.courseForLearner(courseSlug, null), { signInNeeded: true });
  });

  test("an empty organisation that's removed takes its courses with it", async () => {
    const owner = await person("Solo Owner");
    const { slug } = ok(await orgs.createOrganisation(owner, "Short Lived"));
    const { org } = (await orgs.orgForMember(slug, owner))!;
    const { id } = ok(await builder.createCourse({ kind: "org", orgId: org.id, userId: owner }, "Gone soon"));
    await orgs.deleteEmptyOrganisations(owner);
    assert.equal((await db.query(`SELECT 1 FROM courses WHERE id = $1`, [id])).rows.length, 0);
  });
});

describe("learning a builder course", () => {
  test("drafts are hidden; published courses are open to everyone", async () => {
    const { id } = ok(await builder.createCourse(admin, "Still a draft"));
    const slug = (await builder.courseOutlineFor(admin, id))!.slug;
    assert.equal(await learn.courseForLearner(slug, null), null);
    const course = await publishedCourse("Open course");
    assert.ok((await learn.visibleCourses(null)).some((c) => c.slug === course.slug));
  });

  test("a lesson can need a computer, and learners see that in the outline", async () => {
    const learner = await person();
    const course = await publishedCourse("Hands-on course");
    const details = { title: "What to do next", summary: "", minutes: 10 };
    assert.equal((await builder.lessonFor(admin, course.second))!.computerOnly, false);
    ok(await builder.updateItem(admin, course.second, { ...details, computerOnly: true }));
    assert.equal((await builder.lessonFor(admin, course.second))!.computerOnly, true);
    // Saving without the setting (an older form) leaves it as it was.
    ok(await builder.updateItem(admin, course.second, details));
    assert.equal((await builder.lessonFor(admin, course.second))!.computerOnly, true);
    const view = (await learn.courseForLearner(course.slug, learner)) as Exclude<Awaited<ReturnType<typeof learn.courseForLearner>>, null | { signInNeeded: true }>;
    assert.deepEqual(view.lessons.map((l) => l.computerOnly), [false, true]);
    ok(await builder.updateItem(admin, course.second, { ...details, computerOnly: false }));
    assert.equal((await builder.lessonFor(admin, course.second))!.computerOnly, false);
  });

  test("lessons open one at a time: a check to pass, or mark as done", async () => {
    const learner = await person();
    const course = await publishedCourse("In order course");
    let view = (await learn.courseForLearner(course.slug, learner)) as Exclude<Awaited<ReturnType<typeof learn.courseForLearner>>, null | { signInNeeded: true }>;
    assert.deepEqual(view.lessons.map((l) => l.state), ["open", "locked"]);

    // The second lesson can't be marked done yet, and the first needs its check.
    assert.equal(await learn.markDone(course.slug, course.second, learner), false);
    assert.equal(await learn.markDone(course.slug, course.first, learner), false);

    const loaded = await learn.loadBuilderCheck(course.check, learner);
    const data = loaded.data as { questions: { id: string; options: { id: string }[] }[]; passMark: number };
    assert.equal(data.questions.length, 2);
    assert.equal(data.passMark, 2);
    assert.ok(!JSON.stringify(data.questions).includes("correct"), "right answers are never sent");

    const wrong = await learn.submitBuilderCheck(course.check, learner, { version: 1, submissionKey: randomUUID(), answers: { q1: "a", q2: "b" } });
    assert.equal((wrong.data as { passed: boolean }).passed, false);
    view = (await learn.courseForLearner(course.slug, learner)) as typeof view;
    assert.deepEqual(view.lessons.map((l) => l.state), ["open", "locked"]);

    const key = randomUUID();
    const right = await learn.submitBuilderCheck(course.check, learner, { version: 1, submissionKey: key, answers: { q1: "a", q2: "a" } });
    assert.equal((right.data as { passed: boolean }).passed, true);
    // The same submission again is not a second attempt.
    await learn.submitBuilderCheck(course.check, learner, { version: 1, submissionKey: key, answers: { q1: "a", q2: "a" } });
    assert.equal((await db.query(`SELECT 1 FROM builder_attempts WHERE learner_id = $1`, [learner])).rows.length, 2);

    view = (await learn.courseForLearner(course.slug, learner)) as typeof view;
    assert.deepEqual(view.lessons.map((l) => l.state), ["done", "open"]);
    assert.equal(await learn.markDone(course.slug, course.second, learner), true);
    view = (await learn.courseForLearner(course.slug, learner)) as typeof view;
    assert.equal(view.done, 2);
  });

  test("a check in a locked lesson or a draft course can't be taken", async () => {
    const learner = await person();
    const course = await publishedCourse("Locked check course");
    const section = (await builder.courseOutlineFor(admin, course.id))!.sections[0].id;
    const third = ok(await builder.addItem(admin, section, "Third lesson"));
    const check = (await builder.ensureCheck(admin, third.id, 1))!;
    await editor.saveQuestions(check, admin.email, [question("only")]);
    const locked = await learn.submitBuilderCheck(check, learner, { version: 1, submissionKey: randomUUID(), answers: { only: "a" } });
    assert.equal(locked.failure?.status, 403);

    ok(await builder.updateCourse(admin, course.id, { title: "Locked check course", summary: "", status: "draft" }));
    assert.equal((await learn.loadBuilderCheck(course.check, learner)).failure?.status, 404);
  });

  test("tries limits are kept", async () => {
    const learner = await person();
    const course = await publishedCourse("Tries course");
    await db.query(`UPDATE assessments SET max_attempts = 1 WHERE id = $1`, [course.check]);
    const answers = { q1: "b", q2: "b" };
    assert.ok((await learn.submitBuilderCheck(course.check, learner, { version: 1, submissionKey: randomUUID(), answers })).data);
    const again = await learn.submitBuilderCheck(course.check, learner, { version: 1, submissionKey: randomUUID(), answers });
    assert.equal(again.failure?.status, 409);
  });

  test("removing a check means the lesson is finished with mark as done", async () => {
    const learner = await person();
    const course = await publishedCourse("Removed check course");
    await builder.removeCheck(admin, course.first);
    assert.equal(await learn.markDone(course.slug, course.first, learner), true);
  });
});

describe("lesson builder, version 2", () => {
  let media: typeof import("../../src/server/builder-media");
  before(async () => {
    media = await import("../../src/server/builder-media");
  });
  async function lesson(title = "A lesson") {
    const { id } = ok(await builder.createCourse(admin, `Course for ${title}`));
    const section = (await builder.courseOutlineFor(admin, id))!.sections[0].id;
    return { course: id, item: ok(await builder.addItem(admin, section, title)).id };
  }
  const kinds = async (item: string) => (await builder.lessonFor(admin, item))!.blocks.map((b) => b.kind);
  const err = (v: unknown) => (v as { error: string }).error;

  test("teaching blocks are checked: parts, explain it, steps, compare, key words, conversation", async () => {
    const { item } = await lesson("Teaching blocks");
    const add = async (kind: string, fields: Record<string, string>) => {
      const { id } = ok(await builder.addBlock(admin, item, kind));
      return { id, out: await builder.updateBlock(admin, id, form(fields)) };
    };
    assert.match(err((await add("part", { title: "" })).out), /Give the part a name/);
    assert.match(err((await add("explain", { idea: "AI finds patterns" })).out), /Explain the idea, or give an example/);
    assert.match(err((await add("steps", { steps: "Only one" })).out), /at least 2 steps/);
    assert.match(err((await add("compare", { leftLabel: "AI", left: "Learns", rightLabel: "", right: "x" })).out), /Name both sides/);
    assert.match(err((await add("glossary", { terms: "Prompt what you type" })).out), /Word: what it means/);
    assert.match(err((await add("chat", { lines: "Maya: hi\nno colon here" })).out), /Name: message/);

    const part = await add("part", { title: "  Learn  ", intro: "The idea." });
    ok(part.out);
    const steps = await add("steps", { steps: "Open the app\n\n  Type your question  \nCheck the answer" });
    ok(steps.out);
    const chat = await add("chat", { lines: "Maya: Write an email\nAI: Sure, who is it for?" });
    ok(chat.out);
    const l = (await builder.lessonFor(admin, item))!;
    const byId = new Map(l.blocks.map((b) => [b.id, b]));
    assert.equal(byId.get(part.id)!.data.title, "Learn");
    assert.equal(byId.get(steps.id)!.data.steps, "Open the app\nType your question\nCheck the answer");
    assert.equal(byId.get(chat.id)!.type, "chat");
  });

  test("practice blocks: a quick question needs a right answer; each choice needs a response; sort it needs both groups", async () => {
    const { item } = await lesson("Practice blocks");
    const q = ok(await builder.addBlock(admin, item, "question"));
    assert.match(err(await builder.updateBlock(admin, q.id, form({ prompt: "Which is AI?", option1: "A spam filter", option2: "A light switch" }))), /Choose which answer is right/);
    // Empty answer rows are skipped, and the right answer follows its answer.
    ok(await builder.updateBlock(admin, q.id, form({ prompt: "Which is AI?", option1: "A light switch", option2: "", option3: "A spam filter", correct: "3", explanation: "It learns." })));
    const qd = (await builder.lessonFor(admin, item))!.blocks.find((b) => b.id === q.id)!.data;
    assert.deepEqual([qd.option1, qd.option2, qd.correct, qd.option3], ["A light switch", "A spam filter", "2", undefined]);

    const c = ok(await builder.addBlock(admin, item, "choice"));
    assert.match(err(await builder.updateBlock(admin, c.id, form({ prompt: "Your boss asks…", option1: "Paste it in", option2: "Ask first", response1: "Risky." }))), /what happens when a learner picks "Ask first"/);
    ok(await builder.updateBlock(admin, c.id, form({ prompt: "Your boss asks…", option1: "Paste it in", option2: "Ask first", response1: "Risky.", response2: "Good call." })));

    const s = ok(await builder.addBlock(admin, item, "sort"));
    assert.match(err(await builder.updateBlock(admin, s.id, form({ prompt: "Which use AI?", groupA: "AI", groupB: "Not AI", itemsA: "Spam filter", itemsB: "" }))), /at least one card for each group/);
    ok(await builder.updateBlock(admin, s.id, form({ prompt: "Which use AI?", groupA: "AI", groupB: "Not AI", itemsA: "Spam filter\nFace unlock", itemsB: "Calculator" })));
    assert.deepEqual(await kinds(item), ["question", "choice", "sort"]);
  });

  test("blocks can be added anywhere, dragged into a new order, and copied", async () => {
    const { item } = await lesson("Ordering");
    const a = await textBlock(item, "A");
    const c = await textBlock(item, "C");
    const b = ok(await builder.addBlock(admin, item, "tip", a));
    const text = async () => (await builder.lessonFor(admin, item))!.blocks.map((x) => x.data.body || x.kind);
    assert.deepEqual(await text(), ["A", "tip", "C"]);
    ok(await builder.reorderBlocks(admin, item, [c, b.id, a]));
    assert.deepEqual(await text(), ["C", "tip", "A"]);
    // The order must list every block exactly once.
    assert.match(err(await builder.reorderBlocks(admin, item, [c, a])), /changed since you opened it/);
    assert.match(err(await builder.reorderBlocks(admin, item, [c, c, a])), /changed since you opened it/);
    const copy = ok(await builder.duplicateBlock(admin, c));
    const l = (await builder.lessonFor(admin, item))!;
    assert.deepEqual(l.blocks.map((x) => x.id).slice(0, 2), [c, copy.id]);
    assert.equal(l.blocks[1].data.body, "C");
  });

  test("an empty one-page lesson can start with Watch, Learn, Try it and Reflect", async () => {
    const { item } = await lesson("Template");
    ok(await builder.updateItem(admin, item, { title: "Template", summary: "", minutes: 5, layout: "one" }));
    ok(await builder.addTemplate(admin, item));
    const l = (await builder.lessonFor(admin, item))!;
    assert.deepEqual(l.blocks.map((b) => b.data.title), ["Watch", "Learn", "Try it", "Reflect"]);
    assert.match(err(await builder.addTemplate(admin, item)), /already has blocks/);
  });

  test("uploads: small files go in the database after their contents are checked", async () => {
    const { course, item } = await lesson("Uploads");
    assert.match(err(await media.startUpload(course, { name: "x.exe", type: "application/x-msdownload", size: 10 })), /isn't supported/);
    assert.match(err(await media.startUpload(course, { name: "a.mp3", type: "audio/mpeg", size: 10, want: "video" })), /a video file/);
    assert.match(err(await media.startUpload(course, { name: "big.mp4", type: "video/mp4", size: 20_000_000 })), /Until video storage is switched on/);
    const start = await media.startUpload(course, { name: "voice.mp3", type: "audio/mpeg", size: 6 });
    assert.ok("id" in start && start.method === "direct");
    const id = (start as { id: string }).id;
    // Not ready yet, so no block can use it.
    const audio = ok(await builder.addBlock(admin, item, "audio"));
    assert.match(err(await builder.updateBlock(admin, audio.id, form({ mediaId: id }))), /didn't finish uploading/);
    assert.match(err(await media.storeDirect(id, new TextEncoder().encode("<html>"))), /doesn't match its type/);
    ok(await media.storeDirect(id, new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0])));
    assert.match(err(await media.storeDirect(id, new Uint8Array([0x49, 0x44, 0x33]))), /Start the upload again/);
    ok(await builder.updateBlock(admin, audio.id, form({ mediaId: id, title: "Listen", transcript: "Hello." })));
    // An audio file can't stand in for a video.
    const video = ok(await builder.addBlock(admin, item, "video"));
    assert.match(err(await builder.updateBlock(admin, video.id, form({ source: "upload", mediaId: id }))), /didn't finish uploading/);
    // With a file and no link, the video counts as uploaded even if the link
    // option is still ticked; the file is checked the same way.
    assert.match(err(await builder.updateBlock(admin, video.id, form({ source: "link", url: "", mediaId: id }))), /didn't finish uploading/);
    // Files from another course can't be used either.
    const other = await lesson("Another");
    const foreign = ok(await builder.addBlock(admin, other.item, "audio"));
    assert.match(err(await builder.updateBlock(admin, foreign.id, form({ mediaId: id }))), /didn't finish uploading/);
    const file = (await media.mediaFile(id))!;
    assert.equal(file.type, "audio/mpeg");
    assert.deepEqual([...((await media.mediaBytes(id, 1, 2)) ?? [])], [0x44, 0x33]);
  });

  test("a video with an uploaded file and no link saves as an upload, whichever option is ticked", async () => {
    const { course, item } = await lesson("Upload choice");
    const start = (await media.startUpload(course, { name: "clip.mp4", type: "video/mp4", size: 8, want: "video" })) as { id: string };
    ok(await media.storeDirect(start.id, new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70])));
    const video = ok(await builder.addBlock(admin, item, "video"));
    ok(await builder.updateBlock(admin, video.id, form({ source: "link", url: "", mediaId: start.id, title: "Clip" })));
    const saved = (await builder.lessonFor(admin, item))!.blocks[0].data;
    assert.equal(saved.source, "upload");
    assert.equal(saved.mediaId, start.id);
    // A link still wins when there is one.
    ok(await builder.updateBlock(admin, video.id, form({ source: "link", url: "https://youtu.be/dQw4w9WgXcQ", mediaId: start.id, title: "Clip" })));
    assert.equal((await builder.lessonFor(admin, item))!.blocks[0].data.source, "link");
    // No file and no link is still an error.
    assert.match(err(await builder.updateBlock(admin, video.id, form({ source: "link", url: "", mediaId: "" }))), /YouTube or Vimeo/);
  });

  test("a narrated story keeps its scenes; files no block uses any more are deleted, shared ones are kept", async () => {
    const { course, item } = await lesson("Story");
    const upload = async (type: string, bytes: number[]) => {
      const s = (await media.startUpload(course, { name: "f", type, size: bytes.length })) as { id: string };
      ok(await media.storeDirect(s.id, new Uint8Array(bytes)));
      return s.id;
    };
    const pic = await upload("image/png", [0x89, 0x50, 0x4e, 0x47, 0, 0]);
    const voice = await upload("audio/mpeg", [0x49, 0x44, 0x33, 0, 0]);
    const story = ok(await builder.addBlock(admin, item, "story"));
    const scenes = (list: object[]) => form({ title: "Maya's morning", scenes: JSON.stringify(list) });
    assert.match(err(await builder.updateBlock(admin, story.id, scenes([]))), /at least one scene/);
    assert.match(err(await builder.updateBlock(admin, story.id, scenes([{ image: pic, alt: "", script: "Hi" }]))), /Describe the picture in scene 1/);
    assert.match(err(await builder.updateBlock(admin, story.id, scenes([{ image: pic, alt: "Maya", audio: voice, script: "" }]))), /script for scene 1/);
    ok(await builder.updateBlock(admin, story.id, scenes([{ image: pic, alt: "Maya at her desk", audio: voice, script: "Maya opens her laptop." }, { script: "Then she stops." }])));
    const saved = (await builder.lessonFor(admin, item))!.blocks[0];
    assert.equal(saved.type, "story_film");
    assert.equal(JSON.parse(saved.data.scenes).length, 2);
    assert.deepEqual(media.mediaIdsIn(saved.data).sort(), [pic, voice].sort());

    // A copy shares the files: removing the original keeps them for the copy.
    const copy = ok(await builder.duplicateBlock(admin, story.id));
    await builder.deleteBlock(admin, story.id);
    assert.ok(await media.mediaFile(pic));
    // Taking the voice out of the copy deletes it; deleting the copy deletes the picture.
    ok(await builder.updateBlock(admin, copy.id, scenes([{ image: pic, alt: "Maya at her desk", script: "Maya opens her laptop." }])));
    assert.equal(await media.mediaFile(voice), null);
    await builder.deleteBlock(admin, copy.id);
    assert.equal(await media.mediaFile(pic), null);
  });

  test("storage: R2 links are signed the way AWS documents, and usage is counted", async () => {
    const r2 = await import("../../src/server/r2");
    const url = r2.presignWith(
      { host: "examplebucket.s3.amazonaws.com", path: "/test.txt", region: "us-east-1", keyId: "AKIAIOSFODNN7EXAMPLE", secret: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" },
      "GET",
      86400,
      new Date("2013-05-24T00:00:00Z"),
    );
    assert.ok(url.endsWith("X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404"));
    const used = await media.storageUsed();
    assert.equal(used.r2On, false);
    assert.equal(used.limit, 9_500_000_000);
    assert.equal(media.looksLike("video/mp4", new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70])), true);
    assert.equal(media.looksLike("video/mp4", new TextEncoder().encode("<script>")), false);
  });
});

describe("two ways to learn", () => {
  let media: typeof import("../../src/server/builder-media");
  before(async () => {
    media = await import("../../src/server/builder-media");
  });
  async function lesson(title = "A lesson") {
    const { id } = ok(await builder.createCourse(admin, `Two ways: ${title}`));
    const section = (await builder.courseOutlineFor(admin, id))!.sections[0].id;
    return { course: id, item: ok(await builder.addItem(admin, section, title)).id };
  }
  const err = (v: unknown) => (v as { error: string }).error;
  /** Each block as "tab:kind", in the lesson's order. */
  const tabs = async (item: string) => (await builder.lessonFor(admin, item))!.blocks.map((b) => `${b.route ?? "-"}:${b.kind}`);

  test("new lessons have two tabs; blocks go in the tab asked for, Watch and listen before Read and explore", async () => {
    const { item } = await lesson("Tabs");
    assert.equal((await builder.lessonFor(admin, item))!.layout, "two");
    const step = ok(await builder.addBlock(admin, item, "part", undefined, "explore"));
    const explain = ok(await builder.addBlock(admin, item, "explain"));
    const story = ok(await builder.addBlock(admin, item, "story", undefined, "watch"));
    // After a block, in that block's tab.
    const tip = ok(await builder.addBlock(admin, item, "tip", step.id, "watch"));
    const audio = ok(await builder.addBlock(admin, item, "audio", undefined, "watch"));
    assert.deepEqual(await tabs(item), ["watch:story", "watch:audio", "explore:part", "explore:tip", "explore:explain"]);

    // Dragging reorders one tab; the other keeps its order.
    ok(await builder.reorderBlocks(admin, item, [audio.id, story.id], "watch"));
    ok(await builder.reorderBlocks(admin, item, [step.id, explain.id, tip.id], "explore"));
    assert.deepEqual(await tabs(item), ["watch:audio", "watch:story", "explore:part", "explore:explain", "explore:tip"]);
    assert.match(err(await builder.reorderBlocks(admin, item, [audio.id, story.id, step.id], "watch")), /changed since you opened it/);
    // ↑ and ↓ stay inside the tab.
    await builder.moveBlock(admin, step.id, "up");
    assert.deepEqual(await tabs(item), ["watch:audio", "watch:story", "explore:part", "explore:explain", "explore:tip"]);
    // A block can move to the other tab, to its end.
    assert.deepEqual(ok(await builder.switchTab(admin, explain.id)), { route: "watch" });
    assert.deepEqual(await tabs(item), ["watch:audio", "watch:story", "watch:explain", "explore:part", "explore:tip"]);
    ok(await builder.switchTab(admin, story.id));
    assert.deepEqual(await tabs(item), ["watch:audio", "watch:explain", "explore:part", "explore:tip", "explore:story"]);
    // A copy stays in its tab.
    ok(await builder.duplicateBlock(admin, audio.id));
    assert.deepEqual((await tabs(item)).slice(0, 2), ["watch:audio", "watch:audio"]);
  });

  test("Read and explore can start with four steps; a one-page lesson can switch to two tabs", async () => {
    const { item } = await lesson("Steps");
    ok(await builder.addBlock(admin, item, "video", undefined, "watch"));
    assert.deepEqual(ok(await builder.addTemplate(admin, item)), { ok: true, two: true });
    const l = (await builder.lessonFor(admin, item))!;
    assert.deepEqual(
      l.blocks.map((b) => `${b.route}:${b.data.title ?? ""}`),
      ["watch:", "explore:The big idea", "explore:See it in action", "explore:Try it yourself", "explore:Think about it"],
    );
    assert.match(err(await builder.addTemplate(admin, item)), /already has steps/);

    // A lesson from before: everything on one page, with no tabs.
    const old = await lesson("Old lesson");
    ok(await builder.updateItem(admin, old.item, { title: "Old lesson", summary: "", minutes: 5, layout: "one" }));
    ok(await builder.addTemplate(admin, old.item));
    await textBlock(old.item, "Some words");
    ok(await builder.addBlock(admin, old.item, "story"));
    assert.ok((await tabs(old.item)).every((t) => t.startsWith("-:")));
    // Switching: the story goes to Watch and listen, the rest to Read and explore, in order.
    ok(await builder.updateItem(admin, old.item, { title: "Old lesson", summary: "", minutes: 5, layout: "two" }));
    assert.deepEqual(await tabs(old.item), ["watch:story", "explore:part", "explore:part", "explore:part", "explore:part", "explore:text"]);
    // And back: one page again, keeping each block's tab for next time.
    ok(await builder.updateItem(admin, old.item, { title: "Old lesson", summary: "", minutes: 5, layout: "one" }));
    const back = (await builder.lessonFor(admin, old.item))!;
    assert.equal(back.layout, "one");
    assert.equal(back.blocks[0].route, "watch");
    // Learners get the layout with the lesson.
    const outline = (await builder.courseOutlineFor(admin, back.course.id))!;
    assert.equal(outline.sections[0].items[0].layout, "one");
  });

  test("AI reply, Put it in order and Spot the mistakes are checked", async () => {
    const { item } = await lesson("New blocks");
    const add = async (kind: string, fields: Record<string, string>) => {
      const { id } = ok(await builder.addBlock(admin, item, kind));
      return { id, out: await builder.updateBlock(admin, id, form(fields)) };
    };
    assert.match(err((await add("ai_reply", { prompt: "Hi", reply: "" })).out), /what the person asks/);
    assert.match(err((await add("ai_reply", { prompt: "What is 2+2?", reply: "" })).out), /the AI tool's reply/);
    const ai = await add("ai_reply", { prompt: "Write a birthday message for my aunt", reply: "Happy birthday, Auntie!\nWishing you joy." });
    ok(ai.out);

    assert.match(err((await add("order", { prompt: "Put these in order", items: "One\nTwo" })).out), /at least 3 cards/);
    assert.match(err((await add("order", { prompt: "Put these in order", items: "One\nTwo\none" })).out), /Make each card different/);
    assert.match(err((await add("order", { prompt: "Put these in order", items: "1\n2\n3\n4\n5\n6\n7\n8\n9" })).out), /up to 8 cards/);
    const order = await add("order", { prompt: "Put the steps in order", items: " Stop \n\nCheck the sender\nAsk someone you trust" });
    ok(order.out);

    assert.match(err((await add("spot", { prompt: "Find the mistakes", text: "All fine here." })).out), /Mark at least one mistake/);
    assert.match(err((await add("spot", { prompt: "Find the mistakes", text: "Paris is in [France|x] and [Spain." })).out), /one \| in the middle/);
    assert.match(err((await add("spot", { prompt: "Find the mistakes", text: "[Wrong|Why]" })).out), /correct text around/);
    const spot = await add("spot", { prompt: "Tap the 2 mistakes", text: "The tower is in Paris. [It was built in 1999.|It was finished in 1889.] [It is 30 metres tall.|It is about 330 metres tall.]" });
    ok(spot.out);

    const l = (await builder.lessonFor(admin, item))!;
    const byId = new Map(l.blocks.map((b) => [b.id, b]));
    assert.deepEqual(
      [byId.get(ai.id)!.data.tool, byId.get(ai.id)!.data.asker, byId.get(ai.id)!.type],
      ["AI tool", "You", "ai_reply"],
    );
    assert.equal(byId.get(order.id)!.data.items, "Stop\nCheck the sender\nAsk someone you trust");
    const { spotParts } = await import("../../src/lib/builder-blocks");
    const parts = spotParts(byId.get(spot.id)!.data.text);
    assert.deepEqual(parts.map((p) => p.kind), ["text", "mistake", "text", "mistake"]);
    assert.deepEqual(parts[1], { kind: "mistake", text: "It was built in 1999.", why: "It was finished in 1889." });
  });

  test("Code and Terminal commands keep code as typed", async () => {
    const { item } = await lesson("Code blocks");
    const add = async (kind: string, fields: Record<string, string>) => {
      const { id } = ok(await builder.addBlock(admin, item, kind));
      return { id, out: await builder.updateBlock(admin, id, form(fields)) };
    };
    assert.match(err((await add("code", { code: "  \n\n " })).out), /Paste the code/);
    assert.match(err((await add("code", { code: Array(201).fill("x").join("\n") })).out), /up to 200 lines/);
    const code = await add("code", {
      title: "tests/login.spec.ts",
      language: "TypeScript",
      code: "\r\n\ntest('log in', async ({ page }) => {\r\n\tawait page.goto('/');   \r\n\r\n  await expect(page).toHaveTitle(/Shop/);\r\n});\n\n",
    });
    ok(code.out);

    assert.match(err((await add("terminal", { commands: "" })).out), /commands to type/);
    assert.match(err((await add("terminal", { commands: "$ npx playwright test" })).out), /Leave out the \$/);
    const term = await add("terminal", { commands: "npm init playwright@latest\n\n  npx playwright test  ", output: "  3 passed (4.2s)\n" });
    ok(term.out);

    const l = (await builder.lessonFor(admin, item))!;
    const byId = new Map(l.blocks.map((b) => [b.id, b]));
    const c = byId.get(code.id)!;
    assert.equal(c.type, "code");
    // Indentation inside stays; tabs become two spaces; trailing spaces and outer blank lines go.
    assert.equal(c.data.code, "test('log in', async ({ page }) => {\n  await page.goto('/');\n\n  await expect(page).toHaveTitle(/Shop/);\n});");
    assert.deepEqual([c.data.title, c.data.language], ["tests/login.spec.ts", "TypeScript"]);
    const t = byId.get(term.id)!;
    assert.equal(t.type, "terminal");
    assert.equal(t.data.commands, "npm init playwright@latest\nnpx playwright test");
    assert.equal(t.data.output, "  3 passed (4.2s)");
  });

  test("Explore a picture needs a picture from this course, described, with named points", async () => {
    const { course, item } = await lesson("Picture");
    const s = (await media.startUpload(course, { name: "phone.png", type: "image/png", size: 6 })) as { id: string };
    ok(await media.storeDirect(s.id, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0])));
    const pic = ok(await builder.addBlock(admin, item, "hotspots"));
    const save = (fields: Record<string, string>, points: object[]) =>
      builder.updateBlock(admin, pic.id, form({ mediaId: s.id, alt: "A text message on a phone", ...fields, points: JSON.stringify(points) }));
    assert.match(err(await builder.updateBlock(admin, pic.id, form({ alt: "x", points: "[]" }))), /Upload the picture/);
    assert.match(err(await save({ alt: "" }, [{ x: 10, y: 10, label: "A", body: "B" }])), /Describe the picture/);
    assert.match(err(await save({}, [])), /add at least one point/);
    assert.match(err(await save({}, [{ x: 10, y: 10, label: "Sender", body: "" }])), /Give point 1 a name and an explanation/);
    const nine = Array.from({ length: 9 }, (_, i) => ({ x: i * 10, y: 5, label: `P${i}`, body: "Why" }));
    assert.match(err(await save({}, nine)), /up to 8 points/);
    ok(await save({ title: "Spot the signs" }, [{ x: 150, y: -4, label: " Sender ", body: "An unknown number." }, { x: 42.345, y: 70, label: "Link", body: "A strange link." }, { x: "a", y: 3 }]));
    const block = (await builder.lessonFor(admin, item))!.blocks[0];
    assert.deepEqual(JSON.parse(block.data.points), [
      { x: 100, y: 0, label: "Sender", body: "An unknown number." },
      { x: 42.3, y: 70, label: "Link", body: "A strange link." },
    ]);
    assert.deepEqual(media.mediaIdsIn(block.data), [s.id]);
    // A picture from another course can't be used.
    const other = await lesson("Elsewhere");
    const foreign = ok(await builder.addBlock(admin, other.item, "hotspots"));
    assert.match(
      err(await builder.updateBlock(admin, foreign.id, form({ mediaId: s.id, alt: "A phone", points: JSON.stringify([{ x: 1, y: 1, label: "A", body: "B" }]) }))),
      /didn't finish uploading/,
    );
    // Removing the block removes the picture.
    await builder.deleteBlock(admin, pic.id);
    assert.equal(await media.mediaFile(s.id), null);
  });

  test("learners get each block's tab and the lesson's layout", async () => {
    const { course, item } = await lesson("For learners");
    ok(await builder.addBlock(admin, item, "story", undefined, "watch"));
    await textBlock(item, "Read this.");
    ok(await builder.updateCourse(admin, course, { title: "Two ways: For learners", summary: "", status: "published" }));
    const learner = await person();
    const c = await learn.courseForLearner((await builder.courseOutlineFor(admin, course))!.slug, learner);
    assert.ok(c && !("signInNeeded" in c));
    assert.equal(c.lessons[0].layout, "two");
    const blocks = await learn.blocksFor(item);
    assert.deepEqual(blocks.map((b) => b.route), ["watch", "explore"]);
  });
});
