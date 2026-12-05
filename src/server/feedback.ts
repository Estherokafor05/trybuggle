// Lesson feedback: "Was this lesson helpful?" plus an optional comment, one
// answer per learner per lesson. Learners can change their answer; admins see
// a summary per lesson and the comments.
import { getModule } from "@course";
import { db } from "./database";
import { courseForLearner } from "./builder-learn";

export const CORE_COURSE = "ai-literacy";
export const COMMENT_MAX = 1000;
/** Lessons with this many answers or more, and fewer helpful than NEEDS_WORK_PERCENT, need a look. */
export const MIN_ANSWERS = 3;
export const NEEDS_WORK_PERCENT = 70;

export type Feedback = { helpful: boolean; comment: string | null; updatedAt: string };
type Where = { course: string; module?: string | null; lesson: string };

const SLUG = /^[a-z0-9-]{1,120}$/;

/** The lesson's title, if this learner can see the lesson; otherwise null. */
async function lessonTitle(learner: string, where: Where): Promise<string | null> {
  if (!SLUG.test(where.course) || !SLUG.test(where.lesson)) return null;
  if (where.course === CORE_COURSE) {
    const lesson = where.module ? getModule(where.module)?.lessons.find((l) => l.slug === where.lesson) : undefined;
    return lesson?.title ?? null;
  }
  const course = await courseForLearner(where.course, learner);
  const lesson = course?.lessons?.find((l) => l.slug === where.lesson);
  return lesson && (lesson.state === "open" || lesson.state === "done") ? lesson.title : null;
}

export async function myFeedback(learner: string, where: Where): Promise<Feedback | null> {
  const [row] = await db()`SELECT helpful, comment, updated_at FROM lesson_feedback
    WHERE learner_id = ${learner} AND course = ${where.course} AND lesson_slug = ${where.lesson}`;
  return row ? { helpful: row.helpful as boolean, comment: (row.comment as string | null) ?? null, updatedAt: new Date(row.updated_at as Date).toISOString() } : null;
}

export async function saveFeedback(
  learner: string,
  where: Where,
  input: { helpful: unknown; comment?: unknown },
): Promise<{ ok: true; feedback: Feedback } | { error: string }> {
  if (typeof input.helpful !== "boolean") return { error: "Choose yes or no." };
  const raw = typeof input.comment === "string" ? input.comment.trim() : "";
  if (raw.length > COMMENT_MAX) return { error: `Please keep it under ${COMMENT_MAX} characters.` };
  const comment = raw || null;
  const title = await lessonTitle(learner, where);
  if (!title) return { error: "We couldn't find this lesson." };
  const moduleSlug = where.course === CORE_COURSE ? where.module! : null;
  // Only overwrite the comment when one is sent, so changing yes/no keeps it.
  const keep = input.comment === undefined;
  const [row] = await db()`INSERT INTO lesson_feedback(learner_id, course, module_slug, lesson_slug, lesson_title, helpful, comment)
    VALUES(${learner}, ${where.course}, ${moduleSlug}, ${where.lesson}, ${title}, ${input.helpful}, ${comment})
    ON CONFLICT (learner_id, course, lesson_slug) DO UPDATE SET
      helpful = EXCLUDED.helpful,
      comment = CASE WHEN ${keep} THEN lesson_feedback.comment ELSE EXCLUDED.comment END,
      lesson_title = EXCLUDED.lesson_title,
      module_slug = EXCLUDED.module_slug,
      updated_at = now()
    RETURNING helpful, comment, updated_at`;
  return { ok: true, feedback: { helpful: row.helpful as boolean, comment: (row.comment as string | null) ?? null, updatedAt: new Date(row.updated_at as Date).toISOString() } };
}

// ---------------------------------------------------------------------------
// Admin

export const FEEDBACK_FILTERS = {
  all: "All lessons",
  attention: "Need a look",
  comments: "With comments",
} as const;
export type FeedbackFilter = keyof typeof FEEDBACK_FILTERS;

