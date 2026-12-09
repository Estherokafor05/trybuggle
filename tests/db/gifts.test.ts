// Buying for someone else: gifts for friends and places on a course for an
// organisation's colleagues, against a real in-memory Postgres.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { after, before, describe, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import Stripe from "stripe";

const migrations = new URL("../../migrations/", import.meta.url);
const port = 60000 + Math.floor(Math.random() * 900);
const SECRET = "whsec_test_secret_for_gift_tests";
let db: PGlite;
let server: PGLiteSocketServer;
let gifts: typeof import("../../src/server/gifts");
let payments: typeof import("../../src/server/payments");
let builder: typeof import("../../src/server/builder");
let deep: typeof import("../../src/server/deep-dive");
let orgs: typeof import("../../src/server/organisations");
let insight: typeof import("../../src/server/admin-insight");
let learnerPay: typeof import("../../src/server/learner-payments");

before(async () => {
  db = await PGlite.create();
  for (const file of (await readdir(migrations)).filter((f) => f.endsWith(".sql")).sort())
    await db.exec(await readFile(new URL(file, migrations), "utf8"));
  server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.VERCEL_ENV;
  gifts = await import("../../src/server/gifts");
  payments = await import("../../src/server/payments");
  builder = await import("../../src/server/builder");
  deep = await import("../../src/server/deep-dive");
  orgs = await import("../../src/server/organisations");
  insight = await import("../../src/server/admin-insight");
  learnerPay = await import("../../src/server/learner-payments");
});
after(async () => {
  await server.stop();
  await db.close();
  setImmediate(() => process.exit(process.exitCode ?? 0));
});

const admin = { kind: "admin" as const, email: "admin@example.com" };
const ORIGIN = "https://test.example";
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
  await db.query(`INSERT INTO auth_user(id, name, email, "emailVerified") VALUES($1, $2, $3, true)`, [id, name, `${id}@example.com`]);
  await db.query(`INSERT INTO learners(id) VALUES($1)`, [id]);
  return { id, email: `${id}@example.com` };
}
async function paidCourse(title: string) {
  const { id } = ok(await builder.createCourse(admin, title));
  const outline = (await builder.courseOutlineFor(admin, id))!;
  const ch2 = ok(await builder.addSection(admin, id, "Chapter two"));
  for (const section of [outline.sections[0].id, ch2.id]) {
    const unit = ok(await builder.addItem(admin, section, `A unit ${section.slice(0, 4)}`));
    const block = ok(await builder.addBlock(admin, unit.id, "text"));
    const f = new FormData();
    f.set("body", "Read this.");
    ok(await builder.updateBlock(admin, block.id, f));
  }
  ok(await builder.updateCourseType(admin, id, { kind: "deep_dive", foundation: false, freeChapters: "1", position: "2" }));
  ok(await builder.updateCourse(admin, id, { title, summary: "", status: "published" }));
  return { id, slug: (await builder.courseOutlineFor(admin, id))!.slug };
}
const send = async (event: object) => {
  const payload = JSON.stringify({ id: `evt_${randomUUID()}`, object: "event", ...event });
  return payments.handleWebhook(payload, Stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET }));
};
const codeOf = async (purchaseId: string) => {
  const r = await db.query<{ code: string }>(`SELECT code FROM gifts WHERE purchase_id = $1 ORDER BY created_at, id`, [purchaseId]);
  return r.rows.map((x) => x.code);
};
const lastGift = async (buyer: string) => (await gifts.myGifts(buyer))[0];

describe("gift codes", () => {
  test("are 16 easy-to-read characters, and typed codes are tidied", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const code = gifts.newGiftCode();
      assert.match(code, /^[2-9A-HJKMNP-Z]{16}$/);
      seen.add(code);
    }
    assert.equal(seen.size, 200);
    assert.equal(gifts.showCode("ABCDEFGHJKMNPQRS"), "ABCD-EFGH-JKMN-PQRS");
    assert.equal(gifts.cleanGiftCode(" abcd-efgh jkmn-pqrs "), "ABCDEFGHJKMNPQRS");
    assert.equal(gifts.cleanGiftCode("ABCD-EFGH-JKMN-PQR"), null);
    assert.equal(gifts.cleanGiftCode("ABCD-EFGH-JKMN-PQRO"), null, "no O, which looks like 0");
    assert.equal(gifts.cleanGiftCode("<script>"), null);
  });
});

