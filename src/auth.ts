// Sign-in for learners, using Better Auth: email and password, plus Google.
// Accounts are stored in the auth_* tables (migrations/006_better_auth.sql).
// Other sign-in methods are linked from Settings; accounts are never merged
// automatically because two emails match.
import { AUTH_HOSTS, fallbackOrigin, originFor } from "@/lib/site-hosts";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { after } from "next/server";
import { Pool } from "pg";
import { cache } from "react";
import { googleAuthConfigured } from "@/lib/auth-configured";
import { sendAccountEmail } from "@/server/email";
import { GUEST_COOKIE, guestIdFromCookieHeader } from "@/server/guest";
import { INVITE_COOKIE, recordInvite } from "@/server/points";
import { touchLastSeen, track } from "@/server/activity";
import { legacyGoogleLearnerId, moveLearnerData, type Sql } from "@/server/identity";
import { origin } from "@/server/request-origin";
import { clearLock, isLocked, recordFailure } from "@/server/sign-in-lock";
import { NEWSLETTER_COOKIE } from "@/server/newsletter-optin";
import { onEmailVerified, subscribeLearner } from "@/server/newsletter";

/** How someone signed in, in plain words, from the Better Auth endpoint that ran. */
function signInMethod(path: string | undefined) {
  if (!path) return "Unknown";
  if (path.includes("callback") || path.includes("social")) return "Google";
  if (path.includes("verify-email")) return "Email confirmation link";
  if (path.includes("sign-in/email")) return "Email and password";
  if (path.includes("sign-up")) return "Sign-up";
  if (path.includes("reset-password")) return "Password reset";
  return path.slice(0, 40);
}

let pool: Pool | undefined;
function database() {
  return (pool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  }));
}

