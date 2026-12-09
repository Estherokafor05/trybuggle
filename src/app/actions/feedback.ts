"use server";
// Lesson feedback from the bottom of each lesson.
import { currentSession } from "@/auth";
import { track } from "@/server/activity";
import { saveFeedback, type Feedback } from "@/server/feedback";

export type FeedbackState = { feedback: Feedback | null; error?: string; saved?: "answer" | "comment" };

export async function lessonFeedbackAction(prev: FeedbackState, form: FormData): Promise<FeedbackState> {
  const session = await currentSession();
  if (!session?.user?.id) return { ...prev, error: "Log in to give feedback." };
  const choice = form.get("helpful");
  const helpful = choice === "yes" ? true : choice === "no" ? false : prev.feedback?.helpful;
  const hasComment = form.has("comment");
  const result = await saveFeedback(
    session.user.id,
    { course: String(form.get("course") ?? ""), module: (form.get("module") as string | null) || null, lesson: String(form.get("lesson") ?? "") },
    { helpful, ...(hasComment ? { comment: form.get("comment") } : {}) },
  );
  if ("error" in result) return { ...prev, error: result.error, saved: undefined };
  await track(hasComment ? "feedback.comment" : "feedback.rating", {
    user: session.user.id,
    target: String(form.get("lesson") ?? ""),
    details: { course: String(form.get("course") ?? ""), helpful: result.feedback?.helpful ?? null },
  });
  return { feedback: result.feedback, saved: hasComment ? "comment" : "answer" };
}
