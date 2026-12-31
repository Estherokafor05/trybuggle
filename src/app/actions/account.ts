"use server";
// Settings: name, password, linked sign-in methods, and deleting the account.
import { APIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth, currentSession } from "@/auth";
import { deleteLearnerData } from "@/server/accounts";
import { track } from "@/server/activity";
import { forgetGuest } from "@/server/guest";
import { cancelSubscriptionsFor } from "@/server/learner-payments";
import { db } from "@/server/database";
import { deleteEmptyOrganisations, soleOwnerOf } from "@/server/organisations";
import { isLocale, LOCALE_COOKIE } from "@/i18n/locales";
import { removePhoto, savePhoto } from "@/server/profile-photos";
import { setLeaderboardHidden } from "@/server/rewards";
import { setReminders } from "@/server/reminders";
import { forgetSubscriber, subscribeLearner, unsubscribeLearner } from "@/server/newsletter";

async function requireSession() {
  const session = await currentSession();
  if (!session) redirect("/sign-in?callbackUrl=%2Faccount");
  return session;
}

/** Back to Settings, with the message shown in the section that changed. */
function done(section: string, extra: Record<string, string>): never {
  // The address may be the same as last time, so refresh the page first.
  revalidatePath("/account");
  redirect(`/account?${new URLSearchParams({ ...extra, s: section }).toString()}#${section}`);
}

function errorCode(error: unknown) {
  if (error instanceof APIError) return (error.body as { code?: string } | undefined)?.code ?? "UNKNOWN";
  return "UNKNOWN";
}

export async function updateNameAction(formData: FormData) {
  const session = await requireSession();
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  if (!name) done("profile", { error: "MISSING_FIELDS" });
  try {
    await auth.api.updateUser({ body: { name }, headers: await headers() });
  } catch (error) {
    done("profile", { error: errorCode(error) });
  }
  await track("profile.name_changed", { user: session.user.id, details: { from: session.user.name, to: name } });
  done("profile", { notice: "NAME_SAVED" });
}

export async function changePasswordAction(formData: FormData) {
  const session = await requireSession();
  const currentPassword = formData.get("currentPassword");
  const newPassword = formData.get("newPassword");
  if (typeof newPassword !== "string" || !newPassword) done("sign-in", { error: "MISSING_FIELDS" });
  if (newPassword !== formData.get("confirmPassword")) done("sign-in", { error: "PASSWORDS_DIFFER" });
  try {
    if (typeof currentPassword === "string" && currentPassword)
      await auth.api.changePassword({
        body: { currentPassword, newPassword: newPassword as string, revokeOtherSessions: true },
        headers: await headers(),
      });
    // Accounts made with Google have no password yet; this adds one.
    else await auth.api.setPassword({ body: { newPassword: newPassword as string }, headers: await headers() });
  } catch (error) {
    await track("password.change_failed", { user: session.user.id, details: { reason: errorCode(error) } });
    done("sign-in", { error: errorCode(error) });
  }
  await track(typeof currentPassword === "string" && currentPassword ? "password.changed" : "password.added", { user: session.user.id });
  done("sign-in", { notice: "PASSWORD_SAVED" });
}

export async function linkGoogleAction() {
  await requireSession();
  let url: string | undefined;
  try {
    const result = await auth.api.linkSocialAccount({
      body: {
        provider: "google",
        callbackURL: "/account?notice=GOOGLE_LINKED&s=sign-in#sign-in",
        errorCallbackURL: "/account?s=sign-in#sign-in",
        disableRedirect: true,
      },
      headers: await headers(),
    });
    url = result.url;
  } catch (error) {
    done("sign-in", { error: errorCode(error) });
  }
  if (!url) done("sign-in", { error: "GOOGLE_UNAVAILABLE" });
  redirect(url as string);
}

export async function unlinkAction(formData: FormData) {
  const session = await requireSession();
  const accountId = String(formData.get("accountId") ?? "");
  try {
    // Better Auth refuses to remove the last way to sign in.
    await auth.api.unlinkAccount({ body: { accountId }, headers: await headers() });
  } catch (error) {
    done("sign-in", { error: errorCode(error) });
  }
  await track("google.unlinked", { user: session.user.id });
  done("sign-in", { notice: "UNLINKED" });
}

