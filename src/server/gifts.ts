// Buying for someone else.
//
// - A learner buys a course (kept for good) or a month or a year of all-access
//   as a gift. They get a gift code to send to their friend. They can buy up
//   to 500 codes in one payment, one for each person in a team or class.
// - An organisation buys places on a course for colleagues, with or without a
//   plan. Each place is a gift code: give it straight to a member, or send the
//   code to a colleague.
//
// The person who gets it logs in and types the code on the gift page. Codes
// never go in web addresses. A gift can be refunded while it hasn't been used.
import { randomInt } from "node:crypto";
import type { TransactionSql } from "postgres";
import type Stripe from "stripe";
import { db } from "./database";
import { canTestPurchase } from "./deep-dive";
import { couponFor, deepDiveCourse } from "./learner-payments";
import type { Organisation } from "./organisations";
import { stripe } from "./payments";
import { countCodeUse, learnerPrices, quote, type Price, type Quote } from "./pricing";

export type GiftWhat = "course" | "all_month" | "all_year";
type Fail = { error: string };
type Tx = TransactionSql;

export const MAX_TEAM_PLACES = 500;
/** The most gift codes one payment can buy. */
export const MAX_GIFT_CODES = 500;
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export const GIFT_NAMES: Record<GiftWhat, string> = {
  course: "One course, to keep for good",
  all_month: "All-access for 1 month",
  all_year: "All-access for 1 year",
};

