import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentSession } from "@/auth";
import { Buggle } from "@/components/Buggle";
import { Sparkles } from "@/components/Sparkles";
import { LockIcon } from "@/components/LockIcon";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { GateNotice, UnlockPanel } from "@/components/deep-dive/Unlock";
import { POINTS_COURSES_OPEN } from "@/lib/features";
import { pointsOffer } from "@/server/points";
import { courseForLearner } from "@/server/builder-learn";
import { canTestPurchase } from "@/server/deep-dive";
import { buyOptions } from "@/server/learner-payments";
import { stripeConfigured } from "@/server/payments";

type Props = { params: Promise<{ course: string }>; searchParams: Promise<{ notice?: string; error?: string; checkout?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { course } = await params;
  const session = await currentSession();
  const c = await courseForLearner(course, session?.user?.id ?? null).catch(() => null);
  return { title: c && !("signInNeeded" in c) ? `${c.title} | Buggle Learn` : "Course | Buggle Learn" };
}

const NOTICES: Record<string, string> = {
  "test-unlocked": "Test purchase done: no payment was taken. Every chapter is open.",
  "test-ended": "Test purchase undone. The paid chapters are locked again.",
  "gift-redeemed": "🎁 Your gift is open: this course is yours to keep.",
  "opened-with-points": "⭐ Opened with your points: this course is yours to keep.",
};

export default async function LearnCoursePage({ params, searchParams }: Props) {
  const [{ course: slug }, { notice, error, checkout }] = await Promise.all([params, searchParams]);
  const session = await currentSession();
  const course = await courseForLearner(slug, session?.user?.id ?? null);
  if (!course) notFound();
  if ("signInNeeded" in course) redirect(`/sign-in?callbackUrl=${encodeURIComponent(`/learn/${slug}`)}`);
  const next = course.lessons.find((l) => l.state === "open");
  const finished = course.lessons.length > 0 && course.done === course.lessons.length;
  const unit = course.deepDive ? "unit" : "lesson";
  const buy = course.access && !course.access.entitled && !course.access.gate ? await buyOptions(session?.user?.id ?? null) : undefined;
  const chapter = course.deepDive ? "Chapter" : "Module";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[960px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <p>
          <Link href={course.deepDive ? "/deep-dive" : "/courses"} className="inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline">
            ← {course.deepDive ? "The Deep Dive" : "More courses"}
          </Link>
        </p>
        <header className="relative overflow-hidden rounded-[2rem] bg-hero-lavender p-6 sm:p-10">
          <Sparkles />
          {course.from && <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">From {course.from}</p>}
          {course.deepDive && (
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">{course.isFoundation ? "Deep Dive · Start here" : "Deep Dive"}</p>
          )}
          <h1 className="mt-2 break-words text-[clamp(2rem,4.5vw,3rem)] font-bold leading-tight">{course.title}</h1>
          {course.summary && <p className="mt-3 max-w-[60ch] whitespace-pre-line leading-relaxed text-ink">{course.summary}</p>}
          <p className="mt-4 text-sm font-semibold text-navy">
            {course.done} of {course.lessons.length} {course.lessons.length === 1 ? unit : `${unit}s`} done
          </p>
          {next && (
            <Link
              href={session ? `/learn/${course.slug}/${next.slug}` : `/sign-in?callbackUrl=${encodeURIComponent(`/learn/${course.slug}/${next.slug}`)}`}
              className="mt-5 inline-flex min-h-11 items-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
            >
              {course.done ? "Continue" : "Start the course"}: {next.title} <span aria-hidden="true" className="ml-2">→</span>
            </Link>
          )}
        </header>
        {checkout === "done" && (
          <p role="status" className="mt-6 rounded-2xl bg-mint p-4 text-sm text-ink">
            🎉 Thank you! {course.access?.entitled ? "Every chapter is open." : "Your payment is being confirmed. Refresh this page in a moment."}
          </p>
        )}
        {checkout === "cancelled" && (
          <p role="status" className="mt-6 rounded-2xl bg-peach p-4 text-sm text-ink">
            Checkout was cancelled. Nothing was charged.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-6 rounded-2xl bg-peach p-4 text-sm text-ink">
            {error}
          </p>
        )}
        {notice && NOTICES[notice] && (
          <p role="status" className="mt-6 rounded-2xl bg-mint p-4 text-sm text-ink">
            {NOTICES[notice]}
          </p>
        )}
        {finished && (
          <div role="status" className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-mint p-4 font-semibold text-navy">
            <Buggle mood="cheer" size="sm" />
            <span className="min-w-0 flex-1">🎉 You&apos;ve finished every {unit} in this course. Well done.</span>
            {course.deepDive && (
              <Link href={`/learn/${course.slug}/certificate`} className="inline-flex min-h-11 items-center rounded-full bg-navy px-5 text-sm font-semibold text-white hover:bg-brand-deep">
                🎓 Get my certificate
              </Link>
            )}
          </div>
        )}
        {course.access?.gate && (
          <div className="mt-6">
            <GateNotice gate={course.access.gate} />
          </div>
        )}
        {course.access && !course.access.gate && (
          <div className="mt-6">
            <UnlockPanel
              course={course}
              access={course.access}
              testing={canTestPurchase()}
              signedIn={Boolean(session)}
              buy={buy}
              live={stripeConfigured()}
              points={POINTS_COURSES_OPEN ? await pointsOffer(session?.user?.id ?? null, course.id).catch(() => null) : null}
            />
          </div>
        )}
        {course.sections.map((s, si) => (
          <section key={s.id} aria-labelledby={`m-${s.id}`} className="mt-8">
            <h2 id={`m-${s.id}`} className="text-xl font-bold">
              {course.sections.length > 1 || course.deepDive ? `${chapter} ${si + 1}: ` : ""}
              {s.title}
            </h2>
            <ol className="mt-3 grid gap-3">
              {s.lessons.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-white p-5">
                  <div className="min-w-0">
                    {l.state === "locked" || l.state === "paid" ? (
                      <p className="break-words font-semibold text-muted">{l.title}</p>
                    ) : (
                      <Link href={`/learn/${course.slug}/${l.slug}`} className="break-words font-semibold underline-offset-4 hover:underline">
                        {l.title}
                      </Link>
                    )}
                    {l.summary && <p className="mt-1 text-sm text-muted">{l.summary}</p>}
                    {l.computerOnly && l.state !== "done" && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-sky px-2.5 py-0.5 text-xs font-semibold text-sky-ink">
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="12" rx="2" />
                          <path d="M8 20h8M12 16v4" />
                        </svg>
                        Needs a computer
                      </p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-navy">
                    {l.state === "done" ? (
                      "✓ Done"
                    ) : l.state === "paid" ? (
                      <>💳 Unlock to open</>
                    ) : l.state === "locked" ? (
                      <>
                        <LockIcon /> {course.access?.gate ? "Locked" : `Finish the ${unit} before first`}
                      </>
                    ) : (
                      "Up next"
                    )}
                    {course.deepDive && !course.access?.entitled && l.state !== "done" && (
                      <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${l.paid ? "bg-lavender" : "bg-mint"}`}>{l.paid ? "Paid" : "Free"}</span>
                    )}
                    {l.minutes ? <span className="font-normal text-muted"> · {l.minutes} min</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
