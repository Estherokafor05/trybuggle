// Customer support: requests, replies, internal notes, the team's inbox,
// limits and emails, against a real in-memory Postgres.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, beforeEach, describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 60000 + Math.floor(Math.random() * 900);
const ORIGIN = "https://test.example";
let db: PGlite;
let server: PGLiteSocketServer;
let support: typeof import("../../src/server/support");
let accounts: typeof import("../../src/server/accounts");
let orgs: typeof import("../../src/server/organisations");

// Emails are captured instead of sent.
type Sent = { to: string[]; subject: string; text: string; reply_to?: string };
let sent: Sent[] = [];
const realFetch = globalThis.fetch;

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  process.env.RESEND_API_KEY = "re_test_key";
  process.env.SUPPORT_INBOX = "support@example.org, not-an-email";
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    if (String(url).startsWith("https://api.resend.com/")) {
      sent.push(JSON.parse(String(init?.body)));
      return new Response("{}", { status: 200 });
    }
    return realFetch(url, init);
  }) as typeof fetch;
  support = await import("../../src/server/support");
  accounts = await import("../../src/server/accounts");
  orgs = await import("../../src/server/organisations");
});
after(async () => {
  globalThis.fetch = realFetch;
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});
beforeEach(() => {
  sent = [];
});

function ok<T extends object>(value: T | { error: string }): T {
  if ("error" in value && value.error) throw new Error(value.error);
  return value as T;
}
function failed(value: object): string {
  assert.ok("error" in value, `expected an error, got ${JSON.stringify(value)}`);
  return (value as { error: string }).error;
}
async function person(name = "Ada Obi") {
  const id = randomUUID();
  const email = `${id}@example.com`;
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified") VALUES($1, $2, $3, true)`, [id, name, email]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return { id, email, name };
}
async function teamMember(name = "Esther Okafor") {
  const id = randomUUID();
  await db.query(`INSERT INTO "admin_user"("id", "name", "email", "emailVerified") VALUES($1, $2, $3, true)`, [id, name, `${id}@team.example`]);
  return { id, name };
}
const ask = (learner: Awaited<ReturnType<typeof person>> | null, extra: Record<string, unknown> = {}) =>
  support.createTicket({ learner, category: "payments", subject: "Chapter 2 won't open", body: "I bought the course but Chapter 2 is still locked.", ...extra }, ORIGIN);

