// Customer support: requests from the support page, replies between the
// person and the Buggle Learn team, the team's internal notes, and the emails
// that go with them. All rules run here.
//
// Settings (Vercel):
// - SUPPORT_INBOX: where new requests and replies are announced, such as
//   support@yourdomain (comma-separated for more than one). Learners who reply
//   to a support email by email reach this address too.
// - RESEND_API_KEY and EMAIL_FROM: for sending the emails.
import { createHash } from "node:crypto";
import { db } from "./database";
import { sendNotice } from "./email";

type Fail = { error: string };

export const CATEGORIES = {
  account: "My account or logging in",
  learning: "Lessons and checks",
  certificates: "Certificates",
  payments: "Payments and refunds",
  gifts: "Gifts and gift codes",
  organisations: "Organisations",
  problem: "Something isn't working",
  other: "Something else",
} as const;
export type Category = keyof typeof CATEGORIES;
export type Status = "open" | "waiting" | "closed";

/** New requests a day, per account or email address. */
export const DAILY_REQUESTS = 5;
/** New requests a day from one network address without logging in. */
export const DAILY_GUEST_REQUESTS = 3;
/** Replies a day from one person, across all their requests. */
export const DAILY_REPLIES = 30;

const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cleanEmail = (raw: unknown) => (typeof raw === "string" ? raw.normalize("NFKC").trim().toLowerCase() : "");
const tidyLine = (raw: unknown, max: number) =>
  String(raw ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
const tidyText = (raw: unknown) =>
  String(raw ?? "")
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
const parseNumber = (raw: unknown) => (/^#?\d{1,9}$/.test(String(raw ?? "").trim()) ? Number(String(raw).trim().replace("#", "")) : null);

export function supportInbox() {
  return (process.env.SUPPORT_INBOX ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => emailShape.test(s));
}

/** A one-way, daily-changing fingerprint of a network address, to slow floods without storing the address. */
export function senderHash(address: string | null) {
  if (!address) return null;
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET || "buggle"}:${day}:${address}`).digest("hex").slice(0, 32);
}

const iso = (d: unknown) => (d ? new Date(d as Date).toISOString() : null);

// ---------------------------------------------------------------------------
// Sending a request

export async function createTicket(
  input: {
    learner?: { id: string; email: string; name?: string | null } | null;
    email?: unknown;
    name?: unknown;
    category: unknown;
    subject: unknown;
    body: unknown;
    org?: unknown;
    sender?: string | null;
    /** A hidden field people never fill in; bots do. */
    trap?: unknown;
  },
  origin: string,
): Promise<Fail | { number: number }> {
  if (String(input.trap ?? "").trim()) return { error: "Your request couldn't be sent. Please try again." };
  const category = String(input.category ?? "") as Category;
  if (!(category in CATEGORIES)) return { error: "Choose what your request is about." };
  const subject = tidyLine(input.subject, 120);
  if (subject.length < 3) return { error: "Add a short subject (at least 3 characters)." };
  const body = tidyText(input.body);
  if (body.length < 10) return { error: "Tell us a little more (at least 10 characters)." };
  if (body.length > 5000) return { error: "Please keep your message under 5,000 characters." };
  const learner = input.learner ?? null;
  const email = learner ? cleanEmail(learner.email) : cleanEmail(input.email);
  if (!emailShape.test(email) || email.length > 254) return { error: "Enter the email address we should reply to." };
  const name = tidyLine(learner?.name ?? input.name, 80) || null;
  const sql = db();

  const [{ n }] = learner
    ? await sql`SELECT count(*)::int AS n FROM support_tickets WHERE learner_id = ${learner.id} AND created_at > now() - interval '1 day'`
    : await sql`SELECT count(*)::int AS n FROM support_tickets WHERE lower(email) = ${email} AND created_at > now() - interval '1 day'`;
  if (n >= DAILY_REQUESTS) return { error: "You've sent a lot of requests today. We'll get to them; please reply to an existing one instead." };
  if (!learner && input.sender) {
    const [{ g }] = await sql`SELECT count(*)::int AS g FROM support_tickets WHERE sender_hash = ${input.sender} AND created_at > now() - interval '1 day'`;
    if (g >= DAILY_GUEST_REQUESTS) return { error: "Too many requests from here today. Please log in to send another, or try again tomorrow." };
  }
  let orgId: string | null = null;
  if (learner && typeof input.org === "string" && /^[0-9a-f-]{36}$/i.test(input.org)) {
    const [m] = await sql`SELECT org_id FROM organisation_members WHERE org_id = ${input.org} AND user_id = ${learner.id}`;
    orgId = (m?.org_id as string) ?? null;
  }

  const number = await sql.begin(async (tx) => {
    if (learner) await tx`INSERT INTO learners(id) VALUES(${learner.id}) ON CONFLICT DO NOTHING`;
    const [t] = await tx`INSERT INTO support_tickets(learner_id, email, name, org_id, category, subject, sender_hash)
      VALUES(${learner?.id ?? null}, ${email}, ${name}, ${orgId}, ${category}, ${subject}, ${learner ? null : (input.sender ?? null)}) RETURNING id, number`;
    await tx`INSERT INTO support_messages(ticket_id, author, body) VALUES(${t.id}, 'person', ${body})`;
    return t.number as number;
  });

  const inbox = supportInbox();
  await sendNotice({
    to: email,
    subject: `We've got your request #${number}`,
    heading: `Thanks${name ? `, ${name.split(" ")[0]}` : ""}. We've got your request.`,
    message: `Your request number is #${number}: "${subject}". We'll reply by email as soon as we can.${learner ? " You can also follow it in your account." : ""}`,
    quote: body,
    ...(learner ? { action: { label: "See my request", url: `${origin}/support/requests/${number}` } } : {}),
    ...(inbox.length ? { replyTo: inbox[0] } : {}),
  });
  if (inbox.length)
    await sendNotice({
      to: inbox,
      subject: `New support request #${number}: ${subject}`,
      heading: `New request #${number}`,
      message: `${name ?? email} (${email}${learner ? ", has an account" : ", not logged in"}) wrote about: ${CATEGORIES[category]}.`,
      quote: body,
      action: { label: "Open in Admin", url: `${origin}/admin/support/${number}` },
      replyTo: email,
    });
  return { number };
}

