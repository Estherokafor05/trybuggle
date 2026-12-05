import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { learnerFromToken, setReminders } from "@/server/reminders";

export const metadata: Metadata = { title: "Reminder emails | Buggle Learn", robots: { index: false, follow: false } };

// A button rather than stopping on page load, so email scanners that open
// links can't turn reminders off by accident.
async function stopAction(form: FormData) {
  "use server";
  const token = String(form.get("t") ?? "");
  const learner = learnerFromToken(token);
  if (!learner) redirect("/email/unsubscribe?bad=1");
  await setReminders(learner, false);
  redirect(`/email/unsubscribe?done=1`);
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string; done?: string; bad?: string }> }) {
  const { t, done, bad } = await searchParams;
  const valid = Boolean(learnerFromToken(t));
  const link = "font-semibold text-navy underline underline-offset-4";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[640px] px-4 py-10 sm:px-6 sm:py-14">
        <section className="rounded-[2rem] bg-hero-lavender p-6 sm:p-9">
          {done ? (
            <>
              <h1 className="text-3xl font-bold">Reminder emails are off</h1>
              <p className="mt-3 leading-relaxed text-ink">
                We won&apos;t send you any more reminders. You&apos;ll still get emails you need, such as password resets and replies to your
                support requests. You can turn reminders back on any time in{" "}
                <Link href="/account#emails" className={link}>
                  your settings
                </Link>
                .
              </p>
            </>
          ) : valid && !bad ? (
            <>
              <h1 className="text-3xl font-bold">Stop reminder emails?</h1>
              <p className="mt-3 leading-relaxed text-ink">
                We send a short reminder at most every two weeks when you&apos;ve stopped partway through a course. You&apos;ll still get emails you
                need, such as password resets.
              </p>
              <form action={stopAction} className="mt-6">
                <input type="hidden" name="t" value={t} />
                <button type="submit" className="inline-flex min-h-11 items-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep">
                  Stop reminder emails
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold">This link isn&apos;t working</h1>
              <p className="mt-3 leading-relaxed text-ink">
                It may have been copied only partly. You can turn reminder emails off in{" "}
                <Link href="/account#emails" className={link}>
                  your settings
                </Link>{" "}
                instead.
              </p>
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
