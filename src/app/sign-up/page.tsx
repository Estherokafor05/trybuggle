import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { signUpWithEmailAction, signUpWithGoogleAction } from "@/app/actions/auth";
import { currentSession } from "@/auth";
import { INVITE_COOKIE, inviter } from "@/server/points";
import { AuthLayout } from "@/components/auth/AuthLayout";
import {
  FormMessage,
  GoogleIcon,
  primaryButton,
  secondaryButton,
  textLink,
  TextField,
} from "@/components/auth/fields";
import { authMessage } from "@/lib/auth-messages";
import { googleAuthConfigured } from "@/lib/auth-configured";
import { ORGANISATIONS_OPEN } from "@/lib/features";
import { safeReturnPath } from "@/lib/paths";

const ORG_START = "/organisations/new";

export const metadata: Metadata = {
  title: "Create my free account | Buggle Learn",
  description: "Create a free Buggle Learn account to start learning about AI.",
};

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const returnTo = safeReturnPath(params.callbackUrl);
  if (await currentSession()) redirect(returnTo);
  const error = authMessage(params.error);
  // Opened a friend's invite link: say who invited them.
  const invitedBy = await inviter((await cookies()).get(INVITE_COOKIE)?.value).catch(() => null);
  const query = `?callbackUrl=${encodeURIComponent(returnTo)}`;
  // "For my organisation" carries on to setting up the organisation after sign-up.
  const forOrg = ORGANISATIONS_OPEN && returnTo === ORG_START;
  const choice = (on: boolean) =>
    `flex min-h-11 flex-1 items-center justify-center rounded-full px-4 text-center text-sm font-semibold ${
      on ? "bg-navy text-white" : "text-navy hover:bg-lavender"
    }`;

  return (
    <AuthLayout
      returnTo={returnTo}
      eyebrow={forOrg ? "For organisations" : "Start learning"}
      title={forOrg ? "Create my account, then my organisation" : "Create my free account"}
      intro={
        forOrg
          ? "First your own account. Then you'll name your organisation, choose a plan and add your people."
          : `${invitedBy ? `${invitedBy.firstName} invited you to Buggle Learn. ` : ""}Your progress, knowledge check results and certificates are saved to your account, on any device.`
      }
    >
      {ORGANISATIONS_OPEN && (
        <nav aria-label="Who is this account for?" className="mt-6">
          <p className="mb-2 text-sm font-semibold text-ink">Who is this account for?</p>
          <ul className="flex gap-1 rounded-full border border-line bg-white p-1">
            <li className="flex flex-1">
              <Link href={forOrg ? "/sign-up" : `/sign-up${query}`} aria-current={forOrg ? undefined : "page"} className={choice(!forOrg)}>
                For myself
              </Link>
            </li>
            <li className="flex flex-1">
              <Link href={`/sign-up?callbackUrl=${encodeURIComponent(ORG_START)}`} aria-current={forOrg ? "page" : undefined} className={choice(forOrg)}>
                For my organisation
              </Link>
            </li>
          </ul>
          {forOrg && (
            <p className="mt-2 text-sm leading-relaxed text-muted">
              For a company, school or team. You&apos;ll be the owner, and can add managers later.{" "}
              <Link href="/organisations" className={textLink}>
                What organisations get
              </Link>
            </p>
          )}
        </nav>
      )}

      {error && <FormMessage tone="error">{error}</FormMessage>}

      <form action={signUpWithEmailAction} className="mt-7 grid gap-5">
        <input type="hidden" name="callbackUrl" value={returnTo} />
        <label className="flex min-h-11 cursor-pointer items-start gap-3 leading-relaxed text-ink">
          <input type="checkbox" name="age" value="15-plus" required className="mt-1 size-5 shrink-0 accent-brand" />
          I am 15 or over
        </label>
        <label className="-mt-2 flex min-h-11 cursor-pointer items-start gap-3 leading-relaxed text-ink">
          <input type="checkbox" name="newsletter" value="yes" className="mt-1 size-5 shrink-0 accent-brand" />
          <span>
            Send me the Buggle Learn newsletter
            <span className="block text-sm text-muted">Real AI stories, habits to stay safe, and Buggle Learn news. Stop any time.</span>
          </span>
        </label>
        {googleAuthConfigured && (
          <>
            <button type="submit" formAction={signUpWithGoogleAction} formNoValidate className={secondaryButton}>
              <GoogleIcon />
              Continue with Google
            </button>
            <p className="-mb-1 text-center text-sm text-muted">or use your email</p>
          </>
        )}
        <TextField id="name" label="Name" hint="This is the name on your certificates. You can change it later." autoComplete="name" maxLength={80} required />
        <TextField id="email" label="Email" type="email" autoComplete="email" required />
        <TextField id="password" label="Password" hint="At least 8 characters." type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        <TextField id="confirmPassword" label="Type your password again" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        <button type="submit" className={primaryButton}>
          Create my account
        </button>
        <p className="-mt-2 text-sm leading-relaxed text-muted">
          By creating an account, with Google or your email, you agree to our{" "}
          <Link href="/terms" className={textLink}>terms of use</Link>.
        </p>
      </form>

      <p className="mt-7 leading-relaxed text-ink">
        Already have an account?{" "}
        <Link href={`/sign-in${query}`} className={textLink}>
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