// ---------------------------------------------------------------------------
// The person's own requests

export async function myTickets(learner: string) {
  const rows = await db()`SELECT t.number, t.subject, t.category, t.status, t.created_at, t.updated_at,
      (SELECT author FROM support_messages m WHERE m.ticket_id = t.id AND NOT m.internal ORDER BY m.created_at DESC LIMIT 1) AS last_author
    FROM support_tickets t WHERE t.learner_id = ${learner} ORDER BY t.updated_at DESC`;
  return rows.map((r) => ({
    number: r.number as number,
    subject: r.subject as string,
    category: r.category as Category,
    status: r.status as Status,
    at: iso(r.created_at)!,
    updated: iso(r.updated_at)!,
    lastFromTeam: r.last_author === "team",
  }));
}

export async function myTicket(learner: string, raw: unknown) {
  const number = parseNumber(raw);
  if (!number) return null;
  const [t] = await db()`SELECT id, number, subject, category, status, created_at, closed_at FROM support_tickets WHERE number = ${number} AND learner_id = ${learner}`;
  if (!t) return null;
  const messages = await db()`SELECT id, author, admin_name, body, created_at FROM support_messages WHERE ticket_id = ${t.id} AND NOT internal ORDER BY created_at, id`;
  return {
    number: t.number as number,
    subject: t.subject as string,
    category: t.category as Category,
    status: t.status as Status,
    at: iso(t.created_at)!,
    messages: messages.map((m) => ({
      id: m.id as string,
      fromTeam: m.author === "team",
      // Only a first name for the team member.
      who: m.author === "team" ? `${String(m.admin_name ?? "").split(" ")[0] || "Buggle Learn"}, Buggle Learn` : "You",
      body: m.body as string,
      at: iso(m.created_at)!,
    })),
  };
}