/** A new gift code: 16 letters and numbers, with no 0/O or 1/I/L to mix up. */
export function newGiftCode() {
  let code = "";
  for (let i = 0; i < 16; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

/** "ABCD-EFGH-JKMN-PQRS", for showing a code. */
export const showCode = (code: string) => code.match(/.{1,4}/g)!.join("-");

/** A typed code, tidied: spaces and dashes removed, in capitals. Null if it can't be a gift code. */
export function cleanGiftCode(raw: unknown) {
  const code = String(raw ?? "")
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[\s-]+/g, "");
  return /^[2-9A-HJKMNP-Z]{16}$/.test(code) ? code : null;
}

const tidy = (raw: unknown, max: number) => {
  const text = String(raw ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim();
  return text ? text.slice(0, max) : null;
};

const discountNote = (q: Quote) => (q.reason === "code" ? q.code : q.reason);
const priceFor = (prices: Record<string, Price>, what: GiftWhat) => (what === "course" ? prices.course : what === "all_month" ? prices.all_month : prices.all_year);
const parseWhat = (raw: unknown): GiftWhat | null => (raw === "course" || raw === "all_month" || raw === "all_year" ? raw : null);

async function makeGifts(
  tx: Tx,
  input: { purchaseId: string; boughtBy: string | null; orgId: string | null; what: GiftWhat; course: { id: string; title: string } | null; forName: string | null; message: string | null; count: number },
) {
  for (let i = 0; i < input.count; i++) {
    // A clash is astronomically unlikely; try again if one happens.
    for (let attempt = 0; ; attempt++) {
      const [row] = await tx`INSERT INTO gifts(code, purchase_id, bought_by, org_id, what, course_id, course_title, for_name, message)
        VALUES(${newGiftCode()}, ${input.purchaseId}, ${input.boughtBy}, ${input.orgId}, ${input.what}, ${input.course?.id ?? null},
          ${input.course?.title ?? null}, ${input.forName}, ${input.message})
        ON CONFLICT (code) DO NOTHING RETURNING id`;
      if (row || attempt > 5) break;
    }
  }
}

/** Records a payment with no Stripe step (a free code, or a test site) and makes its gifts. */
async function giftsWithoutStripe(input: {
  kind: "gift" | "team_courses";
  learner: string;
  orgId: string | null;
  what: GiftWhat;
  course: { id: string; title: string } | null;
  forName: string | null;
  message: string | null;
  count: number;
  discount: string | null;
  currency: string;
}) {
  await db().begin(async (tx) => {
    const [p] = await tx`INSERT INTO purchases(learner_id, org_id, kind, course_id, course_title, interval, amount_paid, currency, discount, quantity)
      VALUES(${input.orgId ? null : input.learner}, ${input.orgId}, ${input.kind}, ${input.course?.id ?? null}, ${input.course?.title ?? null},
        ${input.what === "all_month" ? "month" : input.what === "all_year" ? "year" : null}, 0, ${input.currency}, ${input.discount}, ${input.count})
      RETURNING id`;
    await makeGifts(tx, { purchaseId: p.id as string, boughtBy: input.learner, orgId: input.orgId, what: input.what, course: input.course, forName: input.forName, message: input.message, count: input.count });
  });
}

// ---------------------------------------------------------------------------
// Buying

/** A learner buys a gift for a friend. On a test site, the gift is made without paying. */
export async function startGiftCheckout(
  buyer: { id: string; email: string },
  input: { what: unknown; course?: unknown; forName?: unknown; message?: unknown; code?: unknown; count?: unknown },
  origin: string,
): Promise<Fail | { url: string }> {
  const what = parseWhat(input.what);
  if (!what) return { error: "Choose what to give." };
  const count = input.count === undefined || input.count === null || input.count === "" ? 1 : Number(input.count);
  if (!Number.isInteger(count) || count < 1 || count > MAX_GIFT_CODES) return { error: `Choose between 1 and ${MAX_GIFT_CODES} gift codes.` };
  const course = what === "course" ? await deepDiveCourse(String(input.course ?? "")) : null;
  if (what === "course" && !course) return { error: "Choose a course to give." };
  const forName = tidy(input.forName, 60);
  const message = tidy(input.message, 300);
  const testing = canTestPurchase();
  const price = priceFor(await learnerPrices(), what);
  if (!price.active && !testing) return { error: "Gifts open when buying opens." };
  await db()`INSERT INTO learners(id) VALUES(${buyer.id}) ON CONFLICT DO NOTHING`;
  const done = `${origin}/gift?notice=${count > 1 ? "gifts-ready" : "gift-ready"}#your-gifts`;
  if (testing) {
    await giftsWithoutStripe({ kind: "gift", learner: buyer.id, orgId: null, what, course, forName, message, count, discount: "test", currency: price.currency });
    return { url: done };
  }
  const q = await quote(price, what === "course" ? "course" : "all_access", { learner: buyer.id }, input.code);
  if ("error" in q) return q;
  if (q.total === 0) {
    // A code that makes a gift free gives one gift, not hundreds.
    if (count > 1) return { error: "That code makes a gift free, so it works for one gift code at a time. Set how many to 1." };
    await giftsWithoutStripe({ kind: "gift", learner: buyer.id, orgId: null, what, course, forName, message, count: 1, discount: discountNote(q), currency: q.currency });
    if (q.code) await countCodeUse(q.code);
    return { url: done };
  }
  const meta = {
    kind: "gift",
    learner_id: buyer.id,
    what,
    course_id: course?.id ?? "",
    for_name: forName ?? "",
    message: message ?? "",
    count: String(count),
    discount: discountNote(q) ?? "",
  };
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    client_reference_id: buyer.id,
    customer_email: buyer.email,
    line_items: [
      {
        quantity: count,
        price_data: {
          currency: price.currency,
          unit_amount: price.amount,
          product_data: {
            name: `Gift: ${what === "course" ? `Buggle Learn: ${course!.title}` : `Buggle Learn all-access, ${what === "all_month" ? "1 month" : "1 year"}`}`,
            description:
              count > 1
                ? "You'll get one gift code for each person. Whoever types a code in on Buggle Learn gets the gift."
                : "You'll get a gift code to send. Whoever types it in on Buggle Learn gets the gift.",
          },
        },
      },
    ],
    ...(q.percent ? { discounts: [{ coupon: await couponFor(q.percent) }] } : {}),
    adaptive_pricing: { enabled: true },
    metadata: meta,
    payment_intent_data: { metadata: meta },
    success_url: `${origin}/gift?checkout=done#your-gifts`,
    cancel_url: `${origin}/gift?checkout=cancelled#buy`,
  });
  return { url: session.url! };
}

