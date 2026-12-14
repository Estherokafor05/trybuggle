// The Career Visibility Playbook's storage and rules, against a real in-memory Postgres.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { parseRecord, type PlaybookRecord } from "../../src/lib/playbook/schema";
import {
  baselineId,
  coreTopics,
  isOpen,
  keys,
  nextStep,
  positioningStatement,
  priorities,
  searchCheckId,
  stateFrom,
  stepTwoKeys,
} from "../../src/lib/playbook/rules";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 60000 + Math.floor(Math.random() * 900);
let db: PGlite;
let server: PGLiteSocketServer;
let playbook: typeof import("../../src/server/playbook");
let accounts: typeof import("../../src/server/accounts");

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  playbook = await import("../../src/server/playbook");
  accounts = await import("../../src/server/accounts");
});
after(async () => {
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});

async function person() {
  const id = randomUUID();
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified") VALUES($1, 'Ada Test', $2, true)`, [
    id,
    `${id}@example.com`,
  ]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return id;
}
let clock = Date.parse("2026-12-01T09:00:00Z");
const at = () => new Date((clock += 1000)).toISOString();
const rec = (
  kind: PlaybookRecord["kind"],
  id: string,
  data: PlaybookRecord["data"],
  extra: Partial<PlaybookRecord> = {},
): PlaybookRecord => ({
  kind,
  id,
  updatedAt: at(),
  data,
  ...extra,
});

/** Everything Step 1 needs. */
function stepOne(): PlaybookRecord[] {
  return [
    rec("answers", keys.name, { value: "Ada Test" }),
    rec("answers", keys.role, { value: "Senior QA Engineer" }),
    rec("answers", keys.city, { value: "Leeds" }),
    rec("answers", keys.searchAnswer, { value: "Only my old employer's page came up." }),
    ...(["positioning", "proof", "linkedin", "online", "ai", "content", "network", "speaking"] as const).map((area, i) =>
      rec("self_scores", baselineId(area), { cycle: 1, day: 0, area, score: (i % 5) + 1, notes: null }),
    ),
    ...["google", "linkedin", "chatgpt", "perplexity"].map((tool) =>
      rec("ai_checks", searchCheckId(tool), {
        cycle: 1,
        step: 1,
        tool,
        prompt: "who_is",
        answer: "Not much",
        accuracy: "partly",
      }),
    ),
  ];
}

/** Everything Step 2 needs: 3 of the 5 results is enough. */
function stepTwo(): PlaybookRecord[] {
  const a = (id: string, value: string) => rec("answers", id, { value });
  return [
    a(stepTwoKeys.problem, "I help fintech teams ship releases without late-night rollbacks."),
    a(stepTwoKeys.evidence(1), "Cut release defects by 40%"),
    a(stepTwoKeys.evidence(2), "Built a test suite used by 6 teams"),
    a(stepTwoKeys.evidence(4), "Trained 12 testers in exploratory testing"),
    a(stepTwoKeys.advantage, "Tester who spent 4 years in payments compliance"),
    a(stepTwoKeys.blank("audience"), "fintech teams"),
    a(stepTwoKeys.blank("outcome"), "release with confidence"),
    a(stepTwoKeys.blank("how"), "risk-based testing"),
    a(stepTwoKeys.blank("proof"), "two UK banks"),
    a(stepTwoKeys.topic(1), "Risk-based testing"),
    a(stepTwoKeys.topic(2), "Testing payments"),
    a(stepTwoKeys.topic(3), "AI in QA"),
    a(stepTwoKeys.story, "I started in support, found bugs nobody else did, and now lead QA."),
  ];
}

test("a new playbook starts empty, in cycle 1, with only Step 1 open", async () => {
  const me = await person();
  const loaded = await playbook.loadPlaybook(me);
  assert.deepEqual(loaded.records, []);
  assert.deepEqual(loaded.completed, []);
  assert.equal(loaded.cycle, 1);
  assert.ok(Number.isSafeInteger(loaded.seq));
  assert.equal(isOpen(1, []), true);
  assert.equal(isOpen(2, []), false);
  assert.equal(nextStep([]), 1);
});