export async function learnerReply(learner: { id: string; email: string; name?: string | null }, raw: unknown, rawBody: unknown, origin: string): Promise<Fail | { number: number }> {
  const number = parseNumber(raw);
  const body = tidyText(rawBody);
  if (body.length < 1) return { error: "Write your reply first." };
  if (body.length > 5000) return { error: "Please keep your reply under 5,000 characters." };
  const sql = db();
  const [t] = number ? await sql`SELECT id, subject, status FROM support_tickets WHERE number = ${number} AND learner_id = ${learner.id}` : [];
  if (!t) return { error: "That request wasn't found." };
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM support_messages m JOIN support_tickets t ON t.id = m.ticket_id
    WHERE t.learner_id = ${learner.id} AND m.author = 'person' AND m.created_at > now() - interval '1 day'`;
  if (n >= DAILY_REPLIES) return { error: "You've sent a lot of messages today. We'll read them and reply." };
  await sql.begin(async (tx) => {
    await tx`INSERT INTO support_messages(ticket_id, author, body) VALUES(${t.id}, 'person', ${body})`;
    // A reply reopens a solved request.
    await tx`UPDATE support_tickets SET status = 'open', closed_at = NULL, updated_at = now() WHERE id = ${t.id}`;
  });
  const inbox = supportInbox();
  if (inbox.length)
    await sendNotice({
      to: inbox,
      subject: `Reply on #${number}: ${t.subject}`,
      heading: `${learner.name || learner.email} replied on #${number}`,
      message: t.status === "closed" ? "This reopens a solved request." : "They replied to your message.",
      quote: body,
      action: { label: "Open in Admin", url: `${origin}/admin/support/${number}` },
      replyTo: learner.email,
    });
  return { number: number! };
}

/** The person marks their own request as solved. */
export async function learnerClose(learner: string, raw: unknown) {
  const number = parseNumber(raw);
  if (!number) return false;
  const rows = await db()`UPDATE support_tickets SET status = 'closed', closed_at = now(), updated_at = now()
    WHERE number = ${number} AND learner_id = ${learner} AND status <> 'closed' RETURNING id`;
  return rows.length > 0;
}

// ---------------------------------------------------------------------------
// The team's inbox

export type View = "open" | "waiting" | "closed" | "mine" | "all";

export async function supportCounts(adminId?: string) {
  const [c] = await db()`SELECT count(*) FILTER (WHERE status = 'open')::int AS open,
      count(*) FILTER (WHERE status = 'waiting')::int AS waiting,
      count(*) FILTER (WHERE status = 'open' AND priority = 'high')::int AS urgent,
      count(*) FILTER (WHERE status <> 'closed' AND assigned_to = ${adminId ?? ""})::int AS mine,
      count(*) FILTER (WHERE status = 'open' AND assigned_to IS NULL)::int AS unassigned
    FROM support_tickets`;
  return { open: c.open as number, waiting: c.waiting as number, urgent: c.urgent as number, mine: c.mine as number, unassigned: c.unassigned as number };
}

