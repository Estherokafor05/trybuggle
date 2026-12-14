// Learning needs an account (FRD Version 2). Guests can no longer take lessons
// or assessments, but anyone who earned results as a guest before keeps them:
// they move into the account on sign-in (see the session hook in src/auth.ts).
import { cookies } from "next/headers";
import { currentSession } from "@/auth";
import { CLEAR_DEVICE_COOKIE } from "@/lib/device";
import { GUEST_COOKIE, guestIdFromValue } from "./guest-cookie";

export { GUEST_COOKIE, guestIdFromCookieHeader } from "./guest-cookie";

/** The guest learner ID from the cookie, if any. Safe to call while rendering. */
export async function guestId() {
  return guestIdFromValue((await cookies()).get(GUEST_COOKIE)?.value);
}

/** Who is taking an assessment, for Route Handlers. Learning needs an account. */
export async function assessmentLearner() {
  const session = await currentSession();
  return session ? { id: session.user.id, signedIn: true } : null;
}

/**
 * Forget the guest on this device, for example after signing out, and ask the
 * browser to clear anything it kept for the learner (see src/lib/device.ts).
 */
export async function forgetGuest() {
  const jar = await cookies();
  jar.delete(GUEST_COOKIE);
  jar.set(CLEAR_DEVICE_COOKIE, "1", { path: "/", maxAge: 600, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
}