test("changes save, load back, and a device can ask for only what changed", async () => {
  const me = await person();
  const first = await playbook.loadPlaybook(me);
  assert.deepEqual(
    await playbook.syncPlaybook(me, [
      rec("answers", keys.name, { value: "Ada" }),
      rec("contacts", "c1", { name: "Grace", group: "champions", last_contact_on: "2026-11-30", next_action: null }),
    ]),
    { ok: true },
  );
  const all = await playbook.loadPlaybook(me);
  assert.equal(all.records.length, 2);
  const contact = all.records.find((r) => r.kind === "contacts")!;
  assert.deepEqual(contact.data, { name: "Grace", group: "champions", last_contact_on: "2026-11-30", next_action: null });
  const changed = await playbook.loadPlaybook(me, first.seq);
  assert.equal(changed.records.length, 2, "both are newer than the first load");
  await playbook.syncPlaybook(me, [rec("answers", keys.role, { value: "QA lead" })]);
  const later = await playbook.loadPlaybook(me, all.seq);
  assert.deepEqual(
    later.records.map((r) => r.id),
    [keys.role],
    "only the new change",
  );
  assert.deepEqual((await playbook.loadPlaybook(me, later.seq)).records, [], "nothing new");
});

test("the latest change wins, even if an older one arrives after it", async () => {
  const me = await person();
  const newer = rec("answers", keys.city, { value: "Leeds" });
  const older = {
    ...rec("answers", keys.city, { value: "York" }),
    updatedAt: new Date(Date.parse(newer.updatedAt) - 60_000).toISOString(),
  };
  await playbook.syncPlaybook(me, [newer]);
  await playbook.syncPlaybook(me, [older]);
  const { records } = await playbook.loadPlaybook(me);
  assert.equal(records.find((r) => r.id === keys.city)?.data.value, "Leeds");
});

test("a deletion blanks the row and reaches other devices", async () => {
  const me = await person();
  await playbook.syncPlaybook(me, [
    rec("ideas", "i1", { text: "Why I stopped chasing coverage", topic: 1, content_type: "point_of_view" }),
  ]);
  const before = await playbook.loadPlaybook(me);
  await playbook.syncPlaybook(me, [rec("ideas", "i1", {}, { deleted: true })]);
  assert.deepEqual((await playbook.loadPlaybook(me)).records, [], "gone from a full load");
  const changes = await playbook.loadPlaybook(me, before.seq);
  assert.equal(changes.records.length, 1);
  assert.equal(changes.records[0].deleted, true);
  assert.equal(changes.records[0].data.text, null, "the words are not kept");
  const [row] = (await db.query<{ text: string | null }>(`SELECT text FROM playbook_ideas WHERE learner_id = $1`, [me]))
    .rows;
  assert.equal(row.text, null);
});

test("nobody sees or changes another person's playbook", async () => {
  const me = await person();
  const other = await person();
  await playbook.syncPlaybook(me, [rec("answers", keys.name, { value: "Mine" })]);
  await playbook.syncPlaybook(other, [rec("answers", keys.name, { value: "Theirs" })]);
  assert.equal((await playbook.loadPlaybook(me)).records[0].data.value, "Mine");
  assert.equal((await playbook.loadPlaybook(other)).records[0].data.value, "Theirs");
});

test("each list has a limit, and a batch over it saves nothing", async () => {
  const me = await person();
  const many = Array.from({ length: 51 }, (_, i) => rec("companies", `co${i}`, { company: `Company ${i}` }));
  assert.deepEqual(await playbook.syncPlaybook(me, [rec("answers", keys.name, { value: "Ada" }), ...many]), {
    error: "tooMany",
    kind: "companies",
  });
  assert.deepEqual((await playbook.loadPlaybook(me)).records, [], "the whole batch was undone");
  await assert.rejects(
    playbook.syncPlaybook(
      me,
      Array.from({ length: 201 }, (_, i) => rec("answers", `x.${i}`, { value: "x" })),
    ),
  );
});

