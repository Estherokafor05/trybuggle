import type { Metadata } from "next";
import Link from "next/link";
import { updateCheckSettingsAction } from "@/app/admin/actions";
import { AdminHeading, AdminNotice, AdminShell } from "@/components/admin/AdminShell";
import { button, card, input, outline } from "@/components/admin/format";
import { Pill } from "@/components/admin/table";
import { getBuiltLesson, modules } from "@course";
import { adminMessage, adminNotices } from "@/lib/admin-messages";
import { courseOutline, requireAdmin } from "@/server/admin";

export const metadata: Metadata = { title: "Essentials course" };

type Check = NonNullable<NonNullable<Awaited<ReturnType<typeof courseOutline>>>["sections"][number]["final"]>;

function CheckSettings({ check, label }: { check: Check; label: string }) {
  const id = `check-${check.key}`;
  return (
    <details id={id} className="mt-2 rounded-xl bg-white ring-1 ring-line/70">
      <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
        <span className="font-semibold text-navy">
          {label}
          <span className="sr-only"> settings</span>
        </span>
        <span className="text-muted">
          {check.questions} questions · pass {check.passPercent}% · {check.maxAttempts == null ? "unlimited tries" : `${check.maxAttempts} tries`}
          {check.shuffle ? " · shuffled" : ""}
        </span>
      </summary>
      <form action={updateCheckSettingsAction} className="grid gap-3 border-t border-line/70 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <input type="hidden" name="id" value={check.id} />
        <input type="hidden" name="back" value="/admin/course" />
        <label className="text-sm font-semibold">
          Pass mark (%)
          <input name="passPercent" type="number" min={1} max={100} required defaultValue={check.passPercent} className={`${input} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          Tries allowed (empty for unlimited)
          <input name="maxAttempts" type="number" min={1} max={50} defaultValue={check.maxAttempts ?? ""} className={`${input} mt-1`} />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <input name="shuffle" type="checkbox" defaultChecked={check.shuffle} className="size-5 accent-brand" />
          Shuffle answers
        </label>
        <div className="sm:col-span-3">
          <button type="submit" className={button}>
            Save<span className="sr-only"> {label}</span>
          </button>
          <p className="mt-2 text-xs text-muted">Changes apply to the next attempt. Earlier results never change.</p>
        </div>
        <p className="sm:col-span-3">
          <Link href={`/admin/course/check/${check.id}`} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-navy underline underline-offset-4">
            Edit the questions and explanations<span className="sr-only">: {label}</span> <span aria-hidden="true">→</span>
          </Link>
        </p>
      </form>
    </details>
  );
}

export default async function AdminCoursePage({ searchParams }: { searchParams: Promise<{ notice?: string; message?: string }> }) {
  const admin = await requireAdmin();
  const { notice, message } = await searchParams;
  const dbCourse = await courseOutline();
  // The database copy of the course, for each lesson's and module's check.
  const items = new Map(dbCourse?.sections.flatMap((s) => s.items.map((i) => [i.slug, i] as const)) ?? []);
  const sections = new Map(dbCourse?.sections.map((s) => [s.slug, s] as const) ?? []);
  return (
    <AdminShell current="/admin/course" email={admin.user.email}>
      <AdminNotice notice={adminMessage(adminNotices, notice)} error={message} />
      <AdminHeading
        title="Essentials course"
        intro="The free AI Literacy course every learner starts with: each module, lesson and check, in the order learners take them."
      />
      <div className="mb-6 grid gap-3 lg:grid-cols-3">
        <div className="rounded-2xl bg-mint p-4 text-sm leading-relaxed text-ink">
          <p className="font-bold">Lessons are made in code</p>
          <p className="mt-1">The films, Read &amp; Explore guides and activities are built into the website by the content team. They can&apos;t be edited here.</p>
        </div>
        <div className="rounded-2xl bg-peach p-4 text-sm leading-relaxed text-ink">
          <p className="font-bold">Knowledge checks are edited here</p>
          <p className="mt-1">Every lesson&apos;s check and every module&apos;s final assessment: pass mark, tries, shuffling, questions and explanations.</p>
        </div>
        <div className="rounded-2xl bg-lavender p-4 text-sm leading-relaxed text-ink">
          <p className="font-bold">Other courses</p>
          <p className="mt-1">
            Deep Dive and every other course are made in the{" "}
            <Link href="/admin/builder" className="font-semibold underline underline-offset-4">
              Builder
            </Link>
            .
          </p>
        </div>
      </div>
      {!dbCourse && <p className="mb-6 rounded-2xl bg-peach p-4">The course hasn&apos;t been loaded into the database yet, so checks and the builder aren&apos;t available.</p>}
      <ol className="grid gap-4">
        {[...modules]
          .sort((a, b) => a.order - b.order)
          .map((mod) => {
            const section = sections.get(mod.slug);
            const ready = mod.lessons.filter((l) => getBuiltLesson(l.slug)).length;
            return (
              <li key={mod.slug} id={`module-${mod.slug}`} className={`${card} scroll-mt-24`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-bold">
                    Module {mod.order}: {mod.title}
                  </h2>
                  {ready === mod.lessons.length ? (
                    <Pill tone="green">All {mod.lessons.length} lessons ready</Pill>
                  ) : ready ? (
                    <Pill tone="amber">
                      {ready} of {mod.lessons.length} lessons ready
                    </Pill>
                  ) : (
                    <Pill tone="grey">Being made</Pill>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted">{mod.summary}</p>
                <ol className="mt-4 grid gap-2">
                  {mod.lessons.map((lesson, i) => {
                    const label = mod.order === 1 ? `Lesson ${i + 1}` : `Episode ${mod.order}.${i + 1}`;
                    const inFiles = Boolean(getBuiltLesson(lesson.slug));
                    const item = items.get(lesson.slug);
                    const learnerHref = `/modules/${mod.slug}/lessons/${lesson.slug}`;
                    return (
                      <li key={lesson.slug} id={`lesson-${lesson.slug}`} className="scroll-mt-24 rounded-xl bg-canvas p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="min-w-0">
                            <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-muted">{label}</span>
                            <span className="block font-semibold text-ink">{lesson.title}</span>
                          </p>
                          {inFiles ? <Pill tone="green">Ready</Pill> : <Pill tone="grey">Being made</Pill>}
                        </div>
                        {inFiles && (
                          <div className="mt-2">
                            <Link href={learnerHref} className={outline}>
                              View as learner<span className="sr-only">: {label}</span>
                            </Link>
                          </div>
                        )}
                        {item?.check && <CheckSettings check={item.check} label={`${label} knowledge check`} />}
                      </li>
                    );
                  })}
                </ol>
                {section?.final && <CheckSettings check={section.final} label={`Module ${mod.order} final assessment`} />}
              </li>
            );
          })}
      </ol>
    </AdminShell>
  );
}