export type LessonScore = {
  course: string;
  module: string | null;
  lesson: string;
  title: string;
  answers: number;
  helpful: number;
  percent: number;
  comments: number;
  lastAt: string;
  needsWork: boolean;
};

const needsWork = (answers: number, percent: number) => answers >= MIN_ANSWERS && percent < NEEDS_WORK_PERCENT;

/** One row per lesson, least helpful first. */
export async function lessonScores(filter: FeedbackFilter = "all", since?: Date): Promise<LessonScore[]> {
  const rows = await db()`SELECT course, lesson_slug,
      (array_agg(module_slug ORDER BY updated_at DESC))[1] AS module_slug,
      (array_agg(lesson_title ORDER BY updated_at DESC))[1] AS title,
      count(*)::int AS answers, count(*) FILTER (WHERE helpful)::int AS helpful,
      count(comment)::int AS comments, max(updated_at) AS last_at
    FROM lesson_feedback
    WHERE ${since ?? null}::timestamptz IS NULL OR updated_at >= ${since ?? null}::timestamptz
    GROUP BY course, lesson_slug`;
  const scores = rows.map((r) => {
    const answers = r.answers as number;
    const percent = Math.round(((r.helpful as number) / answers) * 100);
    return {
      course: r.course as string,
      module: (r.module_slug as string | null) ?? null,
      lesson: r.lesson_slug as string,
      title: r.title as string,
      answers,
      helpful: r.helpful as number,
      percent,
      comments: r.comments as number,
      lastAt: new Date(r.last_at as Date).toISOString(),
      needsWork: needsWork(answers, percent),
    };
  });
  return scores
    .filter((s) => (filter === "attention" ? s.needsWork : filter === "comments" ? s.comments > 0 : true))
    .sort((a, b) => Number(b.needsWork) - Number(a.needsWork) || a.percent - b.percent || b.answers - a.answers);
}

/** Answers in total, or in the last `days` days. */
export async function feedbackTotals(days?: number) {
  const [r] = await db()`SELECT count(*)::int AS answers, count(*) FILTER (WHERE helpful)::int AS helpful, count(comment)::int AS comments
    FROM lesson_feedback WHERE ${days ?? null}::int IS NULL OR updated_at >= now() - make_interval(days => ${days ?? 0}::int)`;
  const answers = r.answers as number;
  return { answers, helpful: r.helpful as number, comments: r.comments as number, percent: answers ? Math.round(((r.helpful as number) / answers) * 100) : null };
}

export type FeedbackComment = {
  learner: string;
  name: string | null;
  email: string | null;
  course: string;
  lesson: string;
  title: string;
  helpful: boolean;
  comment: string;
  at: string;
};

/** The newest comments, optionally for one lesson. */
export async function feedbackComments(opts: { course?: string; lesson?: string; limit?: number } = {}): Promise<FeedbackComment[]> {
  const rows = await db()`SELECT f.learner_id, u.name, u.email, f.course, f.lesson_slug, f.lesson_title, f.helpful, f.comment, f.updated_at
    FROM lesson_feedback f LEFT JOIN auth_user u ON u.id = f.learner_id
    WHERE f.comment IS NOT NULL
      AND (${opts.course ?? null}::text IS NULL OR f.course = ${opts.course ?? null})
      AND (${opts.lesson ?? null}::text IS NULL OR f.lesson_slug = ${opts.lesson ?? null})
    ORDER BY f.updated_at DESC LIMIT ${Math.min(opts.limit ?? 30, 200)}`;
  return rows.map((r) => ({
    learner: r.learner_id as string,
    name: (r.name as string | null) ?? null,
    email: (r.email as string | null) ?? null,
    course: r.course as string,
    lesson: r.lesson_slug as string,
    title: r.lesson_title as string,
    helpful: r.helpful as boolean,
    comment: r.comment as string,
    at: new Date(r.updated_at as Date).toISOString(),
  }));
}

/** Where a lesson lives on the site. */
export const lessonHref = (s: { course: string; module: string | null; lesson: string }) =>
  s.course === CORE_COURSE ? `/modules/${s.module}/lessons/${s.lesson}` : `/learn/${s.course}/${s.lesson}`;
