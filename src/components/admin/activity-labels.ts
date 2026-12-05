// Plain words for the admin activity log, shared by the Activity page and its download.
import type { ActivityEntry } from "@/server/admin";

const labels: Record<string, string> = {
  "signin.succeeded": "Signed in",
  "signin.failed": "Failed sign-in: wrong email or password",
  "signin.code_failed": "Failed sign-in: wrong code",
  "signin.not_set_up": "Tried to sign in before finishing set-up",
  signout: "Signed out",
  "admin.setup_wrong_key": "Tried first-admin set-up with a wrong key",
  "admin.first_set_up": "Created the first admin account",
  "admin.account_deleted": "Admin account deleted",
  "admin.summary_on": "Turned the weekly summary on",
  "admin.summary_off": "Turned the weekly summary off",
  "builder.section_added": "Added a chapter in the builder",
  "builder.section_renamed": "Renamed a chapter in the builder",
  "builder.section_deleted": "Deleted a chapter in the builder",
  "builder.section_moved": "Moved a chapter in the builder",
  "builder.lesson_added": "Added a lesson in the builder",
  "builder.lesson_saved": "Saved a lesson in the builder",
  "builder.lesson_moved": "Moved a lesson in the builder",
  "builder.lesson_deleted": "Deleted a lesson in the builder",
  "builder.block_added": "Added a block to a lesson",
  "builder.block_saved": "Saved a block in a lesson",
  "builder.block_moved": "Moved a block in a lesson",
  "builder.block_deleted": "Deleted a block from a lesson",
  "builder.check_removed": "Removed a lesson's knowledge check",
  "activity.downloaded": "Downloaded the activity log",
  "admin.joined": "Joined the admin team",
  "admin.two_factor_on": "Set up their authenticator app",
  "admin.invited": "Invited an admin",
  "admin.invite_cancelled": "Cancelled an invite",
  "admin.removed": "Removed an admin",
  "check.settings_changed": "Changed check settings",
  "learner.extra_try": "Gave a learner one more try",
  "certificate.withdrawn": "Withdrew a certificate",
  "certificate.restored": "Restored a certificate",
  "forum.hidden": "Hid a forum post",
  "forum.shown": "Showed a forum post again",
  "forum.report_kept": "Kept a reported forum post",
  "forum.pinned": "Pinned a forum conversation",
  "forum.unpinned": "Unpinned a forum conversation",
  "forum.closed": "Closed a forum conversation",
  "forum.reopened": "Reopened a forum conversation",
  "forum.section_added": "Added a forum section",
  "forum.section_changed": "Changed a forum section",
  "plan.changed": "Changed an organisation plan's price",
  "check.questions_changed": "Edited a check's questions",
  "builder.course_created": "Created a course in the builder",
  "builder.course_saved": "Saved a builder course",
  "builder.course_deleted": "Deleted a builder course",
  "builder.course_type": "Changed a course's type",
  "builder.check_saved": "Saved a builder knowledge check",
  "pricing.learner_prices": "Changed learner prices",
  "pricing.offers": "Changed the launch offer or sale",
  "pricing.code_saved": "Saved a discount code",
  "pricing.code_on": "Switched a discount code on",
  "pricing.code_off": "Switched a discount code off",
  "learner.access_given": "Gave a learner Deep Dive access",
  "learner.access_ended": "Ended a learner's Deep Dive access",
  "learner.photo": "Removed a learner's photo",
  "learner.hide": "Hid a learner from leaderboards",
  "learner.show": "Showed a learner on leaderboards",
  "learner.sign-out": "Signed a learner out everywhere",
  "learner.confirm-email": "Confirmed a learner's email",
  "organisation.plan": "Gave or ended an organisation's plan",
  "support.reply": "Replied to a support request",
  "support.reply-close": "Replied to and solved a support request",
  "support.note": "Added an internal note to a support request",
  "support.update": "Changed a support request",
  "organisation.rename": "Renamed an organisation",
  "organisation.remove": "Removed an organisation member",
  "organisation.role": "Changed an organisation member's role",
};

export const actionLabel = (action: string) => labels[action] ?? action;
export const FAILED_ACTIONS = new Set(["signin.failed", "signin.code_failed", "signin.not_set_up", "admin.setup_wrong_key"]);
const countryName = (code: string | null) => {
  if (!code) return null;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
};

/** "Lagos, Nigeria", or "Nigeria", or null. */
export function place(e: Pick<ActivityEntry, "city" | "country">) {
  return [e.city, countryName(e.country)].filter(Boolean).join(", ") || null;
}

export function summary(details: Record<string, unknown>) {
  const after = details.after as { passPercent?: number; maxAttempts?: number | null; shuffle?: boolean } | undefined;
  if (after)
    return `Pass ${after.passPercent}%, ${after.maxAttempts == null ? "unlimited tries" : `${after.maxAttempts} tries`}${after.shuffle ? ", shuffled" : ""}`;
  // Internal codes (e.g. INVALID_EMAIL_OR_PASSWORD) add nothing to the label.
  if (typeof details.reason === "string" && !/^[A-Z_]+$/.test(details.reason)) return `Reason: ${details.reason}`;
  if (typeof details.check === "string") return `Check: ${details.check}`;
  if (typeof details.method === "string") return `With: ${details.method}`;
  if (typeof details.title === "string") return `"${details.title}"`;
  if (details.by === "database") return "Recorded by the database (not through the website)";
  return "";
}
