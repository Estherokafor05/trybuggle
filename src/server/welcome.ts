// What the welcome page shows each person: their next step, and the whole
// journey (Essentials, then "What is AI", then the other AI courses) with
// where they are on it.
import { firstLessonPath, modules } from "@course";
import { essentialsStatus } from "./certificates";
import { learnerDashboard, type ModuleSummary } from "./dashboard";
import { catalogue } from "./deep-dive";
import { coursePath } from "./progression";
import { loadEssentialsLessons } from "./essentials-builder";

export type NextStep =
  | { kind: "visitor"; href: string }
  | { kind: "start"; href: string; title: string }
  | { kind: "continue"; href: string; label: string; title: string; done: number; total: number }
  | { kind: "certificate"; href: string }
  /** Every lesson that's ready is done, but more Essentials modules are still being made. */
  | { kind: "waiting"; href: string }
  | { kind: "foundation"; href: string; title: string }
  | { kind: "explore"; href: string };

export async function welcomeFor(user: { id: string } | null) {
  await loadEssentialsLessons();
  const dash = user ? await learnerDashboard(user.id) : null;
  const path = coursePath();
  const essentials: ModuleSummary[] =
    dash?.modules ??
    [...modules]
      .sort((a, b) => a.order - b.order)
      .map((m) => {
        const steps = path.filter((s) => s.moduleSlug === m.slug);
        return {
          slug: m.slug,
          order: m.order,
          title: m.title,
          href: `/modules/${m.slug}`,
          state: steps.length ? ("notStarted" as const) : ("comingSoon" as const),
          done: 0,
          total: steps.length,
          minutesLeft: 0,
          certificate: null,
        };
      });
  const courses = await catalogue(user?.id ?? null).catch(() => []);
  const foundation = courses.find((c) => c.isFoundation) ?? null;
  const others = courses.filter((c) => !c.isFoundation);
  const certificate = dash?.essentials.code ?? null;
  const essentialsDone = Boolean(dash && !dash.next);

  let next: NextStep;
  if (!dash) next = { kind: "visitor", href: `/sign-up?callbackUrl=${encodeURIComponent(firstLessonPath)}` };
  else if (dash.next && dash.overall.done === 0) next = { kind: "start", href: dash.next.href, title: dash.next.title };
  else if (dash.next)
    next = { kind: "continue", href: dash.next.href, label: dash.next.label, title: dash.next.title, done: dash.overall.done, total: dash.overall.total };
  else if (!certificate)
    next = (await essentialsStatus(user!.id)).eligible ? { kind: "certificate", href: "/certificate" } : { kind: "waiting", href: "/forum" };
  else if (foundation && !foundation.finished)
    next = { kind: "foundation", href: `/learn/${foundation.slug}`, title: foundation.title };
  else next = { kind: "explore", href: "/deep-dive" };

  return {
    next,
    essentials: { modules: essentials, certificate, done: essentialsDone },
    foundation: foundation
      ? { slug: foundation.slug, title: foundation.title, summary: foundation.summary, open: !foundation.access.gate, finished: foundation.finished }
      : null,
    courses: others.map((c) => ({ slug: c.slug, title: c.title, open: !c.access.gate, finished: c.finished })),
  };
}

export type Welcome = Awaited<ReturnType<typeof welcomeFor>>;
