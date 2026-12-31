// The Buggle Learn newsletter: who has said yes, and keeping Resend in step.
//
// Our database is the record of consent. Resend sends the editions: everyone
// subscribed is a Resend contact in the newsletter segment, and each edition
// is written and sent as a Resend Broadcast with Resend's unsubscribe link.
// When someone unsubscribes from an email, Resend's webhook tells us (see
// app/api/webhooks/resend), so the site shows the right switch.
//
// Settings: RESEND_API_KEY (already used for account emails),
// RESEND_NEWSLETTER_SEGMENT_ID and RESEND_WEBHOOK_SECRET. Without them the
// site still records sign-ups; nothing is sent anywhere.
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./database";
import { sendAccountEmail } from "./email";

export type NewsletterStatus = "pending" | "subscribed" | "unsubscribed";
export type NewsletterSource = "signup" | "footer" | "account" | "visitor";

/** How long a visitor's confirmation link works. */
export const CONFIRM_DAYS = 7;
/** A visitor can ask for one confirmation email per address in this time. */
const RESEND_CONFIRM_MINUTES = 10;
/** Visitor sign-ups allowed per network address per hour. */
const VISITOR_REQUESTS_PER_HOUR = 10;

const normal = (email: string) => email.trim().toLowerCase();
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

/** A plausible email address: something@something.something, no spaces, not too long. */
export function looksLikeEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

// ---------- Resend ----------

type Contact = { email: string; name?: string | null };

async function resend(method: string, path: string, body?: unknown) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  const response = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return response;
}

/** Puts a subscriber into the Resend newsletter segment, or marks them unsubscribed there. */
export async function syncContact(contact: Contact, subscribed: boolean) {
  const segment = process.env.RESEND_NEWSLETTER_SEGMENT_ID;
  if (!process.env.RESEND_API_KEY || !segment) {
    console.warn(`[newsletter not synced: Resend settings missing] ${subscribed ? "subscribe" : "unsubscribe"}`);
    return "skipped" as const;
  }
  const email = encodeURIComponent(normal(contact.email));
  const firstName = contact.name?.trim().split(/\s+/)[0] || undefined;
  if (!subscribed) {
    const r = await resend("PATCH", `/contacts/${email}`, { unsubscribed: true });
    if (r && !r.ok && r.status !== 404) throw new Error(`Resend unsubscribe failed: ${r.status}`);
    return "unsubscribed" as const;
  }
  const created = await resend("POST", "/contacts", {
    email: normal(contact.email),
    first_name: firstName,
    unsubscribed: false,
    segments: [{ id: segment }],
  });
  if (created?.ok) return "subscribed" as const;
  // Already a contact (perhaps unsubscribed earlier): switch them back on and add the segment.
  const updated = await resend("PATCH", `/contacts/${email}`, { unsubscribed: false, ...(firstName ? { first_name: firstName } : {}) });
  if (!updated?.ok) throw new Error(`Resend subscribe failed: ${created?.status} / ${updated?.status}`);
  const added = await resend("POST", `/contacts/${email}/segments/${encodeURIComponent(segment)}`);
  if (added && !added.ok && added.status !== 409) throw new Error(`Resend segment failed: ${added.status}`);
  return "subscribed" as const;
}

/** Removes someone from Resend entirely (used when an account is deleted). */
export async function deleteContact(email: string) {
  const r = await resend("DELETE", `/contacts/${encodeURIComponent(normal(email))}`);
  if (r && !r.ok && r.status !== 404) throw new Error(`Resend delete failed: ${r.status}`);
}

const quietly = (work: Promise<unknown>) => work.catch((error) => console.error("Newsletter sync failed", error));

// ---------- Learners (signed in) ----------

async function account(learner: string) {
  const [row] = await db()<{ email: string; name: string | null; verified: boolean }[]>`
    SELECT email, name, "emailVerified" AS verified FROM auth_user WHERE id = ${learner}`;
  return row ?? null;
}

