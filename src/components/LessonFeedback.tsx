"use client";
import { useActionState, useId } from "react";
import { lessonFeedbackAction, type FeedbackState } from "@/app/actions/feedback";
import type { Feedback } from "@/server/feedback";

const COMMENT_MAX = 1000;
const choice = (on: boolean) =>
  `inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold ring-1 transition-colors ${
    on ? "bg-navy text-white ring-navy" : "bg-white text-navy ring-navy/25 hover:bg-lavender"
  }`;

/** "Was this lesson helpful?" at the end of a lesson. One answer each, which can be changed. */
export function LessonFeedback({
  course,
  module,
  lesson,
  noun = "lesson",
  initial,
}: {
  course: string;
  module?: string;
  lesson: string;
  noun?: "lesson" | "episode" | "unit";
  initial: Feedback | null;
}) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(lessonFeedbackAction, { feedback: initial });
  const id = useId();
  const answer = state.feedback?.helpful;
  const hidden = (
    <>
      <input type="hidden" name="course" value={course} />
      {module && <input type="hidden" name="module" value={module} />}
      <input type="hidden" name="lesson" value={lesson} />
    </>
  );

  return (
    <section aria-labelledby={`${id}-title`} className="mt-7 rounded-[1.75rem] border border-line bg-white p-5 sm:p-6">
      <h2 id={`${id}-title`} className="text-lg font-bold text-ink">
        Was this {noun} helpful?
      </h2>
      <p className="mt-1 text-sm text-muted">Your answer helps us make the lessons better. Only the Buggle Learn team sees it.</p>
      <form action={action} className="mt-3 flex flex-wrap gap-2">
        {hidden}
        <button type="submit" name="helpful" value="yes" aria-pressed={answer === true} disabled={pending} className={choice(answer === true)}>
          <span aria-hidden="true">👍</span> Yes<span className="sr-only">, this {noun} was helpful</span>
        </button>
        <button type="submit" name="helpful" value="no" aria-pressed={answer === false} disabled={pending} className={choice(answer === false)}>
          <span aria-hidden="true">👎</span> Not really<span className="sr-only">, this {noun} wasn&apos;t helpful</span>
        </button>
      </form>

      {answer !== undefined && (
        <form action={action} className="mt-4">
          {hidden}
          <label htmlFor={`${id}-comment`} className="block text-sm font-semibold text-ink">
            {answer ? "What did you like? (optional)" : "What was confusing or missing? (optional)"}
          </label>
          <textarea
            id={`${id}-comment`}
            name="comment"
            rows={3}
            maxLength={COMMENT_MAX}
            defaultValue={state.feedback?.comment ?? ""}
            key={state.feedback?.updatedAt}
            className="mt-2 w-full rounded-xl border-2 border-navy/20 px-3 py-2 text-ink focus-visible:outline-2 focus-visible:outline-brand-deep"
          />
          <button type="submit" disabled={pending} className="mt-2 inline-flex min-h-11 items-center rounded-full bg-navy px-5 py-2 text-sm font-semibold text-white hover:bg-brand-deep disabled:opacity-60">
            {pending ? "Saving…" : "Send"}
          </button>
        </form>
      )}

      <p role="status" className={state.saved || state.error ? "mt-3 text-sm font-semibold" : "sr-only"}>
        {state.error ? (
          <span className="text-red-700">{state.error}</span>
        ) : state.saved === "comment" ? (
          "Thank you. We've got your comment."
        ) : state.saved === "answer" ? (
          "Thanks for telling us."
        ) : (
          ""
        )}
      </p>
    </section>
  );
}