/** An organisation buys places on a course for colleagues, to keep for good. */
export async function startTeamCheckout(
  org: Pick<Organisation, "id" | "slug">,
  buyer: { id: string; email: string },
  input: { course: unknown; places: unknown; code?: unknown },
  origin: string,
): Promise<Fail | { url: string }> {
  const course = await deepDiveCourse(String(input.course ?? ""));
  if (!course) return { error: "Choose a course." };
  const places = Number(input.places);
  if (!Number.isInteger(places) || places < 1 || places > MAX_TEAM_PLACES) return { error: `Choose between 1 and ${MAX_TEAM_PLACES} places.` };
  const testing = canTestPurchase();
  const price = (await learnerPrices()).course;
  if (!price.active && !testing) return { error: "Buying courses opens soon." };
  await db()`INSERT INTO learners(id) VALUES(${buyer.id}) ON CONFLICT DO NOTHING`;
  const done = `${origin}/org/${org.slug}/billing?notice=places-ready&part=places#team-courses`;
  const base = { kind: "team_courses" as const, learner: buyer.id, orgId: org.id, what: "course" as const, course, forName: null, message: null, count: places };
  if (testing) {
    await giftsWithoutStripe({ ...base, discount: "test", currency: price.currency });
    return { url: done };
  }
  const q = await quote(price, "org", { org: org.id }, input.code);
  if ("error" in q) return q;
  if (q.total === 0) {
    await giftsWithoutStripe({ ...base, discount: discountNote(q), currency: q.currency });
    if (q.code) await countCodeUse(q.code);
    return { url: done };
  }
  const meta = { kind: "team_courses", org_id: org.id, learner_id: buyer.id, course_id: course.id, places: String(places), discount: discountNote(q) ?? "" };
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    client_reference_id: org.id,
    customer_email: buyer.email,
    line_items: [
      {
        quantity: places,
        price_data: {
          currency: price.currency,
          unit_amount: price.amount,
          product_data: { name: `Buggle Learn: ${course.title}`, description: "A place on this course for a colleague, to keep for good." },
        },
      },
    ],
    ...(q.percent ? { discounts: [{ coupon: await couponFor(q.percent) }] } : {}),
    adaptive_pricing: { enabled: true },
    metadata: meta,
    payment_intent_data: { metadata: meta },
    success_url: `${origin}/org/${org.slug}/billing?checkout=places#team-courses`,
    cancel_url: `${origin}/org/${org.slug}/billing?checkout=cancelled&part=places#team-courses`,
  });
  return { url: session.url! };
}

// ---------------------------------------------------------------------------
// Stripe notifications

/** Handles a payment for gifts or team places. Returns false if the event isn't about one. */
export async function handleGiftEvent(event: Stripe.Event): Promise<boolean> {
  const sql = db();
  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const meta = session.metadata ?? {};
    if (meta.kind !== "gift" && meta.kind !== "team_courses") return false;
    const paid = session.payment_status === "paid" || session.payment_status === "no_payment_required";
    const learner = meta.learner_id || null;
    if (!paid || !learner) return true;
    const what = meta.kind === "team_courses" ? "course" : parseWhat(meta.what);
    if (!what) return true;
    const [course] = what === "course" ? await sql`SELECT id, title FROM courses WHERE id = ${meta.course_id || null}` : [null];
    if (what === "course" && !course) return true;
    const orgId = meta.kind === "team_courses" ? meta.org_id || null : null;
    if (meta.kind === "team_courses" && !orgId) return true;
    const count =
      meta.kind === "team_courses"
        ? Math.min(Math.max(Number(meta.places) || 1, 1), MAX_TEAM_PLACES)
        : Math.min(Math.max(Number(meta.count) || 1, 1), MAX_GIFT_CODES);
    const intent = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
    await sql`INSERT INTO learners(id) VALUES(${learner}) ON CONFLICT DO NOTHING`;
    await sql.begin(async (tx) => {
      const [p] = await tx`INSERT INTO purchases(learner_id, org_id, kind, course_id, course_title, interval, amount_paid, currency, discount, quantity, stripe_session_id, stripe_payment_intent)
        VALUES(${orgId ? null : learner}, ${orgId}, ${meta.kind}, ${course?.id ?? null}, ${course?.title ?? null},
          ${what === "all_month" ? "month" : what === "all_year" ? "year" : null}, ${session.amount_total ?? 0}, ${session.currency ?? "usd"},
          ${meta.discount || null}, ${count}, ${session.id}, ${intent})
        ON CONFLICT (stripe_session_id) DO NOTHING RETURNING id`;
      if (!p) return;
      await makeGifts(tx, {
        purchaseId: p.id as string,
        boughtBy: learner,
        orgId,
        what,
        course: course ? { id: course.id as string, title: course.title as string } : null,
        forName: tidy(meta.for_name, 60),
        message: tidy(meta.message, 300),
        count,
      });
      if (meta.discount && meta.discount !== "launch" && meta.discount !== "sale") await tx`UPDATE discount_codes SET uses = uses + 1 WHERE code = ${meta.discount}`;
    });
    return true;
  }
  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    const intent = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    if (!intent) return false;
    const [p] = await sql`UPDATE purchases SET status = 'refunded', refunded_at = coalesce(refunded_at, now())
      WHERE stripe_payment_intent = ${intent} AND kind IN ('gift', 'team_courses') RETURNING id`;
    if (!p) return false;
    await endGifts(p.id as string);
    return true;
  }
  return false;
}