export async function inbox(view: View, adminId: string, rawSearch: unknown = "") {
  const sql = db();
  const search = tidyLine(rawSearch, 100).toLowerCase();
  const number = parseNumber(search);
  const where =
    view === "open"
      ? sql`t.status = 'open'`
      : view === "waiting"
        ? sql`t.status = 'waiting'`
        : view === "closed"
          ? sql`t.status = 'closed'`
          : view === "mine"
            ? sql`t.status <> 'closed' AND t.assigned_to = ${adminId}`
            : sql`true`;
  const find = search
    ? number
      ? sql`AND t.number = ${number}`
      : sql`AND (lower(t.email) LIKE ${`%${search}%`} OR lower(t.subject) LIKE ${`%${search}%`} OR lower(coalesce(t.name, '')) LIKE ${`%${search}%`})`
    : sql``;
  const rows = await sql`SELECT t.number, t.subject, t.category, t.status, t.priority, t.email, t.name, t.learner_id, t.account_deleted, t.created_at, t.updated_at,
      a."name" AS assignee, o.name AS org_name,
      (SELECT count(*) FROM support_messages m WHERE m.ticket_id = t.id AND NOT m.internal)::int AS messages
    FROM support_tickets t LEFT JOIN "admin_user" a ON a."id" = t.assigned_to LEFT JOIN organisations o ON o.id = t.org_id
    WHERE ${where} ${find}
    ORDER BY (t.status = 'open' AND t.priority = 'high') DESC, CASE WHEN t.status = 'open' THEN t.updated_at END ASC NULLS LAST, t.updated_at DESC
    LIMIT 200`;
  return rows.map((r) => ({
    number: r.number as number,
    subject: r.subject as string,
    category: r.category as Category,
    status: r.status as Status,
    priority: r.priority as "normal" | "high",
    email: r.email as string,
    name: (r.name as string | null) ?? null,
    guest: !r.learner_id && !r.account_deleted,
    accountDeleted: Boolean(r.account_deleted),
    org: (r.org_name as string | null) ?? null,
    assignee: (r.assignee as string | null) ?? null,
    messages: r.messages as number,
    at: iso(r.created_at)!,
    updated: iso(r.updated_at)!,
  }));
}

export async function ticketForTeam(raw: unknown) {
  const number = parseNumber(raw);
  if (!number) return null;
  const sql = db();
  const [t] = await sql`SELECT t.*, o.name AS org_name, o.slug AS org_slug FROM support_tickets t LEFT JOIN organisations o ON o.id = t.org_id WHERE t.number = ${number}`;
  if (!t) return null;
  const [messages, admins, others] = await Promise.all([
    sql`SELECT id, author, admin_name, body, internal, created_at FROM support_messages WHERE ticket_id = ${t.id} ORDER BY created_at, id`,
    sql`SELECT "id", "name", "email" FROM "admin_user" ORDER BY "name"`,
    sql`SELECT number, subject, status, created_at FROM support_tickets
        WHERE id <> ${t.id} AND (lower(email) = lower(${t.email as string}) OR (learner_id IS NOT NULL AND learner_id = ${(t.learner_id as string | null) ?? ""}))
        ORDER BY created_at DESC LIMIT 10`,
  ]);
  return {
    number: t.number as number,
    subject: t.subject as string,
    category: t.category as Category,
    status: t.status as Status,
    priority: t.priority as "normal" | "high",
    email: t.email as string,
    name: (t.name as string | null) ?? null,
    learnerId: (t.learner_id as string | null) ?? null,
    accountDeleted: Boolean(t.account_deleted),
    org: t.org_id ? { id: t.org_id as string, name: t.org_name as string, slug: t.org_slug as string } : null,
    assignedTo: (t.assigned_to as string | null) ?? null,
    at: iso(t.created_at)!,
    closedAt: iso(t.closed_at),
    messages: messages.map((m) => ({
      id: m.id as string,
      fromTeam: m.author === "team",
      who: m.author === "team" ? ((m.admin_name as string | null) ?? "The team") : ((t.name as string | null) ?? (t.email as string)),
      body: m.body as string,
      internal: Boolean(m.internal),
      at: iso(m.created_at)!,
    })),
    admins: admins.map((a) => ({ id: a.id as string, name: (a.name as string) || (a.email as string) })),
    others: others.map((o) => ({ number: o.number as number, subject: o.subject as string, status: o.status as Status, at: iso(o.created_at)! })),
  };
}

