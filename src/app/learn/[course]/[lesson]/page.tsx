import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { markDoneAction } from "@/app/actions/learn";
import { currentSession } from "@/auth";
import { trackView } from "@/server/activity";
import { KnowledgeCheck } from "@/components/assessment/KnowledgeCheck";
import { LessonContent } from "@/components/builder/LessonBlocks";
import { GateNotice, UnlockPanel } from "@/components/deep-dive/Unlock";
import { POINTS_COURSES_OPEN } from "@/lib/features";
import { pointsOffer } from "@/server/points";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { passMark } from "@/lib/assessment-scoring";
import { blocksFor, courseForLearner } from "@/server/builder-learn";
import { db } from "@/server/database";
import { canTestPurchase } from "@/server/deep-dive";
import { buyOptions } from "@/server/learner-payments";
import { myFeedback } from "@/server/feedback";
import { LessonFeedback } from "@/components/LessonFeedback";
import { ComputerOnly } from "@/components/ComputerNotice";
import { stripeConfigured } from "@/server/payments";

type Props = { params: Promise<{ course: string; lesson: string }> };

export const metadata: Metadata = { title: "Lesson | Buggle Learn" };

const primary = "inline-flex min-h-11 items-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep";

export default async function LearnLessonPage({ params }: Props) {
  const { course: slug, lesson: lessonSlug } = await params;
  const session = await currentSession();
  const here = `/learn/${slug}/${lessonSlug}`;
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(here)}`);
  const course = await courseForLearner(slug, session.user.id);
  if (!course || "signInNeeded" in course) notFound();
  const index = course.lessons.findIndex((l) => l.slug === lessonSlug);
  const lesson = course.lessons[index];
  if (!lesson) notFound();
  await trackView(session.user.id, "lesson.opened", `${slug}/${lessonSlug}`, { title: lesson.title, course: course.title ?? slug });
  const next = course.lessons[index + 1];
  const afterHref = next ? `/learn/${slug}/${next.slug}` : `/learn/${slug}`;
  const afterLabel = next ? `Next lesson: ${next.title}` : "Back to the course";

  if (lesson.state === "paid" || (lesson.state === "locked" && course.access?.gate)) {
    return (
      <>
        <SiteHeader />
        <main className="mx-auto grid max-w-[760px] gap-6 px-4 py-10 sm:px-6 sm:py-14">
          <header className="rounded-[2rem] bg-hero-lavender p-6 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">{course.title}</p>
            <h1 className="mt-2 break-words text-3xl font-bold">{lesson.title}</h1>
          </header>
          {course.access?.gate ? (
            <GateNotice gate={course.access.gate} />
          ) : (
            <UnlockPanel
              course={course}
              access={course.access!}
              testing={canTestPurchase()}
              signedIn
              buy={await buyOptions(session.user.id)}
              live={stripeConfigured()}
              points={POINTS_COURSES_OPEN ? await pointsOffer(session.user.id, course.id).catch(() => null) : null}
            />
          )}
          <Link href={`/learn/${slug}`} className="inline-flex min-h-11 items-center text-sm font-semibold underline-offset-4 hover:underline">
            ← Back to the course
          </Link>
        </main>
        <SiteFooter />
      </>
    );
  }
  if (lesson.state === "locked") {
    const first = course.lessons.find((l) => l.state === "open");
    return (
      <>
        <SiteHeader />
        <main className="mx-auto max-w-[760px] px-4 py-10 sm:px-6 sm:py-14">
          <section className="rounded-[2rem] bg-hero-lavender p-6 sm:p-10">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">{course.title}</p>
            <h1 className="mt-2 break-words text-3xl font-bold">{lesson.title}</h1>
            <p className="mt-4 leading-relaxed text-ink">Lessons open one at a time. Finish {first ? `"${first.title}"` : "the lessons before this one"} first.</p>
            {first && (
              <Link href={`/learn/${slug}/${first.slug}`} className={`${primary} mt-6`}>
                Go to {first.title}
              </Link>
            )}
          </section>
        </main>
        <SiteFooter />
      </>
    );
  }

  const [blocks, feedback] = await Promise.all([blocksFor(lesson.id), myFeedback(session.user.id, { course: slug, lesson: lesson.slug })]);
  const [{ n: questionCount }] = lesson.assessmentId
    ? await db()`SELECT count(*)::int AS n FROM assessment_questions WHERE assessment_id = ${lesson.assessmentId}`
    : [{ n: 0 }];
  const [settings] = lesson.assessmentId ? await db()`SELECT pass_percent, max_attempts FROM assessments WHERE id = ${lesson.assessmentId}` : [];
  const tries = settings?.max_attempts ? `You have ${settings.max_attempts} tries.` : "You can try again as many times as you need.";
  const two = lesson.layout === "two";
  const finish = lesson.assessmentId
    ? { href: "#knowledge-check", label: "Take the knowledge check" }
    : { href: "#finish", label: lesson.state === "done" ? "Go to the end of the lesson" : "Finish the lesson" };

  const noun = course.deepDive ? "unit" : "lesson";
  // A computer-only unit (a hands-on lab) shows phones a "Move to a computer" message instead.
  const content = (
    <>
      <div className={two ? "mt-6 sm:mt-8" : "mt-8"}>
        <LessonContent blocks={blocks} layout={lesson.layout} place={`${session.user.id.slice(0, 12)}:${lesson.id}`} next={finish} />
      </div>
      <div className="mt-10">
        {lesson.assessmentId ? (
          <KnowledgeCheck
            slug={lesson.assessmentId}
            signedIn
            endpoint={`/api/builder-checks/${lesson.assessmentId}`}
            kicker={two ? "Step 2 · Check it" : "Check it"}
            intro={`${questionCount} ${questionCount === 1 ? "question" : "questions"} about this lesson. Get ${passMark(questionCount, settings?.pass_percent ?? 70)} or more right to finish it. ${tries}`}
            afterPass={
              <Link href={afterHref} className={`${primary} mt-3`}>
                {afterLabel} <span aria-hidden="true" className="ml-2">→</span>
              </Link>
            }
          />
        ) : lesson.state === "done" ? (
          <section id="finish" className="scroll-mt-24 rounded-3xl bg-mint p-5 sm:p-6">
            {two && <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">Step 2 · Finish</p>}
            <p className="font-semibold text-navy">✓ You&apos;ve finished this lesson.</p>
            <Link href={afterHref} className={`${primary} mt-3`}>
              {afterLabel} <span aria-hidden="true" className="ml-2">→</span>
            </Link>
          </section>
        ) : (
          <form id="finish" action={markDoneAction} className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 sm:p-6">
            {two && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.1em] text-navy">Step 2 · Finish</p>}
            <input type="hidden" name="course" value={slug} />
            <input type="hidden" name="item" value={lesson.id} />
            <p className="text-ink">
              {two ? "Watched or read it all? Mark the lesson as done to open the next one." : "Read through everything above? Mark the lesson as done to open the next one."}
            </p>
            <button type="submit" className={`${primary} mt-3`}>
              Mark as done
            </button>
          </form>
        )}
      </div>
    </>
  );

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[960px] px-4 pb-12 pt-3 sm:px-6 sm:pt-10">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <li>
              <Link className="inline-flex min-h-11 items-center underline-offset-4 hover:underline" href={course.deepDive ? "/deep-dive" : "/courses"}>
                {course.deepDive ? "Deep Dive" : "Courses"}
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li>
              <Link className="inline-flex min-h-11 items-center break-words underline-offset-4 hover:underline" href={`/learn/${slug}`}>
                {course.title}
              </Link>
            </li>
            <li aria-hidden="true">›</li>
            <li aria-current="page" className="font-semibold text-navy">
              {course.deepDive ? "Unit" : "Lesson"} {index + 1} of {course.lessons.length}
            </li>
          </ol>
        </nav>
        <header className="mt-1 rounded-[1.75rem] bg-hero-lavender p-5 sm:mt-3 sm:rounded-[2rem] sm:p-8">
          <h1 className="break-words text-[clamp(1.8rem,4vw,2.6rem)] font-bold leading-tight">{lesson.title}</h1>
          {lesson.summary && <p className="mt-3 max-w-[65ch] leading-relaxed text-ink">{lesson.summary}</p>}
          {lesson.minutes > 0 && <p className="mt-3 text-sm font-semibold text-navy">About {lesson.minutes} minutes</p>}
        </header>
        {lesson.computerOnly ? (
          <div className="mt-6 sm:mt-8">
            <ComputerOnly
              what={`This ${noun}`}
              message={`This ${noun} is hands-on: you'll install tools and run them on your own computer. Open this page on a laptop or desktop computer to do it.`}
              back={{ href: `/learn/${slug}`, label: "Back to the course" }}
            >
              {content}
            </ComputerOnly>
          </div>
        ) : (
          content
        )}
        <LessonFeedback course={slug} lesson={lesson.slug} noun={noun} initial={feedback} />
      </main>
      <SiteFooter />
    </>
  );
}