/** A refunded payment: its unused gifts stop working, and any used ones end. */
async function endGifts(purchaseId: string) {
  const sql = db();
  const gifts = await sql`UPDATE gifts SET status = 'refunded' WHERE purchase_id = ${purchaseId} AND status <> 'refunded' RETURNING id`;
  for (const g of gifts) await sql`UPDATE course_entitlements SET ends_at = now() WHERE reference = ${`gift:${g.id}`} AND (ends_at IS NULL OR ends_at > now())`;
}

// ---------------------------------------------------------------------------
// Using a gift code

type GiftRow = { id: string; what: GiftWhat; course_id: string | null; course_title: string | null; status: string; bought_by: string | null; org_id: string | null };
export type Claimed = { what: GiftWhat; course: { slug: string; title: string } | null; until: string | null };

async function claim(tx: Tx, gift: GiftRow, learner: string): Promise<Fail | Claimed> {
  if (gift.status === "claimed") return { error: "This gift code has already been used." };
  if (gift.status !== "ready") return { error: "This gift code no longer works." };
  await tx`INSERT INTO learners(id) VALUES(${learner}) ON CONFLICT DO NOTHING`;
  if (gift.what === "course") {
    const [course] = gift.course_id ? await tx`SELECT slug, title FROM courses WHERE id = ${gift.course_id} AND kind = 'deep_dive'` : [];
    if (!course) return { error: "That course isn't available any more. Contact us and we'll sort it out." };
    const [owned] = await tx`SELECT 1 FROM course_entitlements WHERE learner_id = ${learner} AND course_id = ${gift.course_id}
      AND ends_at IS NULL AND starts_at <= now() LIMIT 1`;
    if (owned) return { error: "You already have this course for good. Pass the code on to someone else." };
    await tx`INSERT INTO course_entitlements(learner_id, course_id, source, reference) VALUES(${learner}, ${gift.course_id}, 'gift', ${`gift:${gift.id}`})`;
    await tx`UPDATE gifts SET status = 'claimed', claimed_by = ${learner}, claimed_at = now() WHERE id = ${gift.id}`;
    return { what: "course", course: { slug: course.slug as string, title: course.title as string }, until: null };
  }
  // All-access for a month or a year. It starts now, or straight after any
  // all-access time already given, so nothing is wasted.
  const [sub] = await tx`SELECT 1 FROM course_entitlements WHERE learner_id = ${learner} AND course_id IS NULL AND source = 'subscription'
    AND (ends_at IS NULL OR ends_at > now()) LIMIT 1`;
  if (sub) return { error: "You already pay for all-access. Pass the code on to someone else, or use it when your subscription ends." };
  const [{ start }] = await tx`SELECT greatest(now(), coalesce(max(ends_at), now())) AS start FROM course_entitlements
    WHERE learner_id = ${learner} AND course_id IS NULL AND ends_at > now()`;
  const length = gift.what === "all_month" ? "1 month" : "1 year";
  const [e] = await tx`INSERT INTO course_entitlements(learner_id, course_id, source, reference, starts_at, ends_at)
    VALUES(${learner}, NULL, 'gift', ${`gift:${gift.id}`}, now(), ${start as Date}::timestamptz + ${length}::interval) RETURNING ends_at`;
  await tx`UPDATE gifts SET status = 'claimed', claimed_by = ${learner}, claimed_at = now() WHERE id = ${gift.id}`;
  return { what: gift.what, course: null, until: new Date(e.ends_at as Date).toISOString() };
}