/** A team reply (emailed to the person) or an internal note (never shown to them). */
export async function teamReply(
  admin: { id: string; name: string },
  raw: unknown,
  input: { body: unknown; internal?: boolean; close?: boolean },
  origin: string,
): Promise<Fail | { emailed: boolean }> {
  const number = parseNumber(raw);
  const body = tidyText(input.body);
  if (body.length < 1) return { error: "Write a reply first." };
  if (body.length > 5000) return { error: "Keep replies under 5,000 characters." };
  const sql = db();
  const [t] = number ? await sql`SELECT id, email, name, subject, learner_id, assigned_to FROM support_tickets WHERE number = ${number}` : [];
  if (!t) return { error: "That request wasn't found." };
  const internal = Boolean(input.internal);
  await sql.begin(async (tx) => {
    await tx`INSERT INTO support_messages(ticket_id, author, admin_id, admin_name, body, internal) VALUES(${t.id}, 'team', ${admin.id}, ${admin.name}, ${body}, ${internal})`;
    if (internal) await tx`UPDATE support_tickets SET updated_at = now() WHERE id = ${t.id}`;
    else
      await tx`UPDATE support_tickets SET status = ${input.close ? "closed" : "waiting"},
        closed_at = CASE WHEN ${Boolean(input.close)} THEN now() ELSE NULL END,
        assigned_to = coalesce(assigned_to, ${admin.id}), updated_at = now() WHERE id = ${t.id}`;
  });
  if (internal) return { emailed: false };
  const inbox = supportInbox();
  const first = String(admin.name ?? "").split(" ")[0] || "The Buggle Learn team";
  const emailed = await sendNotice({
    to: t.email as string,
    subject: `Re: ${t.subject} [#${number}]`,
    heading: `${first} from Buggle Learn replied`,
    message: t.learner_id
      ? `About your request #${number}: "${t.subject}".${input.close ? " We've marked it as solved; reply any time if you still need help." : " You can reply in your account."}`
      : `About your request #${number}: "${t.subject}".${inbox.length ? " To answer, just reply to this email." : ` To answer, send a new request on our support page and mention #${number}.`}`,
    quote: body,
    ...(t.learner_id ? { action: { label: "See and reply", url: `${origin}/support/requests/${number}` } } : {}),
    ...(inbox.length ? { replyTo: inbox[0] } : {}),
  });
  return { emailed };
}

export async function setTicket(raw: unknown, change: { status?: unknown; priority?: unknown; assignTo?: unknown }): Promise<Fail | { ok: true }> {
  const number = parseNumber(raw);
  if (!number) return { error: "That request wasn't found." };
  const sql = db();
  const [t] = await sql`SELECT id FROM support_tickets WHERE number = ${number}`;
  if (!t) return { error: "That request wasn't found." };
  if (change.status !== undefined) {
    const status = String(change.status);
    if (!["open", "waiting", "closed"].includes(status)) return { error: "Choose a status." };
    await sql`UPDATE support_tickets SET status = ${status}, closed_at = CASE WHEN ${status === "closed"} THEN now() ELSE NULL END, updated_at = now() WHERE id = ${t.id}`;
  }
  if (change.priority !== undefined) {
    const priority = change.priority === "high" ? "high" : "normal";
    await sql`UPDATE support_tickets SET priority = ${priority} WHERE id = ${t.id}`;
  }
  if (change.assignTo !== undefined) {
    const to = String(change.assignTo ?? "");
    if (to) {
      const [a] = await sql`SELECT "id" FROM "admin_user" WHERE "id" = ${to}`;
      if (!a) return { error: "Choose someone on the team." };
    }
    await sql`UPDATE support_tickets SET assigned_to = ${to || null} WHERE id = ${t.id}`;
  }
  return { ok: true };
}