/** Deletes the signed-in learner's account and everything stored for it, then signs them out. */
export async function deleteAccountAction(formData: FormData) {
  const session = await requireSession();
  if (formData.get("confirm") !== "yes") redirect("/account?confirm=required#delete");
  const learner = session.user.id;
  // An organisation with a plan or other members needs its owner.
  if ((await soleOwnerOf(learner)).length) redirect("/account?confirm=owner#delete");
  // Stop any subscription first, so a deleted account is never charged again.
  if (!(await cancelSubscriptionsFor(learner))) redirect("/account?confirm=billing#delete");
  await deleteEmptyOrganisations(learner);
  await track("account.deleted", { user: learner });
  // Off the mailing list too: our record and the contact at Resend.
  await forgetSubscriber(learner, session.user.email).catch((error) => console.error("Could not remove the newsletter subscriber", error));
  await deleteLearnerData(learner);
  const { internalAdapter } = await auth.$context;
  await internalAdapter.deleteUserSessions(learner);
  await internalAdapter.deleteAccounts(learner);
  await internalAdapter.deleteUser(learner);
  await forgetGuest();
  redirect("/account/deleted");
}

/** Saves the learner's language: on this device straight away, and on their account. */
export async function setLanguageAction(formData: FormData) {
  const session = await currentSession();
  if (!session?.user?.id) redirect("/sign-in?callbackUrl=%2Faccount");
  const locale = formData.get("locale");
  if (!isLocale(locale)) done("language", { error: "LANGUAGE" });
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  await db()`INSERT INTO learners(id) VALUES(${session.user.id}) ON CONFLICT DO NOTHING`;
  await db()`INSERT INTO learner_preferences(learner_id, locale) VALUES(${session.user.id}, ${locale})
    ON CONFLICT (learner_id) DO UPDATE SET locale = EXCLUDED.locale, updated_at = now()`;
  await track("settings.language", { user: session.user.id, details: { language: locale } });
  done("language", { notice: "LANGUAGE_SAVED" });
}

/** Saves a new profile photo. The browser has already made it a small square. */
export async function savePhotoAction(formData: FormData) {
  const session = await requireSession();
  const saved = await savePhoto(session.user.id, formData.get("photo"));
  if ("error" in saved) done("profile", { error: saved.error });
  try {
    await auth.api.updateUser({ body: { image: saved.image }, headers: await headers() });
  } catch (error) {
    done("profile", { error: errorCode(error) });
  }
  await track("profile.photo_added", { user: session.user.id });
  done("profile", { notice: "PHOTO_SAVED" });
}

export async function removePhotoAction() {
  const session = await requireSession();
  await removePhoto(session.user.id);
  try {
    await auth.api.updateUser({ body: { image: null }, headers: await headers() });
  } catch (error) {
    done("profile", { error: errorCode(error) });
  }
  await track("profile.photo_removed", { user: session.user.id });
  done("profile", { notice: "PHOTO_REMOVED" });
}

/** Whether the learner appears on leaderboards. They earn points either way. */
export async function setRemindersAction(formData: FormData) {
  const session = await requireSession();
  const on = formData.get("reminders") === "on";
  await setReminders(session.user.id, on);
  await track(on ? "settings.reminders_on" : "settings.reminders_off", { user: session.user.id });
  done("emails", { notice: on ? "REMINDERS_ON" : "REMINDERS_OFF" });
}

/** The newsletter switch in Settings: on subscribes with the account email, off stops it. */
export async function setNewsletterAction(formData: FormData) {
  const session = await requireSession();
  const on = formData.get("newsletter") === "on";
  if (on) await subscribeLearner(session.user.id, "account");
  else await unsubscribeLearner(session.user.id);
  await track(on ? "newsletter.subscribed" : "newsletter.unsubscribed", { user: session.user.id, details: { source: "account" } });
  done("emails", { notice: on ? "NEWSLETTER_ON" : "NEWSLETTER_OFF" });
}

export async function setLeaderboardAction(formData: FormData) {
  const session = await requireSession();
  await setLeaderboardHidden(session.user.id, formData.get("show") !== "on");
  await track(formData.get("show") === "on" ? "settings.leaderboard_shown" : "settings.leaderboard_hidden", { user: session.user.id });
  done("profile", { notice: formData.get("show") === "on" ? "LEADERBOARD_SHOWN" : "LEADERBOARD_HIDDEN" });
}