/** A learner types in a gift code. */
export async function redeemGift(learner: string, raw: unknown): Promise<Fail | Claimed> {
  const code = cleanGiftCode(raw);
  if (!code) return { error: "Gift codes have 16 letters and numbers, like ABCD-EFGH-JKMN-PQRS. Check it and try again." };
  return db().begin(async (tx) => {
    const [gift] = await tx`SELECT id, what, course_id, course_title, status, bought_by, org_id FROM gifts WHERE code = ${code} FOR UPDATE`;
    if (!gift) return { error: "That gift code isn't right. Check it and try again." };
    if (gift.bought_by === learner && !gift.org_id && gift.status === "ready") return { error: "This is a gift you bought. Send the code to your friend." };
    return claim(tx, gift as unknown as GiftRow, learner);
  });
}

/** An owner or manager gives one of the organisation's places straight to a member. */
export async function giveToMember(orgId: string, giftId: string, member: string): Promise<Fail | Claimed> {
  if (!/^[0-9a-f-]{36}$/i.test(giftId)) return { error: "Choose a place to give." };
  return db().begin(async (tx) => {
    const [m] = await tx`SELECT 1 FROM organisation_members WHERE org_id = ${orgId} AND user_id = ${member}`;
    if (!m) return { error: "Choose someone in your organisation." };
    const [gift] = await tx`SELECT id, what, course_id, course_title, status, bought_by, org_id FROM gifts WHERE id = ${giftId} AND org_id = ${orgId} FOR UPDATE`;
    if (!gift) return { error: "Choose a place to give." };
    return claim(tx, gift as unknown as GiftRow, member);
  });
}

/** Gives the next free place on a course to a member. */
export async function giveNextPlace(orgId: string, purchaseId: string, member: string): Promise<Fail | Claimed> {
  if (!/^[0-9a-f-]{36}$/i.test(purchaseId)) return { error: "Choose a course." };
  const [gift] = await db()`SELECT id FROM gifts WHERE org_id = ${orgId} AND purchase_id = ${purchaseId} AND status = 'ready' ORDER BY created_at, id LIMIT 1`;
  if (!gift) return { error: "Every place on this course has been given." };
  return giveToMember(orgId, gift.id as string, member);
}

// ---------------------------------------------------------------------------
// Lists and refunds

const iso = (d: unknown) => (d ? new Date(d as Date).toISOString() : null);

/** Gifts a learner has bought for friends, with their codes. */
export async function myGifts(learner: string) {
  const rows = await db()`SELECT g.id, g.code, g.what, g.course_title, g.for_name, g.message, g.status, g.claimed_at, g.created_at, g.purchase_id,
      p.status AS paid_status, p.amount_paid, p.stripe_payment_intent, p.quantity
    FROM gifts g LEFT JOIN purchases p ON p.id = g.purchase_id
    WHERE g.bought_by = ${learner} AND g.org_id IS NULL ORDER BY g.created_at DESC`;
  return rows.map((r) => ({
    id: r.id as string,
    code: showCode(r.code as string),
    what: r.what as GiftWhat,
    title: r.what === "course" ? ((r.course_title as string) ?? "A course") : r.what === "all_month" ? "All-access for 1 month" : "All-access for 1 year",
    forName: (r.for_name as string | null) ?? null,
    message: (r.message as string | null) ?? null,
    status: r.status as "ready" | "claimed" | "refunded",
    claimedAt: iso(r.claimed_at),
    at: iso(r.created_at)!,
    purchaseId: (r.purchase_id as string | null) ?? null,
    /** How many codes the payment bought: more than 1 for a team or class. */
    quantity: (r.quantity as number | null) ?? 1,
    refundable: r.status === "ready" && r.paid_status === "paid" && (r.amount_paid as number) > 0 && Boolean(r.stripe_payment_intent),
  }));
}

