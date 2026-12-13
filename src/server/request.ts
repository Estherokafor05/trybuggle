import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { currentSession } from "@/auth";
export async function learnerId() {
  return (await currentSession())?.user?.id ?? null;
}
/** The signed-in user, or a trip to sign in that comes back to `back`. */
export async function signedInUser(back: string) {
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(back)}`);
  return session.user;
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}
/** A JSON request body of at most `limit` characters (18,000 unless a route needs more). */
export async function smallJSON(request: Request, limit = 18000) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new Error("Invalid content type");
  if (Number(request.headers.get("content-length")) > limit)
    throw new Error("Too large");
  const text = await request.text();
  if (text.length > limit) throw new Error("Too large");
  return JSON.parse(text);
}
/** Vercel Cron sends "Authorization: Bearer <CRON_SECRET>". */
export function cronAuthorised(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
export const privateHeaders = { "Cache-Control": "private, no-store" };