test("steps finish in order, only when their 'Done when' rule is met", async () => {
  const me = await person();
  assert.deepEqual(await playbook.completeStep(me, 2), { error: "locked" });
  const early = await playbook.completeStep(me, 1);
  assert.ok("error" in early && early.error === "notReady");
  assert.deepEqual(early.missing, ["search"]);
  await playbook.syncPlaybook(me, [rec("answers", keys.evidence, { value: "Google still lists my previous role." })]);
  assert.deepEqual(await playbook.completeStep(me, 1), { error: "notReady", missing: ["searchAnswer"] });
  await playbook.syncPlaybook(me, [
    rec("answers", keys.report, { value: ["Old role", "linkedin", "Update headline", "proof", "Publish a case study"] }),
  ]);
  assert.deepEqual(await playbook.completeStep(me, 1), { ok: true, completed: [1] });
  assert.deepEqual(await playbook.completeStep(me, 1), { ok: true, completed: [1] }, "finishing twice is harmless");
  assert.deepEqual((await playbook.loadPlaybook(me)).completed, [1]);
  assert.deepEqual(await playbook.completedSteps(me), [1]);
  assert.deepEqual(await playbook.completeStep(me, 3), { error: "locked" });

  // Step 2 is open now and needs every answer, with at least 3 results.
  assert.deepEqual(await playbook.completeStep(me, 2), {
    error: "notReady",
    missing: ["problem", "evidence", "advantage", "statement", "topics", "story"],
  });
  await playbook.syncPlaybook(
    me,
    stepTwo().filter((r) => r.id !== stepTwoKeys.evidence(4) && r.id !== stepTwoKeys.blank("proof")),
  );
  assert.deepEqual(await playbook.completeStep(me, 2), { error: "notReady", missing: ["evidence", "statement"] });
  await playbook.syncPlaybook(me, stepTwo());
  assert.deepEqual(await playbook.completeStep(me, 2), { ok: true, completed: [1, 2] });
  // Step 3 is open, but can't be finished until it's built.
  assert.deepEqual(await playbook.completeStep(me, 3), { error: "notReady", missing: ["proofItem"] });
});

test("previously saved Day 0 scores are retained for existing learners", async () => {
  const me = await person();
  await playbook.syncPlaybook(me, stepOne());
  const { rows } = await db.query<{ area: string; cycle: number; day: number; score: number }>(
    `SELECT area, cycle, day, score FROM playbook_self_scores WHERE learner_id = $1 ORDER BY area`,
    [me],
  );
  assert.equal(rows.length, 8);
  for (const r of rows) {
    assert.equal(r.cycle, 1);
    assert.equal(r.day, 0);
  }
  assert.equal(rows.find((r) => r.area === "proof")?.score, 2);
});

test("the positioning statement and topics are built from Step 2's answers", () => {
  const state = stateFrom(stepTwo(), [1], 1);
  assert.equal(
    positioningStatement(state),
    "I help fintech teams to release with confidence by risk-based testing. I have done this at two UK banks.",
  );
  assert.deepEqual(coreTopics(state), ["Risk-based testing", "Testing payments", "AI in QA"]);
  assert.equal(positioningStatement(stateFrom(stepTwo().slice(0, 8), [1], 1)), null);
});

test("your priorities are your two lowest scores, once all 8 are scored", () => {
  const records = stepOne().filter((r) => r.kind === "self_scores");
  assert.deepEqual(
    priorities(stateFrom(records, [], 1)),
    ["positioning", "content"],
    "both score 1: ties go to the area listed first",
  );
  assert.equal(priorities(stateFrom(records.slice(1), [], 1)), null);
  assert.equal(nextStep([1]), 2);
  assert.equal(nextStep([1, 2, 3, 4, 5, 6, 7, 8, 9]), null);
});

test("deleting an account deletes the playbook", async () => {
  const me = await person();
  await playbook.syncPlaybook(me, stepOne());
  await playbook.completeStep(me, 1);
  await accounts.deleteLearnerData(me);
  for (const table of [
    "playbook_answers",
    "playbook_self_scores",
    "playbook_ai_checks",
    "playbook_step_progress",
    "playbook_cycles",
  ]) {
    const { rows } = await db.query(`SELECT 1 FROM ${table} WHERE learner_id = $1`, [me]);
    assert.equal(rows.length, 0, table);
  }
});

