import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { Stat } from "@/components/admin/charts";
import { shortDate } from "@/components/admin/format";
import { Cell, DataTable, Empty, listHref, MainCell, Pill, Row } from "@/components/admin/table";
import { requireAdmin } from "@/server/admin";
import {
  FEEDBACK_FILTERS,
  feedbackComments,
  feedbackTotals,
  lessonHref,
  lessonScores,
  MIN_ANSWERS,
  NEEDS_WORK_PERCENT,
  type FeedbackFilter,
} from "@/server/feedback";

export const metadata: Metadata = { title: "Lesson feedback" };

const isFilter = (v: unknown): v is FeedbackFilter => typeof v === "string" && Object.hasOwn(FEEDBACK_FILTERS, v);

function Score({ percent, answers }: { percent: number; answers: number }) {
  const tone = answers < MIN_ANSWERS ? "grey" : percent >= 85 ? "green" : percent >= NEEDS_WORK_PERCENT ? "blue" : "amber";
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span aria-hidden="true" className="hidden h-2 w-20 shrink-0 overflow-hidden rounded-full bg-blush sm:block">
        <span className="block h-full rounded-full bg-teal" style={{ width: `${percent}%` }} />
      </span>
      <Pill tone={tone}>{percent}% helpful</Pill>
    </span>
  );
}