export type BoughtGift = Awaited<ReturnType<typeof myGifts>>[number];

/**
 * A learner's gifts, one entry per payment: a single gift, or a batch of codes
 * bought together for a team or class. A batch can be refunded only while none
 * of its codes has been used.
 */
export function giftBatches(gifts: BoughtGift[]) {
  const batches = new Map<string, { key: string; codes: BoughtGift[] }>();
  for (const g of gifts) {
    const key = g.quantity > 1 && g.purchaseId ? g.purchaseId : g.id;
    const b = batches.get(key);
    if (b) b.codes.push(g);
    else batches.set(key, { key, codes: [g] });
  }
  return [...batches.values()].map(({ key, codes }) => ({
    key,
    purchaseId: codes[0].purchaseId,
    title: codes[0].title,
    forName: codes[0].forName,
    message: codes[0].message,
    at: codes[0].at,
    batch: codes.length > 1,
    codes,
    used: codes.filter((c) => c.status === "claimed").length,
    refundable: codes.every((c) => c.refundable),
  }));
}

/** A batch of codes from one payment, for the buyer to download. Null if it isn't theirs. */
export async function batchCodes(learner: string, purchaseId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(purchaseId)) return null;
  const rows = await db()`SELECT g.code, g.what, g.course_title, g.status, g.claimed_at FROM gifts g
    WHERE g.purchase_id = ${purchaseId} AND g.bought_by = ${learner} AND g.org_id IS NULL ORDER BY g.created_at, g.code`;
  if (!rows.length) return null;
  return rows.map((r) => ({
    code: showCode(r.code as string),
    title: r.what === "course" ? ((r.course_title as string) ?? "A course") : GIFT_NAMES[r.what as GiftWhat],
    status: r.status as "ready" | "claimed" | "refunded",
    claimedAt: iso(r.claimed_at),
  }));
}

/** The courses an organisation has bought places on, and who has them. */
export async function teamCourses(orgId: string) {
  const sql = db();
  const packs = await sql`SELECT p.id, p.course_id, p.course_title, c.slug, p.quantity, p.amount_paid, p.currency, p.status, p.created_at, p.stripe_payment_intent, p.discount
    FROM purchases p LEFT JOIN courses c ON c.id = p.course_id WHERE p.org_id = ${orgId} AND p.kind = 'team_courses' ORDER BY p.created_at DESC`;
  const gifts = await sql`SELECT g.id, g.code, g.status, g.claimed_at, g.purchase_id, u.name AS claimed_name,
      EXISTS (SELECT 1 FROM organisation_members m WHERE m.org_id = g.org_id AND m.user_id = g.claimed_by) AS member
    FROM gifts g LEFT JOIN auth_user u ON u.id = g.claimed_by WHERE g.org_id = ${orgId} ORDER BY g.created_at, g.id`;
  // Members who already have each course for good, so they aren't offered another place.
  const courseIds = [...new Set(packs.map((p) => p.course_id as string | null).filter((x): x is string => Boolean(x)))];
  const owned = courseIds.length
    ? await sql`SELECT e.course_id, e.learner_id FROM course_entitlements e JOIN organisation_members m ON m.user_id = e.learner_id AND m.org_id = ${orgId}
        WHERE e.course_id IN ${sql(courseIds)} AND e.ends_at IS NULL`
    : [];
  return packs.map((p) => {
    const mine = gifts.filter((g) => g.purchase_id === p.id);
    const ready = mine.filter((g) => g.status === "ready");
    return {
      id: p.id as string,
      title: (p.course_title as string) ?? "A course",
      slug: (p.slug as string | null) ?? null,
      places: p.quantity as number,
      amount: p.amount_paid as number,
      currency: p.currency as string,
      status: p.status as "paid" | "refunded",
      test: p.discount === "test",
      at: iso(p.created_at)!,
      refundable: p.status === "paid" && (p.amount_paid as number) > 0 && Boolean(p.stripe_payment_intent) && mine.length > 0 && ready.length === mine.length,
      ready: ready.map((g) => ({ id: g.id as string, code: showCode(g.code as string) })),
      haveIt: owned.filter((o) => o.course_id === p.course_id).map((o) => o.learner_id as string),
      given: mine
        .filter((g) => g.status === "claimed")
        .map((g) => ({ id: g.id as string, to: g.member ? ((g.claimed_name as string | null) ?? "A member") : "Someone with the code", at: iso(g.claimed_at)! })),
    };
  });
}