describe("sending a request", () => {
  test("a learner's request gets a number, a copy by email, and a notice to the support inbox", async () => {
    const ada = await person("Ada Obi");
    const { number } = ok(await ask(ada));
    assert.ok(number >= 1001);
    assert.deepEqual(support.supportInbox(), ["support@example.org"]);
    assert.equal(sent.length, 2);
    const [copy, notice] = sent;
    assert.deepEqual(copy.to, [ada.email]);
    assert.match(copy.subject, new RegExp(`#${number}`));
    assert.match(copy.text, /Thanks, Ada/);
    assert.match(copy.text, /> I bought the course/);
    assert.match(copy.text, new RegExp(`${ORIGIN}/support/requests/${number}`));
    assert.equal(copy.reply_to, "support@example.org");
    assert.deepEqual(notice.to, ["support@example.org"]);
    assert.equal(notice.reply_to, ada.email);
    assert.match(notice.text, /has an account/);
    assert.match(notice.text, new RegExp(`/admin/support/${number}`));

    const mine = await support.myTickets(ada.id);
    assert.equal(mine.length, 1);
    assert.equal(mine[0].status, "open");
    const t = (await support.myTicket(ada.id, `#${number}`))!;
    assert.equal(t.messages.length, 1);
    assert.equal(t.messages[0].who, "You");
    assert.equal(await support.myTicket((await person()).id, number), null, "nobody else can see it");
  });

  test("checks what's needed and gives plain messages", async () => {
    const ada = await person();
    assert.match(failed(await ask(ada, { category: "weather" })), /Choose what/);
    assert.match(failed(await ask(ada, { subject: "  " })), /subject/);
    assert.match(failed(await ask(ada, { body: "help" })), /a little more/);
    assert.match(failed(await ask(ada, { body: "x".repeat(5001) })), /5,000/);
    assert.match(failed(await ask(null, { email: "not an email" })), /email address/);
    assert.match(failed(await ask(null, { email: "bot@example.com", trap: "https://spam.example" })), /couldn't be sent/);
    assert.equal(sent.length, 0);
  });

  test("someone who isn't logged in can send a request, with a limit per network address", async () => {
    const sender = support.senderHash("203.0.113.9");
    assert.equal(sender, support.senderHash("203.0.113.9"));
    assert.notEqual(sender, support.senderHash("203.0.113.10"));
    for (let i = 0; i < support.DAILY_GUEST_REQUESTS; i++) ok(await ask(null, { email: `guest${i}@example.com`, name: " Bola  Ade ", sender }));
    assert.match(failed(await ask(null, { email: "guest9@example.com", sender })), /Too many requests from here/);
    const [t] = (await db.query<{ name: string; learner_id: string | null }>(`SELECT name, learner_id FROM support_tickets WHERE email = 'guest0@example.com'`)).rows;
    assert.equal(t.name, "Bola Ade");
    assert.equal(t.learner_id, null);
  });

  test("a learner can send up to five requests a day", async () => {
    const ada = await person();
    for (let i = 0; i < support.DAILY_REQUESTS; i++) ok(await ask(ada));
    assert.match(failed(await ask(ada)), /a lot of requests today/);
  });

  test("a request is linked to an organisation only if the learner is in it", async () => {
    const owner = await person();
    const stranger = await person();
    const { slug } = ok(await orgs.createOrganisation(owner.id, "Support Org"));
    const org = (await orgs.orgForMember(slug, owner.id))!.org;
    const mine = ok(await ask(owner, { org: org.id, category: "organisations" }));
    const theirs = ok(await ask(stranger, { org: org.id, category: "organisations" }));
    assert.equal((await support.ticketForTeam(mine.number))!.org?.name, "Support Org");
    assert.equal((await support.ticketForTeam(theirs.number))!.org, null);
  });
});

describe("replies and the team's inbox", () => {
  test("a team reply is emailed and shown; an internal note is neither", async () => {
    const ada = await person();
    const esther = await teamMember("Esther Okafor");
    const { number } = ok(await ask(ada));
    sent = [];

    ok(await support.teamReply(esther, number, { body: "Checking the payment now.", internal: true }, ORIGIN));
    assert.equal(sent.length, 0);
    assert.equal((await support.myTicket(ada.id, number))!.messages.length, 1, "the learner doesn't see notes");
    assert.equal((await support.ticketForTeam(number))!.status, "open", "a note doesn't change the status");

    const reply = ok(await support.teamReply(esther, number, { body: "Fixed: Chapter 2 is open now.\nSorry about that!" }, ORIGIN));
    assert.equal(reply.emailed, true);
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0].to, [ada.email]);
    assert.match(sent[0].subject, new RegExp(`\\[#${number}\\]`));
    assert.match(sent[0].text, /Esther from Buggle Learn replied/);
    assert.match(sent[0].text, /> Fixed: Chapter 2 is open now.\n> Sorry about that!/);
    assert.equal(sent[0].reply_to, "support@example.org");

    const team = (await support.ticketForTeam(number))!;
    assert.equal(team.status, "waiting");
    assert.equal(team.assignedTo, esther.id, "whoever replies first looks after it");
    assert.equal(team.messages.length, 3);
    assert.ok(team.messages[1].internal);
    const learnerView = (await support.myTicket(ada.id, number))!;
    assert.equal(learnerView.messages[1].who, "Esther, Buggle Learn", "only a first name");
  });

  test("a guest's reply email explains how to answer", async () => {
    const esther = await teamMember();
    const { number } = ok(await ask(null, { email: "guest-reply@example.com" }));
    sent = [];
    ok(await support.teamReply(esther, number, { body: "Here's how to reset it." }, ORIGIN));
    assert.match(sent[0].text, /just reply to this email/);
    assert.doesNotMatch(sent[0].text, /support\/requests/);
  });

  test("the learner can mark it solved, and replying reopens it", async () => {
    const ada = await person();
    const esther = await teamMember();
    const { number } = ok(await ask(ada));
    ok(await support.teamReply(esther, number, { body: "Done!", close: true }, ORIGIN));
    assert.equal((await support.ticketForTeam(number))!.status, "closed");
    assert.match(sent.at(-1)!.text, /marked it as solved/);
    sent = [];
    ok(await support.learnerReply(ada, number, "Actually Chapter 3 is locked too.", ORIGIN));
    assert.equal((await support.ticketForTeam(number))!.status, "open");
    assert.match(sent[0].text, /reopens a solved request/);
    assert.equal(await support.learnerClose(ada.id, number), true);
    assert.equal((await support.myTicket(ada.id, number))!.status, "closed");
    assert.match(failed(await support.learnerReply(ada, number, "   ", ORIGIN)), /Write your reply/);
    assert.match(failed(await support.learnerReply(await person(), number, "Not mine", ORIGIN)), /wasn't found/);
  });

  test("views, search, assigning and priority", async () => {
    const ada = await person("Searchable Person");
    const esther = await teamMember();
    const other = await teamMember("Second Admin");
    const a = ok(await ask(ada, { subject: "Gift code trouble zebra" }));
    const b = ok(await ask(ada, { subject: "Certificate name" }));
    ok(await support.teamReply(esther, b.number, { body: "Updated." }, ORIGIN));

    assert.ok((await support.inbox("open", esther.id)).some((t) => t.number === a.number));
    assert.ok(!(await support.inbox("open", esther.id)).some((t) => t.number === b.number));
    assert.ok((await support.inbox("waiting", esther.id)).some((t) => t.number === b.number));
    assert.ok((await support.inbox("mine", esther.id)).some((t) => t.number === b.number));
    assert.deepEqual((await support.inbox("all", esther.id, `#${a.number}`)).map((t) => t.number), [a.number]);
    assert.deepEqual((await support.inbox("all", esther.id, "ZEBRA")).map((t) => t.number), [a.number]);
    assert.equal((await support.inbox("all", esther.id, ada.email)).length, 2);

    assert.match(failed(await support.setTicket(a.number, { status: "lost" })), /Choose a status/);
    assert.match(failed(await support.setTicket(a.number, { assignTo: "nobody" })), /someone on the team/);
    ok(await support.setTicket(a.number, { assignTo: other.id, priority: "high" }));
    const [top] = await support.inbox("open", esther.id);
    assert.equal(top.number, a.number, "urgent requests come first");
    assert.equal(top.assignee, "Second Admin");
    const counts = await support.supportCounts(other.id);
    assert.ok(counts.urgent >= 1);
    assert.equal(counts.mine, 1);
    ok(await support.setTicket(a.number, { status: "closed", assignTo: "" }));
    assert.equal((await support.ticketForTeam(a.number))!.assignedTo, null);
    assert.ok((await support.ticketForTeam(a.number))!.closedAt);
    assert.deepEqual((await support.ticketForTeam(b.number))!.others.map((o) => o.number), [a.number]);
  });

  test("deleting an account keeps the requests sent while logged in, unlinked, so the team can still answer", async () => {
    const ada = await person();
    const { number } = ok(await ask(ada));
    await accounts.deleteLearnerData(ada.id);
    const t = (await support.ticketForTeam(number))!;
    assert.ok(t, "the request is still there");
    assert.equal(t.learnerId, null);
    assert.equal(t.accountDeleted, true);
    assert.equal(t.email, ada.email);
    assert.ok(t.messages.length >= 1, "the message is still there");
    const row = (await support.inbox("all", "nobody")).find((r) => r.number === number)!;
    assert.equal(row.accountDeleted, true);
    assert.equal(row.guest, false);
    // The team can still reply by email.
    ok(await support.teamReply(await teamMember(), number, { body: "Here's your answer." }, ORIGIN));
  });

  test("without an email key, requests still go through", async () => {
    delete process.env.RESEND_API_KEY;
    try {
      const esther = await teamMember();
      const { number } = ok(await ask(await person()));
      const reply = ok(await support.teamReply(esther, number, { body: "Hello" }, ORIGIN));
      assert.equal(reply.emailed, false);
      assert.equal(sent.length, 0);
    } finally {
      process.env.RESEND_API_KEY = "re_test_key";
    }
  });
});