/** Runs `work` in one transaction on the auth database pool. */
async function inTransaction(work: (sql: Sql) => Promise<void>) {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    await work({ query: (text, params) => client.query(text, params as unknown[]) });
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

/** Brings over progress from the old Google sign-in for every Google account this user has. */
async function adoptLegacyGoogleProgress(userId: string, googleAccountIds: string[]) {
  if (!googleAccountIds.length) return;
  await inTransaction(async (sql) => {
    for (const googleId of googleAccountIds)
      await moveLearnerData(sql, legacyGoogleLearnerId(googleId), userId);
  });
}

/** One cookie's value from a Cookie header. */
function cookieValue(header: string | null | undefined, name: string) {
  for (const part of (header ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

export const auth = betterAuth({
  appName: "Buggle Learn",
  database: database(),
  // The live domain and the *.vercel.app test sites; links in emails use the address the learner is on.
  baseURL: {
    allowedHosts: AUTH_HOSTS,
    fallback: fallbackOrigin(),
  },
  user: { modelName: "auth_user" },
  session: {
    modelName: "auth_session",
    // Learners stay signed in while they use Buggle Learn, and are signed out
    // after 7 days without using it. The sign-in is renewed at most once a day.
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  account: {
    modelName: "auth_account",
    accountLinking: {
      enabled: true,
      // Never join accounts on sign-in just because the emails match.
      disableImplicitLinking: true,
      // Learners may link a Google account whose email differs from their Buggle Learn email.
      allowDifferentEmails: true,
    },
  },
  verification: { modelName: "auth_verification" },
  // AUTH_RATE_LIMIT=off is only for local browser tests, which sign in many times a minute.
  rateLimit: {
    enabled: process.env.AUTH_RATE_LIMIT !== "off",
    storage: "database",
    modelName: "auth_rate_limit",
    // At most 10 email sign-ins per 5 minutes from one address. Kept loose because
    // many people can share one mobile network address.
    customRules: { "/sign-in/email": { window: 300, max: 10 } },
  },
  // Wrong-password lockout per email (src/server/sign-in-lock.ts). Also applies to
  // direct calls to the sign-in address, not only the form.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email" || process.env.AUTH_RATE_LIMIT === "off") return;
      const email = typeof ctx.body?.email === "string" ? ctx.body.email : "";
      if (await isLocked(email)) {
        throw new APIError("TOO_MANY_REQUESTS", {
          code: "ACCOUNT_LOCKED",
          message: "Too many wrong passwords. Wait 15 minutes, or reset your password.",
        });
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-in/email" || process.env.AUTH_RATE_LIMIT === "off") return;
      const email = typeof ctx.body?.email === "string" ? ctx.body.email : "";
      const returned = ctx.context.returned;
      if (returned instanceof APIError) {
        if ((returned.body as { code?: string } | undefined)?.code === "INVALID_EMAIL_OR_PASSWORD") await recordFailure(email);
      } else {
        await clearLock(email);
      }
    }),
  },
  // Vercel replaces x-forwarded-for with the visitor's real address, so limits count per visitor.
  advanced: { ipAddress: { ipAddressHeaders: ["x-forwarded-for"] } },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    async sendResetPassword({ user, url }) {
      await sendAccountEmail({
        to: user.email,
        subject: "Reset your Buggle Learn password",
        heading: "Reset your password",
        message: "Someone asked to reset the password for your Buggle Learn account. The link works for one hour.",
        action: { label: "Choose a new password", url },
      });
    },
    // Sign-up with an email that already has an account answers like a new
    // sign-up (so nobody can find out who has an account) and creates nothing.
    // The real owner gets this note instead.
    async onExistingUserSignUp({ user }, request) {
      const site = originFor(request ? new URL(request.url).host : null);
      await sendAccountEmail({
        to: user.email,
        subject: "Someone tried to sign up with your email",
        heading: "You already have an account",
        message:
          "Someone just tried to create a Buggle Learn account with this email address. If it was you, log in instead, or reset your password if you've forgotten it. If it wasn't you, you can ignore this email: nothing has changed on your account.",
        action: { label: "Log in to Buggle Learn", url: `${site}/sign-in` },
      });
    },
    // A new password lifts any wrong-password pause.
    async onPasswordReset({ user }) {
      await clearLock(user.email);
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    // Ticked the newsletter box at sign-up: add them to the mailing list now their email is real.
    async afterEmailVerification(user) {
      await onEmailVerified(user.id).catch((error) => console.error("Newsletter after verification failed", error));
    },
    async sendVerificationEmail({ user, url }) {
      await sendAccountEmail({
        to: user.email,
        subject: "Confirm your email for Buggle Learn",
        heading: "Confirm your email",
        message: `Hi ${user.name || "there"}, confirm your email address to start learning with Buggle Learn.`,
        action: { label: "Confirm my email", url },
      });
    },
  },
  socialProviders: googleAuthConfigured
    ? {
        google: {
          clientId: process.env.AUTH_GOOGLE_ID as string,
          clientSecret: process.env.AUTH_GOOGLE_SECRET as string,
          prompt: "select_account",
          // Google creates accounts only from the sign-up page, after the age check.
          disableImplicitSignUp: true,
        },
      }
    : {},
  databaseHooks: {
    user: {
      create: {
        // Every account is also a learner, so saved progress has somewhere to go.
        async after(user, context) {
          await inTransaction((sql) =>
            sql.query("INSERT INTO learners(id) VALUES($1) ON CONFLICT DO NOTHING", [user.id]).then(() => undefined),
          );
          await track("account.created", { user: user.id, details: { method: signInMethod(context?.path) } });
          // Ticked the newsletter box, then continued with Google: this new account said yes.
          const cookieHeader = context?.request?.headers.get("cookie") ?? context?.headers?.get("cookie");
          if (cookieValue(cookieHeader, NEWSLETTER_COOKIE) === "yes") {
            await subscribeLearner(user.id, "signup")
              .then(() => track("newsletter.subscribed", { user: user.id, details: { source: "signup" } }))
              .catch((error) => console.error("Could not record the newsletter choice", error));
            context?.setCookie(NEWSLETTER_COOKIE, "", { path: "/", maxAge: 0 });
          }
          // Signed up through a friend's invite link: remember who invited them.
          const invite = cookieValue(context?.request?.headers.get("cookie") ?? context?.headers?.get("cookie"), INVITE_COOKIE);
          if (invite) {
            const invited = await recordInvite(user.id, invite).catch((error) => {
              console.error("Could not record the invite", error);
              return false;
            });
            if (invited) await track("invite.joined", { user: user.id });
            context?.setCookie(INVITE_COOKIE, "", { path: "/", maxAge: 0 });
          }
        },
      },
    },
    account: {
      create: {
        // Linking or signing up with Google brings over progress from the old sign-in.
        async after(account, context) {
          // A Google account linked from Settings (sign-up with Google is logged as account.created).
          if (account.providerId === "google" && context?.path?.includes("callback") && !context.path.includes("sign-up"))
            await track("google.linked", { user: account.userId });
          if (account.providerId === "google")
            await adoptLegacyGoogleProgress(account.userId, [account.accountId]).catch((error) =>
              console.error("Could not bring over earlier progress", error),
            );
        },
      },
    },
    session: {
      create: {
        async after(session, context) {
          await track("signin", { user: session.userId, details: { method: signInMethod(context?.path) } });
          const accounts = (await context?.context.internalAdapter.findAccounts(session.userId)) ?? [];
          await adoptLegacyGoogleProgress(
            session.userId,
            accounts.filter((a) => a.providerId === "google").map((a) => a.accountId),
          ).catch((error) => console.error("Could not bring over earlier progress", error));
          // Results earned as a guest on this device move into the account.
          const guest = guestIdFromCookieHeader(context?.request?.headers.get("cookie") ?? context?.headers?.get("cookie"));
          if (guest) {
            await inTransaction((sql) => moveLearnerData(sql, guest, session.userId)).catch((error) =>
              console.error("Could not bring over guest results", error),
            );
            context?.setCookie(GUEST_COOKIE, "", { path: "/", maxAge: 0 });
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type LearnerSession = { user: { id: string; name: string; email: string; emailVerified: boolean; image: string | null } };

/** The signed-in learner for this request, or null. Cached per request. */
export const currentSession = cache(async (): Promise<LearnerSession | null> => {
  // Read the request first, so pages that check the session are always rendered per visitor.
  const requestHeaders = await headers();
  if (!process.env.DATABASE_URL) return null;
  // Pages can't renew the sign-in cookie, so they leave renewing to the browser
  // (src/components/KeepSignedIn.tsx), which keeps the cookie and the database in step.
  const session = await auth.api.getSession({ headers: requestHeaders, query: { disableRefresh: true } }).catch(() => null);
  if (!session?.user) return null;
  const { id, name, email, emailVerified, image } = session.user;
  // When and where this learner was last seen; written after the page is sent.
  const where = await origin();
  try {
    after(() => touchLastSeen(id, where));
  } catch {
    // Not inside a request.
  }
  return { user: { id, name, email, emailVerified, image: image ?? null } };
});
