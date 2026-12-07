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
  "essentials.lesson_opened_in_builder": "Opened an Essentials lesson in the builder",
  "essentials.lesson_shown": "Showed an Essentials lesson to learners",
  "essentials.lesson_hidden": "Hid an Essentials lesson from learners",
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

// ---------------------------------------------------------------------------
// Learners and organisations (the activity table)

const peopleLabels: Record<string, string> = {
  signin: "Signed in",
  "signin.failed": "Failed sign-in",
  signout: "Signed out",
  "signup.failed": "Sign-up didn't go through",
  "account.created": "Created an account",
  "account.deleted": "Deleted their account",
  "email.confirmation_resent": "Asked for the confirmation email again",
  "password.reset_requested": "Asked to reset their password",
  "password.reset": "Reset their password",
  "password.reset_failed": "Password reset didn't go through",
  "password.changed": "Changed their password",
  "password.added": "Added a password",
  "password.change_failed": "Password change didn't go through",
  "google.linked": "Linked a Google account",
  "google.unlinked": "Unlinked a Google account",
  "profile.name_changed": "Changed their name",
  "profile.photo_added": "Added a profile photo",
  "profile.photo_removed": "Removed their profile photo",
  "settings.language": "Changed their language",
  "settings.reminders_on": "Turned reminder emails on",
  "settings.reminders_off": "Turned reminder emails off",
  "settings.leaderboard_shown": "Chose to show on leaderboards",
  "settings.leaderboard_hidden": "Chose to hide from leaderboards",
  "lesson.opened": "Opened a lesson",
  "lesson.completed": "Finished a lesson",
  "check.passed": "Passed a check",
  "check.failed": "Didn't pass a check",
  "certificate.earned": "Earned a certificate",
  "certificate.renamed": "Changed the name on a certificate",
  "feedback.rating": "Rated a lesson",
  "feedback.comment": "Left a comment on a lesson",
  "forum.thread_started": "Started a forum conversation",
  "forum.replied": "Replied in the forum",
  "forum.edited": "Edited a forum post",
  "forum.deleted": "Deleted a forum post",
  "forum.helpful": "Marked a forum post helpful",
  "forum.answer_accepted": "Accepted an answer in the forum",
  "forum.reported": "Reported a forum post",
  "support.request_sent": "Sent a support request",
  "support.replied": "Replied to a support request",
  "support.closed": "Closed a support request",
  "purchase.checkout_started": "Went to checkout",
  "purchase.paid": "Paid",
  "purchase.test": "Unlocked with a test purchase",
  "purchase.test_ended": "Ended test purchases",
  "refund.requested": "Asked for a refund",
  "refund.gift": "Refunded an unused gift",
  "gift.checkout_started": "Went to checkout for a gift",
  "gift.redeemed": "Used a gift code",
  "gift.redeem_failed": "Gift code didn't work",
  "org.created": "Created an organisation",
  "org.invite_sent": "Invited someone",
  "org.invite_cancelled": "Cancelled an invite",
  "org.join_link_made": "Made a join link",
  "org.join_link_stopped": "Stopped the join link",
  "org.joined": "Joined an organisation",
  "org.join_failed": "Couldn't join an organisation",
  "org.left": "Left an organisation",
  "org.member_role": "Changed a member's role",
  "org.member_removed": "Removed a member",
  "org.settings_saved": "Changed organisation settings",
  "org.plan_test": "Switched on a test plan",
  "org.plan_checkout_started": "Went to checkout for a plan",
  "org.plan_paid": "Paid for a plan",
  "org.plan_places": "Changed the number of places",
  "org.billing_opened": "Opened billing",
  "org.places_checkout_started": "Went to checkout for course places",
  "org.places_given": "Gave a course place to a member",
  "org.places_refunded": "Refunded course places",
};

export const peopleLabel = (action: string) => peopleLabels[action] ?? action;
export const PEOPLE_FAILED = new Set(["signin.failed", "signup.failed", "password.reset_failed", "password.change_failed", "gift.redeem_failed", "org.join_failed", "check.failed"]);

const REASONS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "wrong email or password",
  EMAIL_NOT_VERIFIED: "email not confirmed yet",
  USER_ALREADY_EXISTS: "email already has an account",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email already has an account",
  INVALID_TOKEN: "link expired or already used",
  INVALID_PASSWORD: "wrong current password",
  PASSWORD_TOO_SHORT: "password too short",
};

/** One line of extra detail for a learner or organisation entry. */
export function peopleSummary(details: Record<string, unknown>) {
  const parts: string[] = [];
  const str = (k: string) => (typeof details[k] === "string" && details[k] ? (details[k] as string) : null);
  if (str("title")) parts.push(`"${str("title")}"`);
  if (str("score")) parts.push(`score ${str("score")}`);
  if (str("course") && !str("title")) parts.push(`course: ${str("course")}`);
  if (str("method")) parts.push(`with ${str("method")}`);
  if (str("reason")) parts.push(REASONS[str("reason")!] ?? (/^[A-Z_]+$/.test(str("reason")!) ? str("reason")!.toLowerCase().replaceAll("_", " ") : str("reason")!));
  if (str("from") && str("to")) parts.push(`"${str("from")}" → "${str("to")}"`);
  if (str("name") && str("from") && !str("to")) parts.push(`name: "${str("from")}" → "${str("name")}"`);
  else if (str("name") && !str("from")) parts.push(`name: "${str("name")}"`);
  if (str("role")) parts.push(`role: ${str("role")}`);
  if (str("plan")) parts.push(`plan: ${str("plan")}`);
  if (str("seats")) parts.push(`${str("seats")} places`);
  if (str("places")) parts.push(`${str("places")} places`);
  if (str("amount")) parts.push(str("amount")!);
  if (str("what")) parts.push(str("what")!);
  if (str("language")) parts.push(str("language")!);
  if (typeof details.helpful === "boolean") parts.push(details.helpful ? "helpful" : "not helpful");
  if (str("logo") && str("logo") !== "unchanged") parts.push(`logo ${str("logo")}`);
  if (str("by")) parts.push(`recorded by ${str("by")}`);
  return parts.join(" · ");
}
