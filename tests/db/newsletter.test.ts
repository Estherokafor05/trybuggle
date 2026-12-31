// The newsletter: consent is recorded before anyone is added, visitors confirm
// by email first, unsubscribes flow both ways, and Resend webhooks must be signed.
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, afterEach, before, describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import type * as Newsletter from "../../src/server/newsletter";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 58000 + Math.floor(Math.random() * 1000);
let db: PGlite;
let server: PGLiteSocketServer;
let nl: typeof Newsletter;

// Calls to Resend, recorded instead of sent.
type Call = { method: string; url: string; body: unknown };
let calls: Call[] = [];
const realFetch = globalThis.fetch;
function fakeResend() {
  process.env.RESEND_API_KEY = "re_test";
  process.env.RESEND_NEWSLETTER_SEGMENT_ID = "seg_news";
  calls = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push({ method: init?.method ?? "GET", url, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    return new Response("{}", { status: 200 });
  }) as typeof fetch;
}
function noResend() {
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_NEWSLETTER_SEGMENT_ID;
  globalThis.fetch = realFetch;
}

// Confirmation emails without RESEND_API_KEY are logged; read the link from there.
const sent: string[] = [];
const realWarn = console.warn;

before(async () => {
  db = await PGlite.create();
  const files = (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  console.warn = (...args: unknown[]) => {
    const text = args.map(String).join(" ");
    const link = text.match(/https?:\/\/\S+/)?.[0];
    if (link) sent.push(link);
  };
  nl = await import("../../src/server/newsletter");
});

after(async () => {
  console.warn = realWarn;
  globalThis.fetch = realFetch;
  await server.stop();
  await db.close();
});

afterEach(() => noResend());

async function learner(verified = true) {
  const id = randomUUID();
  const email = `Learner-${id}@Example.com`;
  await db.query(`INSERT INTO auth_user (id, name, email, "emailVerified") VALUES ($1, 'Ada Lovelace', $2, $3)`, [id, email, verified]);
  return { id, email: email.toLowerCase() };
}
const row = async (email: string) =>
  (await db.query<{ status: string; source: string; consented_at: string | null; learner_id: string | null }>(
    "SELECT status, source, consented_at, learner_id FROM newsletter_subscribers WHERE email = $1",
    [email],
  )).rows[0];

describe("signed-in learners", () => {
  test("subscribing records consent and adds a confirmed email to the Resend segment", async () => {
    fakeResend();
    const me = await learner(true);
    assert.equal(await nl.newsletterStatus(me.id), null, "never asked yet");
    await nl.subscribeLearner(me.id, "footer");
    const r = await row(me.email);
    assert.equal(r.status, "subscribed");
    assert.equal(r.source, "footer");
    assert.ok(r.consented_at, "when they said yes is kept");
    assert.equal(await nl.newsletterStatus(me.id), "subscribed");
    const create = calls.find((c) => c.method === "POST" && c.url.endsWith("/contacts"));
    assert.ok(create, "added to Resend");
    assert.deepEqual((create!.body as { segments: unknown }).segments, [{ id: "seg_news" }]);
    assert.equal((create!.body as { first_name: string }).first_name, "Ada");
  });

  test("an unconfirmed email is recorded but only added to Resend once confirmed", async () => {
    fakeResend();
    const me = await learner(false);
    await nl.subscribeLearner(me.id, "signup");
    assert.equal((await row(me.email)).status, "subscribed");
    assert.equal(calls.length, 0, "nothing sent to Resend yet");
    await db.query(`UPDATE auth_user SET "emailVerified" = true WHERE id = $1`, [me.id]);
    await nl.onEmailVerified(me.id);
    assert.ok(calls.some((c) => c.method === "POST" && c.url.endsWith("/contacts")), "added after confirming");
  });

  test("confirming an email without ticking the box adds nothing", async () => {
    fakeResend();
    const me = await learner(true);
    await nl.onEmailVerified(me.id);
    assert.equal(calls.length, 0);
    assert.equal(await row(me.email), undefined);
  });

  test("turning it off is recorded here and in Resend", async () => {
    const me = await learner(true);
    await nl.subscribeLearner(me.id, "account");
    fakeResend();
    await nl.unsubscribeLearner(me.id);
    assert.equal((await row(me.email)).status, "unsubscribed");
    const patch = calls.find((c) => c.method === "PATCH");
    assert.ok(patch?.url.includes(encodeURIComponent(me.email)));
    assert.deepEqual(patch?.body, { unsubscribed: true });
  });

  test("deleting the account removes the subscriber here and at Resend", async () => {
    const me = await learner(true);
    await nl.subscribeLearner(me.id, "footer");
    fakeResend();
    await nl.forgetSubscriber(me.id, me.email);
    assert.equal(await row(me.email), undefined);
    assert.ok(calls.some((c) => c.method === "DELETE" && c.url.includes(encodeURIComponent(me.email))));
  });
});

describe("visitors", () => {
  test("are pending until they confirm from the email, and the link works once", async () => {
    const email = `visitor-${randomUUID()}@example.com`;
    sent.length = 0;
    assert.deepEqual(await nl.subscribeVisitor(email, "https://www.bugglelearn.com", "203.0.113.1"), { ok: true });
    assert.equal((await row(email)).status, "pending");
    assert.equal((await row(email)).consented_at, null, "no consent until they confirm");
    const link = sent.find((l) => l.includes("/newsletter/confirm?t="));
    assert.ok(link, "a confirmation email went out");
    const token = decodeURIComponent(new URL(link!).searchParams.get("t")!);
    assert.equal(await nl.confirmVisitor(token), "subscribed");
    const r = await row(email);
    assert.equal(r.status, "subscribed");
    assert.ok(r.consented_at);
    assert.equal(await nl.confirmVisitor(token), "invalid", "a used link can't be used again");
  });

  test("an old confirmation link has expired", async () => {
    const email = `late-${randomUUID()}@example.com`;
    sent.length = 0;
    await nl.subscribeVisitor(email, "https://www.bugglelearn.com", "203.0.113.2");
    const token = decodeURIComponent(new URL(sent.at(-1)!).searchParams.get("t")!);
    await db.query(`UPDATE newsletter_subscribers SET confirm_sent_at = now() - interval '8 days' WHERE email = $1`, [email]);
    assert.equal(await nl.confirmVisitor(token), "expired");
    assert.equal((await row(email)).status, "pending");
  });

  test("an address that's already subscribed answers the same and gets no new email", async () => {
    const me = await learner(true);
    await nl.subscribeLearner(me.id, "footer");
    sent.length = 0;
    assert.deepEqual(await nl.subscribeVisitor(me.email.toUpperCase(), "https://www.bugglelearn.com", "203.0.113.3"), { ok: true });
    assert.equal(sent.length, 0);
    assert.equal((await row(me.email)).status, "subscribed");
  });

  test("asking twice in a few minutes sends one email", async () => {
    const email = `twice-${randomUUID()}@example.com`;
    sent.length = 0;
    await nl.subscribeVisitor(email, "https://www.bugglelearn.com", "203.0.113.4");
    await nl.subscribeVisitor(email, "https://www.bugglelearn.com", "203.0.113.4");
    assert.equal(sent.filter((l) => l.includes("/newsletter/confirm")).length, 1);
  });

  test("bad addresses are refused, and one network address can't flood the box", async () => {
    assert.deepEqual(await nl.subscribeVisitor("not-an-email", "https://x", "203.0.113.5"), { ok: false, reason: "INVALID_EMAIL" });
    const ip = `198.51.100.${Math.floor(Math.random() * 200)}`;
    for (let i = 0; i < 10; i++) assert.equal((await nl.subscribeVisitor(`flood${i}-${randomUUID()}@example.com`, "https://x", ip)).ok, true);
    assert.deepEqual(await nl.subscribeVisitor(`flood-last@example.com`, "https://x", ip), { ok: false, reason: "TOO_MANY_REQUESTS" });
  });
});

describe("Resend webhook", () => {
  const secretBytes = Buffer.from("a-test-webhook-secret-of-some-length");
  const secret = `whsec_${secretBytes.toString("base64")}`;
  const sign = (id: string, ts: string, body: string) => `v1,${createHmac("sha256", secretBytes).update(`${id}.${ts}.${body}`).digest("base64")}`;

  test("only correctly signed, recent events are accepted", () => {
    const body = JSON.stringify({ type: "contact.updated", data: { email: "a@b.co", unsubscribed: true } });
    const ts = String(Math.floor(Date.now() / 1000));
    const good = { id: "msg_1", timestamp: ts, signature: sign("msg_1", ts, body) };
    assert.equal(nl.verifyWebhook(secret, good, body), true);
    assert.equal(nl.verifyWebhook(secret, { ...good, signature: `v1,other v1,${good.signature.slice(3)}` }, body), true, "any one signature may match");
    assert.equal(nl.verifyWebhook(secret, good, body.replace("true", "false")), false, "a changed body fails");
    assert.equal(nl.verifyWebhook("whsec_" + Buffer.from("wrong").toString("base64"), good, body), false, "the wrong secret fails");
    const old = String(Math.floor(Date.now() / 1000) - 600);
    assert.equal(nl.verifyWebhook(secret, { id: "msg_1", timestamp: old, signature: sign("msg_1", old, body) }, body), false, "too old");
    assert.equal(nl.verifyWebhook(secret, { id: null, timestamp: ts, signature: good.signature }, body), false);
  });

  test("an unsubscribe in Resend turns the newsletter off here", async () => {
    const me = await learner(true);
    await nl.subscribeLearner(me.id, "footer");
    assert.equal(await nl.applyWebhookEvent({ type: "contact.updated", data: { email: me.email.toUpperCase(), unsubscribed: false } }), "ignored");
    assert.equal((await row(me.email)).status, "subscribed");
    assert.equal(await nl.applyWebhookEvent({ type: "contact.updated", data: { email: me.email, unsubscribed: true } }), "unsubscribed");
    assert.equal(await nl.newsletterStatus(me.id), "unsubscribed");
  });
});