describe("gifts for friends (test site, no payment)", () => {
  test("a course gift: the buyer sees the code, can't use it, and the friend keeps the course", async () => {
    const course = await paidCourse("AI for Gift Givers");
    const buyer = await person("Buyer One");
    const friend = await person("Friend One");
    const out = ok(await gifts.startGiftCheckout(buyer, { what: "course", course: course.slug, forName: "  Tolu  ", message: "Enjoy!\u0007" }, ORIGIN));
    assert.equal(out.url, `${ORIGIN}/gift?notice=gift-ready#your-gifts`);
    const g = await lastGift(buyer.id);
    assert.equal(g.status, "ready");
    assert.equal(g.title, "AI for Gift Givers");
    assert.equal(g.forName, "Tolu");
    assert.equal(g.message, "Enjoy!");
    assert.match(g.code, /^[2-9A-HJKMNP-Z]{4}(-[2-9A-HJKMNP-Z]{4}){3}$/);
    assert.equal(g.refundable, false, "a test gift has nothing to refund");

    assert.match(failed(await gifts.redeemGift(buyer.id, g.code)), /gift you bought/);
    assert.equal(await deep.entitlement(friend.id, course.id), null);
    const claimed = ok(await gifts.redeemGift(friend.id, g.code.toLowerCase()));
    assert.deepEqual(claimed.course, { slug: course.slug, title: "AI for Gift Givers" });
    assert.equal(claimed.until, null);
    assert.equal(await deep.entitlement(friend.id, course.id), "course");
    const [e] = (await db.query<{ source: string; ends_at: Date | null }>(`SELECT source, ends_at FROM course_entitlements WHERE learner_id = $1`, [friend.id])).rows;
    assert.equal(e.source, "gift");
    assert.equal(e.ends_at, null, "kept for good");

    assert.match(failed(await gifts.redeemGift((await person()).id, g.code)), /already been used/);
    const after = await lastGift(buyer.id);
    assert.equal(after.status, "claimed");
    assert.ok(after.claimedAt);
  });

  test("someone who already has the course for good is told to pass the code on", async () => {
    const course = await paidCourse("AI Already Owned");
    const buyer = await person();
    const friend = await person();
    await db.query(`INSERT INTO course_entitlements(learner_id, course_id, source) VALUES($1, $2, 'admin')`, [friend.id, course.id]);
    ok(await gifts.startGiftCheckout(buyer, { what: "course", course: course.slug }, ORIGIN));
    const g = await lastGift(buyer.id);
    assert.match(failed(await gifts.redeemGift(friend.id, g.code)), /already have this course/);
    assert.equal((await lastGift(buyer.id)).status, "ready", "the code still works for someone else");
  });

  test("all-access gifts last a month or a year, and a second one starts when the first ends", async () => {
    const buyer = await person();
    const friend = await person();
    ok(await gifts.startGiftCheckout(buyer, { what: "all_month" }, ORIGIN));
    const month = await lastGift(buyer.id);
    assert.equal(month.title, "All-access for 1 month");
    const first = ok(await gifts.redeemGift(friend.id, month.code));
    assert.equal(first.course, null);
    const days1 = (new Date(first.until!).getTime() - Date.now()) / 86400_000;
    assert.ok(days1 > 27 && days1 < 32, `about a month, got ${days1}`);
    const course = await paidCourse("AI Everywhere");
    assert.equal(await deep.entitlement(friend.id, course.id), "all");

    ok(await gifts.startGiftCheckout(buyer, { what: "all_year" }, ORIGIN));
    const second = ok(await gifts.redeemGift(friend.id, (await lastGift(buyer.id)).code));
    const days2 = (new Date(second.until!).getTime() - Date.now()) / 86400_000;
    assert.ok(days2 > 27 + 364 && days2 < 32 + 367, `a year after the month, got ${days2}`);
  });

  test("an all-access subscriber is asked to pass an all-access gift on", async () => {
    const buyer = await person();
    const friend = await person();
    await db.query(`INSERT INTO course_entitlements(learner_id, course_id, source, reference, ends_at) VALUES($1, NULL, 'subscription', $2, now() + interval '10 days')`, [
      friend.id,
      `sub_${randomUUID()}`,
    ]);
    ok(await gifts.startGiftCheckout(buyer, { what: "all_year" }, ORIGIN));
    assert.match(failed(await gifts.redeemGift(friend.id, (await lastGift(buyer.id)).code)), /already pay for all-access/);
  });

  test("bad choices and bad codes get plain messages", async () => {
    const buyer = await person();
    assert.match(failed(await gifts.startGiftCheckout(buyer, { what: "everything" }, ORIGIN)), /Choose what to give/);
    assert.match(failed(await gifts.startGiftCheckout(buyer, { what: "course", course: "no-such-course" }, ORIGIN)), /Choose a course/);
    assert.match(failed(await gifts.redeemGift(buyer.id, "nope")), /16 letters and numbers/);
    assert.match(failed(await gifts.redeemGift(buyer.id, "ABCD-EFGH-JKMN-PQRS")), /isn't right/);
    for (const count of [0, -1, 1.5, 501, "ten"])
      assert.match(failed(await gifts.startGiftCheckout(buyer, { what: "all_month", count }, ORIGIN)), /between 1 and 500 gift codes/);
  });

  test("a team or class gets one code each, in one batch the buyer can download", async () => {
    const course = await paidCourse("AI for the Whole Team");
    const buyer = await person("Team Lead");
    const out = ok(await gifts.startGiftCheckout(buyer, { what: "course", course: course.slug, forName: "Sales team", count: "12" }, ORIGIN));
    assert.equal(out.url, `${ORIGIN}/gift?notice=gifts-ready#your-gifts`);
    const mine = await gifts.myGifts(buyer.id);
    assert.equal(mine.length, 12);
    assert.equal(new Set(mine.map((g) => g.code)).size, 12, "every code is different");
    assert.ok(mine.every((g) => g.quantity === 12 && g.purchaseId === mine[0].purchaseId && g.forName === "Sales team"));
    const [{ quantity }] = (await db.query<{ quantity: number }>(`SELECT quantity FROM purchases WHERE id = $1`, [mine[0].purchaseId])).rows;
    assert.equal(quantity, 12);

    // Two colleagues use their codes; each keeps the course.
    const a = await person();
    const b = await person();
    ok(await gifts.redeemGift(a.id, mine[0].code));
    ok(await gifts.redeemGift(b.id, mine[1].code));
    assert.equal(await deep.entitlement(a.id, course.id), "course");
    assert.equal(await deep.entitlement(b.id, course.id), "course");

    const [batch] = gifts.giftBatches(await gifts.myGifts(buyer.id));
    assert.equal(batch.batch, true);
    assert.equal(batch.codes.length, 12);
    assert.equal(batch.used, 2);
    assert.equal(batch.refundable, false);

    const sheet = await gifts.batchCodes(buyer.id, batch.purchaseId!);
    assert.equal(sheet?.length, 12);
    assert.equal(sheet!.filter((c) => c.status === "claimed").length, 2);
    assert.equal(await gifts.batchCodes((await person()).id, batch.purchaseId!), null, "only the buyer can download them");
    assert.equal(await gifts.batchCodes(buyer.id, "not-an-id"), null);

    // A single gift stays its own entry.
    ok(await gifts.startGiftCheckout(buyer, { what: "all_month" }, ORIGIN));
    const batches = gifts.giftBatches(await gifts.myGifts(buyer.id));
    assert.equal(batches.length, 2);
    assert.equal(batches.filter((x) => !x.batch).length, 1);
  });
});

describe("paying for gifts and team places through Stripe", () => {
  test("a paid gift is made once, shows in purchases, and a refund stops the code", async () => {
    const course = await paidCourse("AI Paid Gift");
    const buyer = await person();
    const session = `cs_${randomUUID()}`;
    const intent = `pi_${randomUUID()}`;
    const completed = {
      type: "checkout.session.completed",
      data: {
        object: {
          id: session,
          object: "checkout.session",
          payment_status: "paid",
          amount_total: 1600,
          currency: "usd",
          payment_intent: intent,
          metadata: { kind: "gift", learner_id: buyer.id, what: "course", course_id: course.id, for_name: "Sam", message: "Happy birthday", discount: "launch" },
        },
      },
    };
    assert.equal((await send(completed)).status, 200);
    await send(completed); // Stripe sending it again
    const [p] = (await db.query<{ id: string; kind: string; learner_id: string; quantity: number }>(`SELECT id, kind, learner_id, quantity FROM purchases WHERE stripe_session_id = $1`, [session])).rows;
    assert.equal(p.kind, "gift");
    assert.equal(p.learner_id, buyer.id);
    assert.equal((await codeOf(p.id)).length, 1, "made once");
    const g = await lastGift(buyer.id);
    assert.equal(g.forName, "Sam");
    assert.equal(g.refundable, true);
    const mine = await learnerPay.myPurchases(buyer.id);
    assert.equal(mine[0].title, "Gift: AI Paid Gift");

    await send({ type: "charge.refunded", data: { object: { id: `ch_${randomUUID()}`, object: "charge", payment_intent: intent } } });
    assert.equal((await lastGift(buyer.id)).status, "refunded");
    assert.match(failed(await gifts.redeemGift((await person()).id, g.code)), /no longer works/);
  });

  test("a paid batch of codes makes one code per person, once, and a refund stops them all", async () => {
    const course = await paidCourse("AI Paid Batch");
    const buyer = await person();
    const session = `cs_${randomUUID()}`;
    const intent = `pi_${randomUUID()}`;
    const metadata = { kind: "gift", learner_id: buyer.id, what: "course", course_id: course.id, for_name: "Year 10", message: "", count: "25", discount: "" };
    const completed = {
      type: "checkout.session.completed",
      data: { object: { id: session, object: "checkout.session", payment_status: "paid", amount_total: 1600 * 25, currency: "usd", payment_intent: intent, metadata } },
    };
    assert.equal((await send(completed)).status, 200);
    await send(completed); // Stripe sending it again
    const [p] = (await db.query<{ id: string; quantity: number }>(`SELECT id, quantity FROM purchases WHERE stripe_session_id = $1`, [session])).rows;
    assert.equal(p.quantity, 25);
    assert.equal((await codeOf(p.id)).length, 25, "made once");
    const [batch] = gifts.giftBatches(await gifts.myGifts(buyer.id));
    assert.equal(batch.refundable, true, "nothing used yet, so all 25 can be refunded");

    // A number Stripe should never send is kept within limits.
    const huge = `cs_${randomUUID()}`;
    await send({ ...completed, data: { object: { ...completed.data.object, id: huge, payment_intent: `pi_${randomUUID()}`, metadata: { ...metadata, count: "100000" } } } });
    const [big] = (await db.query<{ quantity: number }>(`SELECT quantity FROM purchases WHERE stripe_session_id = $1`, [huge])).rows;
    assert.equal(big.quantity, 500);

    await send({ type: "charge.refunded", data: { object: { id: `ch_${randomUUID()}`, object: "charge", payment_intent: intent } } });
    const refunded = await db.query<{ status: string }>(`SELECT status FROM gifts WHERE purchase_id = $1`, [p.id]);
    assert.ok(refunded.rows.every((r) => r.status === "refunded"), "a refund stops every code in the batch");
  });

  test("an organisation buys places, gives one to a member, and sends a code to someone else", async () => {
    const course = await paidCourse("AI for Teams");
    const owner = await person("Owner Person");
    const member = await person("Member Person");
    const outsider = await person("Outside Person");
    const { slug } = ok(await orgs.createOrganisation(owner.id, "Gift Team Ltd"));
    const org = (await orgs.orgForMember(slug, owner.id))!.org;
    await db.query(`INSERT INTO organisation_members(org_id, user_id, role) VALUES($1, $2, 'member')`, [org.id, member.id]);

    const session = `cs_${randomUUID()}`;
    const intent = `pi_${randomUUID()}`;
    await send({
      type: "checkout.session.completed",
      data: {
        object: {
          id: session,
          object: "checkout.session",
          payment_status: "paid",
          amount_total: 4500,
          currency: "usd",
          payment_intent: intent,
          metadata: { kind: "team_courses", org_id: org.id, learner_id: owner.id, course_id: course.id, places: "3", discount: "" },
        },
      },
    });
    const [p] = (await db.query<{ id: string; learner_id: string | null; org_id: string; quantity: number }>(`SELECT id, learner_id, org_id, quantity FROM purchases WHERE stripe_session_id = $1`, [session])).rows;
    assert.equal(p.learner_id, null, "not the owner's own purchase");
    assert.equal(p.org_id, org.id);
    assert.equal(p.quantity, 3);
    const codes = await codeOf(p.id);
    assert.equal(codes.length, 3);
    assert.equal((await gifts.myGifts(owner.id)).length, 0, "team places aren't the owner's own gifts");

    let [pack] = await gifts.teamCourses(org.id);
    assert.equal(pack.places, 3);
    assert.equal(pack.ready.length, 3);
    assert.equal(pack.refundable, true);
    assert.equal(insight.paymentLabel({ kind: "team_courses", course_title: "AI for Teams", quantity: 3 }), "3 places on AI for Teams");

    assert.match(failed(await gifts.giveNextPlace(org.id, p.id, outsider.id)), /in your organisation/);
    ok(await gifts.giveNextPlace(org.id, p.id, member.id));
    assert.equal(await deep.entitlement(member.id, course.id), "course");
    assert.match(failed(await gifts.giveNextPlace(org.id, p.id, member.id)), /already have this course/);

    // The organisation buyer can use a place for themselves, and an outsider can use a code.
    [pack] = await gifts.teamCourses(org.id);
    assert.deepEqual(pack.haveIt, [member.id], "a member who has it isn't offered another place");
    ok(await gifts.redeemGift(outsider.id, pack.ready[0].code));
    ok(await gifts.redeemGift(owner.id, pack.ready[1].code));
    [pack] = await gifts.teamCourses(org.id);
    assert.equal(pack.ready.length, 0);
    assert.deepEqual(pack.given.map((g) => g.to).sort(), ["Member Person", "Owner Person", "Someone with the code"]);
    assert.equal(pack.refundable, false);
    assert.match(failed(await gifts.giveNextPlace(org.id, p.id, member.id)), /Every place/);
    assert.match(failed(await gifts.refundGifts({ org: org.id }, p.id)), /has been used/);

    // A refund made in Stripe afterwards ends the places that were used.
    await send({ type: "charge.refunded", data: { object: { id: `ch_${randomUUID()}`, object: "charge", payment_intent: intent } } });
    assert.equal(await deep.entitlement(member.id, course.id), null);

    const look = (await gifts.lookUpGift(codes[0]))!;
    assert.equal(look.org?.name, "Gift Team Ltd");
    assert.equal(look.status, "refunded");
    assert.equal(await gifts.lookUpGift("ABCD-EFGH-JKMN-PQRS"), null);
  });

  test("on a test site an organisation can make places without paying, with or without a plan", async () => {
    const course = await paidCourse("AI Test Places");
    const owner = await person();
    const { slug } = ok(await orgs.createOrganisation(owner.id, "No Plan Org"));
    const org = (await orgs.orgForMember(slug, owner.id))!.org;
    assert.equal(org.plan, null);
    assert.match(failed(await gifts.startTeamCheckout(org, owner, { course: course.slug, places: 0 }, ORIGIN)), /between 1 and 500/);
    const out = ok(await gifts.startTeamCheckout(org, owner, { course: course.slug, places: 2 }, ORIGIN));
    assert.equal(out.url, `${ORIGIN}/org/${slug}/billing?notice=places-ready&part=places#team-courses`);
    const [pack] = await gifts.teamCourses(org.id);
    assert.equal(pack.test, true);
    assert.equal(pack.ready.length, 2);
  });
});