test("only well-formed changes are accepted", () => {
  const good = { kind: "contacts", id: "c-1", updatedAt: "2026-12-01T10:00:00Z", data: { name: "Grace", group: "peers" } };
  assert.ok(parseRecord(good));
  const bad: unknown[] = [
    null,
    { ...good, kind: "secrets" },
    { ...good, id: "has spaces" },
    { ...good, updatedAt: "yesterday" },
    { ...good, extra: 1 },
    { ...good, data: { name: "Grace", learner_id: "someone-else" } },
    { ...good, data: { group: "friends" } },
    { ...good, data: { name: "x".repeat(201) } },
    { ...good, data: { last_contact_on: "30/11/2026" } },
    { kind: "self_scores", id: "s", updatedAt: good.updatedAt, data: { score: 6 } },
    { kind: "answers", id: "a", updatedAt: good.updatedAt, data: { value: { nested: true } } },
    { kind: "reminder_prefs", id: "posting", updatedAt: good.updatedAt, data: { time: "9am" } },
    { kind: "reminder_prefs", id: "whenever", updatedAt: good.updatedAt, data: { enabled: true } },
  ];
  for (const raw of bad) assert.equal(parseRecord(raw), null, JSON.stringify(raw));
  assert.ok(
    parseRecord({
      kind: "reminder_prefs",
      id: "posting",
      updatedAt: good.updatedAt,
      data: { enabled: true, time: "09:00" },
    }),
  );
});

test("new cycles keep the prior measurements, require completion and reject stale requests", async () => {
  const me = await person();
  await playbook.syncPlaybook(me, [
    rec("scorecard", "metric-1-0-profile_views", { cycle: 1, day: 0, measure: "profile_views", amount: 0 }),
  ]);
  assert.equal(await playbook.nextCycle(me, 1), false);
  await db.query("INSERT INTO playbook_step_progress(learner_id, step) SELECT $1,generate_series(1,9)", [me]);
  assert.equal(await playbook.nextCycle(me, 1), true);
  assert.equal(await playbook.nextCycle(me, 1), false);
  const loaded = await playbook.loadPlaybook(me, 0);
  assert.equal(loaded.cycle, 2);
  assert.equal(loaded.records.find((record) => record.kind === "scorecard")?.data.amount, 0);
  assert.deepEqual(await playbook.completeStep(me, 9), { error: "notReady", missing: ["measure", "review"] });
});
test("exports require permission and exclude private projects, anonymised links and unapproved quotes", async () => {
  const { pagesFor } = await import("../../src/lib/playbook/download");
  const state = stateFrom(
    [
      rec("proof_items", "one", { title: "Secret", public: "no", in_portfolio: true }),
      rec("proof_items", "two", { title: "Story", public: "anonymised", in_portfolio: true, links: ["Private URL"] }),
      rec("proof_items", "three", { title: "Draft", public: "yes", in_portfolio: false }),
      rec("endorsers", "quote", { status: "asked", quote: "Not approved" }),
    ],
    [],
    1,
  );
  const pages = pagesFor(state, false, true);
  assert.deepEqual(pages[1], ["Story"]);
  assert.doesNotMatch(pages.flat().join(" "), /Private|Secret|Draft|Not approved/);
});
test("reminders use the publishing date, a second day and 30 and 90 day checkpoints", async () => {
  const { nextDue } = await import("../../src/lib/playbook/plan");
  assert.equal(nextDue("posting", "2026-12-15", "2026-12-14", "Wednesday"), "2026-12-16");
  assert.equal(nextDue("check_in", "2026-12-14", "2026-12-14", ""), "2027-01-13");
  assert.equal(nextDue("quarterly", "2026-12-14", "2026-12-14", ""), "2027-03-14");
  const { validPushUrl, sendPlaybookReminders } = await import("../../src/server/playbook-reminders");
  assert.equal(validPushUrl("https://fcm.googleapis.com/fcm/send/example"), true);
  assert.equal(validPushUrl("https://fcm.googleapis.com.example.org/"), false);
  const me = await person();
  await playbook.syncPlaybook(me, [
    rec("answers", "start.1", { value: "2026-12-14" }),
    rec("reminder_prefs", "posting", { enabled: true }),
  ]);
  await db.query("INSERT INTO learner_preferences(learner_id,reminder_emails) VALUES ($1,false)", [me]);
  assert.deepEqual(await sendPlaybookReminders("http://localhost", new Date("2026-12-14T09:00:00Z")), { sent: 0 });
});