export default async function AdminFeedbackPage({ searchParams }: { searchParams: Promise<{ filter?: string; course?: string; lesson?: string }> }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const filter: FeedbackFilter = isFilter(params.filter) ? params.filter : "all";
  const one = params.course && params.lesson ? { course: params.course, lesson: params.lesson } : null;
  const [all, scores, totals, month, comments] = await Promise.all([
    lessonScores("all"),
    lessonScores(filter),
    feedbackTotals(),
    feedbackTotals(30),
    feedbackComments({ ...(one ?? {}), limit: one ? 200 : 30 }),
  ]);
  const chosen = one ? all.find((s) => s.course === one.course && s.lesson === one.lesson) : null;
  const counts = { all: all.length, attention: all.filter((s) => s.needsWork).length, comments: all.filter((s) => s.comments > 0).length };

  return (
    <AdminShell current="/admin/feedback" email={admin.user.email}>
      <AdminHeading
        title="Lesson feedback"
        intro={`What learners said when asked "Was this lesson helpful?" at the end of each lesson. Lessons with ${MIN_ANSWERS} or more answers and fewer than ${NEEDS_WORK_PERCENT}% saying yes are marked "Needs a look".`}
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Answers" value={totals.answers} detail={`${month.answers} in the last 30 days`} />
        <Stat label="Said it was helpful" value={totals.percent === null ? "–" : `${totals.percent}%`} detail={month.percent === null ? "None in the last 30 days" : `${month.percent}% in the last 30 days`} />
        <Stat label="Comments" value={totals.comments} detail={`${month.comments} in the last 30 days`} />
        <Stat label="Lessons that need a look" value={counts.attention} tone={counts.attention ? "bg-peach" : "bg-white"} href={listHref("/admin/feedback", { filter: "attention" })} />
      </div>

      {chosen ? (
        <section aria-labelledby="one-title" className="rounded-3xl border border-line/70 bg-white p-5 sm:p-6">
          <p className="text-sm">
            <Link href="/admin/feedback" className="font-semibold text-navy underline underline-offset-4">
              ← All lessons
            </Link>
          </p>
          <h2 id="one-title" className="mt-3 break-words text-2xl font-bold text-ink">
            {chosen.title}
          </h2>
          <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted">
            <Score percent={chosen.percent} answers={chosen.answers} />
            <span>
              {chosen.helpful} of {chosen.answers} said yes
            </span>
            <a href={lessonHref(chosen)} className="font-semibold text-navy underline underline-offset-4">
              Open the lesson
            </a>
          </p>
          <CommentList comments={comments} empty="No comments on this lesson yet." />
        </section>
      ) : (
        <>
          <nav aria-label="Quick filters" className="mb-5 flex flex-wrap gap-2">
            {(Object.keys(FEEDBACK_FILTERS) as FeedbackFilter[]).map((f) => (
              <Link
                key={f}
                href={listHref("/admin/feedback", { filter: f === "all" ? undefined : f })}
                aria-current={filter === f ? "true" : undefined}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ${
                  filter === f ? "bg-navy text-white" : "bg-white text-ink ring-1 ring-line/80 hover:bg-lavender"
                }`}
              >
                {FEEDBACK_FILTERS[f]}
                <span className={`text-xs ${filter === f ? "text-white/80" : "text-muted"}`}>{counts[f]}</span>
              </Link>
            ))}
          </nav>
          <DataTable
            title={FEEDBACK_FILTERS[filter]}
            count={`${scores.length} ${scores.length === 1 ? "lesson" : "lessons"}, least helpful first`}
            columns={["Lesson", "Helpful", "Answers", "Comments", "Last answer"]}
            empty={scores.length ? undefined : <Empty>{all.length ? "No lessons match this filter." : "No feedback yet. It appears here as soon as learners answer."}</Empty>}
          >
            {scores.map((s) => (
              <Row key={`${s.course}/${s.lesson}`}>
                <MainCell label="Lesson">
                  <Link href={listHref("/admin/feedback", { course: s.course, lesson: s.lesson })} className="block min-w-0 font-semibold text-ink hover:underline hover:underline-offset-4">
                    <span className="block truncate">{s.title}</span>
                    <span className="block truncate text-xs font-normal text-muted">{s.course === "ai-literacy" ? "AI Literacy" : s.course}</span>
                  </Link>
                </MainCell>
                <Cell label="Helpful">
                  <span className="flex items-center gap-2">
                    <Score percent={s.percent} answers={s.answers} />
                    {s.needsWork && <Pill tone="pink">Needs a look</Pill>}
                  </span>
                </Cell>
                <Cell label="Answers">
                  <span className="tabular-nums">{s.answers}</span>
                </Cell>
                <Cell label="Comments">
                  <span className="tabular-nums">{s.comments}</span>
                </Cell>
                <Cell label="Last answer">{shortDate(s.lastAt)}</Cell>
              </Row>
            ))}
          </DataTable>

          <section aria-labelledby="comments-title" className="mt-6 rounded-3xl border border-line/70 bg-white p-5 sm:p-6">
            <h2 id="comments-title" className="text-lg font-bold text-ink">
              Latest comments
            </h2>
            <CommentList comments={comments} empty="No comments yet." showLesson />
          </section>
        </>
      )}
    </AdminShell>
  );
}

function CommentList({ comments, empty, showLesson = false }: { comments: Awaited<ReturnType<typeof feedbackComments>>; empty: string; showLesson?: boolean }) {
  if (!comments.length) return <p className="mt-4 text-sm text-muted">{empty}</p>;
  return (
    <ul className="mt-4 grid gap-3">
      {comments.map((c) => (
        <li key={`${c.learner}/${c.course}/${c.lesson}`} className="min-w-0 rounded-2xl bg-canvas p-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <Pill tone={c.helpful ? "green" : "amber"}>{c.helpful ? "Helpful" : "Not helpful"}</Pill>
            {showLesson && (
              <Link href={listHref("/admin/feedback", { course: c.course, lesson: c.lesson })} className="min-w-0 break-words font-semibold text-navy hover:underline">
                {c.title}
              </Link>
            )}
            <span className="text-muted">{shortDate(c.at)}</span>
          </div>
          <p className="mt-2 whitespace-pre-line break-words leading-relaxed text-ink">{c.comment}</p>
          <p className="mt-2 text-xs text-muted">
            {c.name || c.email ? (
              <Link href={`/admin/learners/${encodeURIComponent(c.learner)}`} className="font-semibold text-navy underline-offset-4 hover:underline">
                {c.name || c.email}
              </Link>
            ) : (
              "A learner"
            )}
          </p>
        </li>
      ))}
    </ul>
  );
}
