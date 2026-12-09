// Inviting friends, and opening Deep Dive courses with points.
//
// - Every learner has an invite link. A friend who signs up through it is
//   recorded as invited by them. The inviter earns points once the friend has
//   confirmed their email and passed a knowledge check (src/server/rewards.ts),
//   up to INVITES_PER_MONTH friends a month.
// - An admin can give a Deep Dive course a price in points. Spending points on
//   it opens the course for good. Spending lowers the points a learner can
//   spend, never their leaderboard total.
import { randomInt } from "node:crypto";
import { INVITES_PER_MONTH, POINTS } from "@/lib/points";
import { db } from "./database";
import { myRewards } from "./rewards";

type Fail = { error: string };
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

export { INVITES_PER_MONTH, POINTS };
/** The cookie that remembers an invite link between opening it and signing up. */
export const INVITE_COOKIE = "buggle-invite";

/** A typed or linked invite code, tidied. Null if it can't be one. */
export function cleanInviteCode(raw: unknown) {
  const code = String(raw ?? "").trim().toLowerCase();
  return /^[2-9a-hjkmnp-z]{8}$/.test(code) ? code : null;
}

/** A learner's invite code, made the first time it's needed. */
export async function inviteCode(learner: string) {
  const sql = db();
  const [found] = await sql`SELECT code FROM invite_codes WHERE learner_id = ${learner}`;
  if (found) return found.code as string;
  await sql`INSERT INTO learners(id) VALUES(${learner}) ON CONFLICT DO NOTHING`;
  for (let attempt = 0; attempt < 6; attempt++) {
    let code = "";
    for (let i = 0; i < 8; i++) code += ALPHABET[randomInt(ALPHABET.length)];
    const [row] = await sql`INSERT INTO invite_codes(learner_id, code) VALUES(${learner}, ${code})
      ON CONFLICT DO NOTHING RETURNING code`;
    if (row) return row.code as string;
    const [mine] = await sql`SELECT code FROM invite_codes WHERE learner_id = ${learner}`;
    if (mine) return mine.code as string;
  }
  throw new Error("Could not make an invite code");
}

/** Who an invite code belongs to: their first name, for "Ada invited you". */
export async function inviter(raw: unknown) {
  const code = cleanInviteCode(raw);
  if (!code) return null;
  const [row] = await db()`SELECT i.learner_id, u.name FROM invite_codes i JOIN auth_user u ON u.id = i.learner_id WHERE i.code = ${code}`;
  return row ? { id: row.learner_id as string, firstName: String(row.name ?? "").trim().split(/\s+/)[0] || "A friend" } : null;
}

/** Records who invited a new account. Only for a new account, only once, and never yourself. */
export async function recordInvite(invitee: string, raw: unknown) {
  const who = await inviter(raw);
  if (!who || who.id === invitee) return false;
  const sql = db();
  await sql`INSERT INTO learners(id) VALUES(${invitee}) ON CONFLICT DO NOTHING`;
  const [row] = await sql`INSERT INTO referrals(invitee_id, inviter_id) VALUES(${invitee}, ${who.id}) ON CONFLICT DO NOTHING RETURNING invitee_id`;
  return Boolean(row);
}

/** For the invite card: the learner's link code, and how their invites are going. */
export async function myInvites(learner: string) {
  const sql = db();
  const [code, [counts]] = await Promise.all([
    inviteCode(learner),
    sql`SELECT count(*)::int AS joined,
          count(*) FILTER (WHERE u."emailVerified" AND (
            EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.learner_id = r.invitee_id AND a.passed)
            OR EXISTS (SELECT 1 FROM builder_attempts b WHERE b.learner_id = r.invitee_id AND b.passed)
            OR EXISTS (SELECT 1 FROM module_assessment_attempts m WHERE m.learner_id = r.invitee_id AND m.passed)
          ))::int AS counted
        FROM referrals r JOIN auth_user u ON u.id = r.invitee_id WHERE r.inviter_id = ${learner}`,
  ]);
  return { code, joined: (counts?.joined as number) ?? 0, counted: (counts?.counted as number) ?? 0, points: POINTS.invite, perMonth: INVITES_PER_MONTH };
}

