// Every lesson, episode and final assessment is open to a signed-in learner:
// knowledge checks no longer lock later steps. The path still orders steps for
// "done" marks and "what is next". Steps still being made are skipped.
import { journeyFor, modules } from "@course";
import { db } from "./database";
import { loadEssentialsLessons } from "./essentials-builder";

export type PathStep = {
  key: string;
  moduleSlug: string;
  moduleOrder: number;
  id: string;
  kind: "lesson" | "final";
  label: string;
  title: string;
  href: string;
};

export const stepKey = (moduleSlug: string, id: string) => `${moduleSlug}/${id}`;

/** Every step a learner must pass, in order. The welcome is always open and is not part of it. */
export function coursePath(): PathStep[] {
  return [...modules]
    .sort((a, b) => a.order - b.order)
    .flatMap((mod) =>
      journeyFor(mod.slug)
        .filter((step) => step.available && step.id !== "welcome")
        .map((step) => ({
          key: stepKey(mod.slug, step.id),
          moduleSlug: mod.slug,
          moduleOrder: mod.order,
          id: step.id,
          kind: step.id === "final-assessment" ? ("final" as const) : ("lesson" as const),
          label: step.label,
          title: step.title,
          href: step.href,
        })),
    );
}

/** Keys of every step the learner has passed. */
export async function passedSteps(learner: string): Promise<Set<string>> {
  await loadEssentialsLessons();
  const sql = db();
  const [lessons, finals] = await Promise.all([
    sql`SELECT DISTINCT lesson_slug FROM assessment_attempts WHERE learner_id=${learner} AND passed`,
    sql`SELECT DISTINCT module_slug FROM module_assessment_attempts WHERE learner_id=${learner} AND passed`,
  ]);
  const passedLessons = new Set(lessons.map((r) => r.lesson_slug as string));
  const passedFinals = new Set(finals.map((r) => r.module_slug as string));
  return new Set(
    coursePath()
      .filter((step) =>
        step.kind === "final" ? passedFinals.has(step.moduleSlug) : passedLessons.has(step.id),
      )
      .map((step) => step.key),
  );
}

/** Which of a module's steps a learner has passed, for paths and lists. */
export async function pathStatus(learner: string | null | undefined, moduleSlug: string) {
  await loadEssentialsLessons();
  const passed = learner ? await passedSteps(learner).catch(() => null) : null;
  const done = passed
    ? coursePath()
        .filter((step) => step.moduleSlug === moduleSlug && passed.has(step.key))
        .map((step) => step.id)
    : [];
  return { known: Boolean(passed), done };
}
