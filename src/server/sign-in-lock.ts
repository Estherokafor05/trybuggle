// Pauses email sign-in for one email after too many wrong passwords in a row,
// so a password can't be guessed slowly. Works per email (not per device), and
// for any email typed, so being locked never shows whether an account exists.
import { db } from "./database";

export const LOCK_AFTER = 5;
export const LOCK_MINUTES = 15;

const key = (email: string) => email.trim().toLowerCase();

/** True while this email is paused. */
export async function isLocked(email: string) {
  if (!email) return false;
  const [row] = await db()`SELECT 1 FROM auth_sign_in_lock WHERE email = ${key(email)} AND locked_until > now()`;
  return Boolean(row);
}

/** Counts a wrong password. Failures older than the window start a new count. */
export async function recordFailure(email: string) {
  if (!email) return;
  await db()`
    INSERT INTO auth_sign_in_lock (email, failures, first_failure_at) VALUES (${key(email)}, 1, now())
    ON CONFLICT (email) DO UPDATE SET
      failures = CASE WHEN auth_sign_in_lock.first_failure_at < now() - make_interval(mins => ${LOCK_MINUTES})
                      OR auth_sign_in_lock.locked_until IS NOT NULL THEN 1 ELSE auth_sign_in_lock.failures + 1 END,
      first_failure_at = CASE WHEN auth_sign_in_lock.first_failure_at < now() - make_interval(mins => ${LOCK_MINUTES})
                              OR auth_sign_in_lock.locked_until IS NOT NULL THEN now() ELSE auth_sign_in_lock.first_failure_at END,
      locked_until = NULL`;
  await db()`
    UPDATE auth_sign_in_lock SET locked_until = now() + make_interval(mins => ${LOCK_MINUTES})
    WHERE email = ${key(email)} AND failures >= ${LOCK_AFTER}`;
}

/** A successful sign-in or a password reset clears the count. */
export async function clearLock(email: string) {
  if (!email) return;
  await db()`DELETE FROM auth_sign_in_lock WHERE email = ${key(email)}`;
}