/** The learner's newsletter status, or null if they've never been asked. */
export async function newsletterStatus(learner: string): Promise<NewsletterStatus | null> {
  const [row] = await db()<{ status: NewsletterStatus }[]>`
    SELECT status FROM newsletter_subscribers WHERE learner_id = ${learner} ORDER BY updated_at DESC LIMIT 1`;
  return row?.status ?? null;
}

/**
 * A signed-in learner says yes. Their account email is used. If they haven't
 * confirmed their email yet, they're recorded now and added to Resend once
 * they confirm it (see onEmailVerified).
 */
export async function subscribeLearner(learner: string, source: NewsletterSource) {
  const user = await account(learner);
  if (!user) throw new Error("No account");
  await db()`
    INSERT INTO newsletter_subscribers (email, learner_id, status, source, consented_at)
    VALUES (${normal(user.email)}, ${learner}, 'subscribed', ${source}, now())
    ON CONFLICT (email) DO UPDATE SET
      learner_id = EXCLUDED.learner_id, status = 'subscribed', source = EXCLUDED.source,
      consented_at = now(), confirm_token_hash = NULL, unsubscribed_at = NULL, updated_at = now()`;
  if (user.verified) await quietly(syncContact(user, true));
  return "subscribed" as const;
}

/** A signed-in learner says no more. */
export async function unsubscribeLearner(learner: string) {
  const user = await account(learner);
  const rows = await db()<{ email: string }[]>`
    UPDATE newsletter_subscribers SET status = 'unsubscribed', unsubscribed_at = now(), updated_at = now()
    WHERE learner_id = ${learner} AND status <> 'unsubscribed' RETURNING email`;
  for (const r of rows) await quietly(syncContact({ email: r.email, name: user?.name }, false));
  return "unsubscribed" as const;
}

/** Called when a learner confirms their email: if they ticked the box, add them to Resend now. */
export async function onEmailVerified(learner: string) {
  const user = await account(learner);
  if (!user) return;
  const [row] = await db()<{ status: NewsletterStatus }[]>`
    SELECT status FROM newsletter_subscribers WHERE learner_id = ${learner} AND status = 'subscribed' LIMIT 1`;
  if (row) await quietly(syncContact(user, true));
}

/** Removes everything newsletter-related for a deleted account. */
export async function forgetSubscriber(learner: string, email?: string | null) {
  const rows = await db()<{ email: string }[]>`
    DELETE FROM newsletter_subscribers WHERE learner_id = ${learner} OR email = ${email ? normal(email) : ""} RETURNING email`;
  const emails = new Set(rows.map((r) => r.email));
  if (email) emails.add(normal(email));
  for (const e of emails) await quietly(deleteContact(e));
}

// ---------- Visitors (not signed in) ----------

/**
 * A visitor types their email in the footer. They get a confirmation email and
 * are only subscribed once they press its button. The answer is the same
 * whatever the state, so nobody can find out who is subscribed.
 */