/**
 * Refunds a gift (or an organisation's places on a course) while none of it
 * has been used. Stripe's notification then confirms it.
 */
export async function refundGifts(who: { learner: string } | { org: string }, purchaseId: string): Promise<Fail | { ok: true }> {
  if (!/^[0-9a-f-]{36}$/i.test(purchaseId)) return { error: "That payment can't be refunded." };
  const sql = db();
  const [p] =
    "org" in who
      ? await sql`SELECT id, stripe_payment_intent FROM purchases WHERE id = ${purchaseId} AND org_id = ${who.org} AND kind = 'team_courses' AND status = 'paid' AND amount_paid > 0`
      : await sql`SELECT id, stripe_payment_intent FROM purchases WHERE id = ${purchaseId} AND learner_id = ${who.learner} AND kind = 'gift' AND status = 'paid' AND amount_paid > 0`;
  if (!p?.stripe_payment_intent) return { error: "That payment can't be refunded." };
  const [{ used }] = await sql`SELECT count(*) FILTER (WHERE status <> 'ready')::int AS used FROM gifts WHERE purchase_id = ${purchaseId}`;
  if (used > 0) return { error: "This can't be refunded any more: it has been used." };
  await stripe().refunds.create({ payment_intent: p.stripe_payment_intent as string, reason: "requested_by_customer", metadata: { purchase_id: purchaseId } });
  await sql`UPDATE purchases SET status = 'refunded', refunded_at = now() WHERE id = ${purchaseId}`;
  await endGifts(purchaseId);
  return { ok: true };
}

/** For support: what a gift code is and whether it has been used. Admins only. */
export async function lookUpGift(raw: unknown) {
  const code = cleanGiftCode(raw);
  if (!code) return null;
  const [g] = await db()`SELECT g.id, g.code, g.what, g.course_title, g.status, g.created_at, g.claimed_at, g.bought_by, g.claimed_by,
      b.email AS buyer_email, c.email AS claimer_email, o.name AS org_name, o.id AS org_id
    FROM gifts g LEFT JOIN auth_user b ON b.id = g.bought_by LEFT JOIN auth_user c ON c.id = g.claimed_by LEFT JOIN organisations o ON o.id = g.org_id
    WHERE g.code = ${code}`;
  if (!g) return null;
  return {
    code: showCode(g.code as string),
    what: g.what === "course" ? ((g.course_title as string) ?? "A course") : GIFT_NAMES[g.what as GiftWhat],
    status: g.status as "ready" | "claimed" | "refunded",
    at: iso(g.created_at)!,
    claimedAt: iso(g.claimed_at),
    buyer: g.bought_by ? { id: g.bought_by as string, email: (g.buyer_email as string | null) ?? "" } : null,
    claimer: g.claimed_by ? { id: g.claimed_by as string, email: (g.claimer_email as string | null) ?? "" } : null,
    org: g.org_id ? { id: g.org_id as string, name: g.org_name as string } : null,
  };
}

/** An organisation's members, for giving them places. */
export async function teamMembers(orgId: string) {
  const rows = await db()`SELECT m.user_id, u.name, u.email FROM organisation_members m JOIN auth_user u ON u.id = m.user_id
    WHERE m.org_id = ${orgId} ORDER BY u.name, u.email`;
  return rows.map((r) => ({ id: r.user_id as string, name: (r.name as string) || (r.email as string), email: r.email as string }));
}