/** Points a learner has spent on opening courses. */
async function spent(learner: string, sql = db()) {
  const [row] = await sql`SELECT coalesce(sum(points), 0)::int AS spent FROM point_spends WHERE learner_id = ${learner}`;
  return (row?.spent as number) ?? 0;
}

/** Points a learner can spend: everything they've earned, less what they've spent. */
export async function pointsToSpend(learner: string) {
  const [{ total }, used] = await Promise.all([myRewards(learner), spent(learner)]);
  return Math.max(0, total - used);
}

/** Deep Dive courses an admin has priced in points, cheapest first, and whether this learner has each one. */
export async function pointsCourses(learner: string | null) {
  const rows = await db()`SELECT c.id, c.slug, c.title, c.points_to_open,
      ${learner
        ? db()`EXISTS (SELECT 1 FROM course_entitlements e WHERE e.learner_id = ${learner} AND (e.course_id = c.id OR e.course_id IS NULL)
            AND e.starts_at <= now() AND (e.ends_at IS NULL OR e.ends_at > now()))`
        : db()`false`} AS has
    FROM courses c WHERE c.kind = 'deep_dive' AND c.status = 'published' AND c.source = 'builder' AND c.points_to_open IS NOT NULL
    ORDER BY c.points_to_open, c.catalogue_position`;
  return rows.map((r) => ({ id: r.id as string, slug: r.slug as string, title: r.title as string, points: r.points_to_open as number, has: Boolean(r.has) }));
}

/** Opens a Deep Dive course for good with points. */
export async function openWithPoints(learner: string, courseSlug: unknown): Promise<Fail | { slug: string; title: string; points: number }> {
  const slug = String(courseSlug ?? "");
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return { error: "Choose a course." };
  const sql = db();
  const [course] = await sql`SELECT id, slug, title, points_to_open FROM courses
    WHERE slug = ${slug} AND kind = 'deep_dive' AND status = 'published' AND source = 'builder'`;
  if (!course) return { error: "That course isn't available." };
  const cost = course.points_to_open as number | null;
  if (!cost) return { error: "This course can't be opened with points." };
  const { total } = await myRewards(learner);
  return sql.begin(async (tx) => {
    await tx`INSERT INTO learners(id) VALUES(${learner}) ON CONFLICT DO NOTHING`;
    // One spend at a time for each learner, so points can't be spent twice.
    await tx`SELECT id FROM learners WHERE id = ${learner} FOR UPDATE`;
    const [owned] = await tx`SELECT 1 FROM course_entitlements WHERE learner_id = ${learner} AND (course_id = ${course.id} OR course_id IS NULL)
      AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now()) LIMIT 1`;
    if (owned) return { error: "You already have this course." };
    const left = total - (await spent(learner, tx as unknown as ReturnType<typeof db>));
    if (left < cost) return { error: `This course needs ${cost} points. You have ${Math.max(0, left)} to spend.` };
    const [spend] = await tx`INSERT INTO point_spends(learner_id, course_id, course_title, points) VALUES(${learner}, ${course.id}, ${course.title}, ${cost}) RETURNING id`;
    await tx`INSERT INTO course_entitlements(learner_id, course_id, source, reference) VALUES(${learner}, ${course.id}, 'points', ${`points:${spend.id}`})`;
    return { slug: course.slug as string, title: course.title as string, points: cost };
  });
}

/** Admins only: the points that open a Deep Dive course, or none. */
export function parsePointsToOpen(raw: unknown): Fail | { points: number | null } {
  const text = String(raw ?? "").trim();
  if (!text) return { points: null };
  const n = Number(text);
  if (!Number.isInteger(n) || n < 1 || n > 1_000_000) return { error: "Points to open must be a whole number from 1 to 1,000,000, or empty." };
  return { points: n };
}

/** What opening a Deep Dive course with points would cost this learner, or null if points can't open it. */
export async function pointsOffer(learner: string | null, courseId: string) {
  const [c] = await db()`SELECT points_to_open FROM courses WHERE id = ${courseId} AND kind = 'deep_dive'`;
  const cost = (c?.points_to_open as number | null) ?? null;
  if (!cost) return null;
  return { cost, balance: learner ? await pointsToSpend(learner) : 0 };
}