export async function subscribeVisitor(email: string, origin: string, ip: string | null) {
  const address = normal(email);
  if (!looksLikeEmail(address)) return { ok: false as const, reason: "INVALID_EMAIL" };
  if (ip) {
    const ipHash = hash(`newsletter:${ip}`);
    const [{ n }] = await db()<{ n: number }[]>`
      SELECT count(*)::int AS n FROM newsletter_requests WHERE ip_hash = ${ipHash} AND created_at > now() - interval '1 hour'`;
    if (n >= VISITOR_REQUESTS_PER_HOUR) return { ok: false as const, reason: "TOO_MANY_REQUESTS" };
    await db()`INSERT INTO newsletter_requests (ip_hash) VALUES (${ipHash})`;
    await db()`DELETE FROM newsletter_requests WHERE created_at < now() - interval '1 day'`;
  }
  const [existing] = await db()<{ status: NewsletterStatus; confirm_sent_at: Date | null }[]>`
    SELECT status, confirm_sent_at FROM newsletter_subscribers WHERE email = ${address}`;
  if (existing?.status === "subscribed") return { ok: true as const };
  if (existing?.confirm_sent_at && Date.now() - existing.confirm_sent_at.getTime() < RESEND_CONFIRM_MINUTES * 60_000)
    return { ok: true as const };
  const token = randomBytes(32).toString("base64url");
  await db()`
    INSERT INTO newsletter_subscribers (email, status, source, confirm_token_hash, confirm_sent_at)
    VALUES (${address}, 'pending', 'visitor', ${hash(token)}, now())
    ON CONFLICT (email) DO UPDATE SET
      status = CASE WHEN newsletter_subscribers.status = 'subscribed' THEN 'subscribed' ELSE 'pending' END,
      confirm_token_hash = EXCLUDED.confirm_token_hash, confirm_sent_at = now(), updated_at = now()`;
  await sendAccountEmail({
    to: address,
    subject: "Confirm your Buggle Learn newsletter",
    heading: "One click to confirm",
    message:
      "Someone (we hope you) asked for the Buggle Learn newsletter: one short email every two weeks with a real AI story and one habit to stay safe. Press the button to confirm. If it wasn't you, ignore this email and you won't hear from us.",
    action: { label: "Yes, send me the newsletter", url: `${origin}/newsletter/confirm?t=${encodeURIComponent(token)}` },
  });
  return { ok: true as const };
}

/** The visitor pressed the button in the confirmation email. */
export async function confirmVisitor(token: string) {
  if (!token) return "invalid" as const;
  const [row] = await db()<{ email: string; status: NewsletterStatus; confirm_sent_at: Date | null }[]>`
    SELECT email, status, confirm_sent_at FROM newsletter_subscribers WHERE confirm_token_hash = ${hash(token)}`;
  if (!row) return "invalid" as const;
  if (!row.confirm_sent_at || Date.now() - row.confirm_sent_at.getTime() > CONFIRM_DAYS * 86_400_000) return "expired" as const;
  await db()`
    UPDATE newsletter_subscribers SET status = 'subscribed', consented_at = now(), confirm_token_hash = NULL,
      unsubscribed_at = NULL, updated_at = now()
    WHERE email = ${row.email}`;
  await quietly(syncContact({ email: row.email }, true));
  return "subscribed" as const;
}

// ---------- Resend webhook ----------

/**
 * Checks a Resend (Svix) webhook signature: HMAC-SHA256 of "id.timestamp.body"
 * with the base64 part of the whsec_ secret, within five minutes.
 */
export function verifyWebhook(
  secret: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null },
  body: string,
  now = Date.now(),
) {
  const { id, timestamp, signature } = headers;
  if (!secret || !id || !timestamp || !signature) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(now / 1000 - seconds) > 5 * 60) return false;
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${body}`).digest();
  return signature.split(" ").some((part) => {
    const value = part.includes(",") ? part.slice(part.indexOf(",") + 1) : part;
    const given = Buffer.from(value, "base64");
    return given.length === expected.length && timingSafeEqual(given, expected);
  });
}

/** Someone unsubscribed (or was removed) in Resend: record it here too. */
export async function applyWebhookEvent(event: { type?: string; data?: { email?: string; unsubscribed?: boolean } }) {
  const email = event.data?.email;
  if (!email) return "ignored" as const;
  const gone = event.type === "contact.deleted" || (event.type === "contact.updated" && event.data?.unsubscribed === true);
  if (!gone) return "ignored" as const;
  await db()`
    UPDATE newsletter_subscribers SET status = 'unsubscribed', unsubscribed_at = now(), updated_at = now()
    WHERE email = ${normal(email)} AND status = 'subscribed'`;
  return "unsubscribed" as const;
}
