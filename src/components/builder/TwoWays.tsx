"use client";
// A builder lesson with two ways to learn, like the Essentials lessons:
// "Watch and listen" and "Read and explore" (short steps, one at a time).
// Both cover the same ideas; learners pick one, and the knowledge check comes
// after. The browser remembers the choice and the step for next time.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type Step = { id: string; title: string; intro: string; node: ReactNode };
type Route = "watch" | "explore";
type Place = { route: Route; step: number; visited: number[] };

const primary =
  "inline-flex min-h-11 items-center gap-2 rounded-full bg-navy px-5 py-3 font-semibold text-white hover:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-deep";
const outline = "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 py-3 font-semibold text-navy hover:bg-lavender disabled:invisible";

export function TwoWays({
  place: storeKey,
  idPrefix = "",
  watch,
  watchDetail,
  steps,
  next,
  heading: Heading = "h2",
}: {
  /** Where to remember the learner's place in this browser, or empty not to. */
  place: string;
  idPrefix?: string;
  watch: ReactNode | null;
  watchDetail: string;
  steps: Step[];
  /** What comes after: the knowledge check or "Mark as done". */
  next: { href: string; label: string };
  heading?: "h2" | "h3";
}) {
  const both = Boolean(watch) && steps.length > 0;
  const [place, setPlace] = useState<Place>({ route: watch ? "watch" : "explore", step: 0, visited: [0] });
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const needsFocus = useRef(false);
  const key = storeKey ? `buggle-lesson:${storeKey}` : "";

  // The learner's place from last time.
  useEffect(() => {
    if (!key) return;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Partial<Place> | null;
      if (!saved) return;
      // Read once after the first render, so the server and browser agree on the first paint.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPlace((p) => ({
        route: both && (saved.route === "watch" || saved.route === "explore") ? saved.route : p.route,
        step: Number.isInteger(saved.step) && saved.step! >= 0 && saved.step! < steps.length ? saved.step! : 0,
        visited: Array.isArray(saved.visited) ? saved.visited.filter((n) => Number.isInteger(n) && n < steps.length) : [0],
      }));
    } catch {}
  }, [key, both, steps.length]);
  const update = (change: Partial<Place>) =>
    setPlace((p) => {
      const next = { ...p, ...change };
      try {
        if (key) localStorage.setItem(key, JSON.stringify(next));
      } catch {}
      return next;
    });

  // In the builder's live preview, show the tab being edited.
  useEffect(() => {
    if (storeKey || !both) return;
    const follow = (e: Event) => {
      const route = (e as CustomEvent).detail;
      if (route === "watch" || route === "explore") setPlace((p) => ({ ...p, route }));
    };
    window.addEventListener("buggle-builder-tab", follow);
    return () => window.removeEventListener("buggle-builder-tab", follow);
  }, [storeKey, both]);

  useLayoutEffect(() => {
    if (!needsFocus.current) return;
    needsFocus.current = false;
    stepHeading.current?.focus({ preventScroll: true });
    stepHeading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [place.step]);
  const go = (i: number) => {
    needsFocus.current = i !== place.step;
    update({ step: i, visited: [...new Set([...place.visited, i])] });
  };

  if (!watch && !steps.length) return <p className="text-muted">This lesson has nothing in it yet.</p>;
  const step = steps[place.step] ?? steps[0];
  const last = place.step >= steps.length - 1;
  const id = (s: string) => `${idPrefix}${s}`;

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">Step 1 · Learn it</p>
      <Heading className="mt-1 text-xl font-bold sm:text-2xl">
        {both ? "Watch or read: both cover the same ideas" : watch ? "Watch and listen" : "Read and explore"}
      </Heading>
      {both && (
        <div className="mt-3 grid grid-cols-2 gap-2 rounded-3xl border border-line bg-white p-2" role="group" aria-label="Choose how to learn">
          {[
            { id: "watch" as const, label: "Watch & Listen", detail: watchDetail },
            { id: "explore" as const, label: "Read & Explore", detail: `Interactive guide · ${steps.length} short ${steps.length === 1 ? "step" : "steps"}` },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={place.route === r.id}
              aria-controls={id(`route-${r.id}`)}
              className={`min-h-14 rounded-[1.25rem] px-2 py-3 text-center sm:px-5 ${place.route === r.id ? "bg-navy text-white" : "hover:bg-lavender"}`}
              onClick={() => update({ route: r.id })}
            >
              <span className="block font-semibold">{r.label}</span>
              <span className={`block text-sm ${place.route === r.id ? "text-white/75" : "text-muted"}`}>{r.detail}</span>
            </button>
          ))}
        </div>
      )}

      {watch && (
        <div id={id("route-watch")} hidden={place.route !== "watch"} className="mt-6">
          {watch}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-canvas p-4">
            {both ? (
              <button type="button" className="min-h-11 font-semibold text-navy underline underline-offset-4" onClick={() => update({ route: "explore" })}>
                Prefer reading? Switch to Read &amp; Explore
              </button>
            ) : (
              <span />
            )}
            <a href={next.href} className={primary}>
              {next.label} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      )}

      {steps.length > 0 && (
        <section
          id={id("route-explore")}
          hidden={place.route !== "explore"}
          aria-labelledby={id("explore-step-title")}
          className="mt-6 rounded-[2rem] border border-line bg-white p-5 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-navy">Read &amp; Explore</p>
            <p className="text-sm text-muted">
              Step {place.step + 1} of {steps.length}
            </p>
          </div>
          {steps.length > 1 && (
            <nav aria-label="Guide steps" className="mt-4">
              <ol className="flex gap-1.5">
                {steps.map((s, i) => {
                  const visited = place.visited.includes(i) || i === place.step;
                  return (
                    <li key={s.id} className="flex-1">
                      <button
                        type="button"
                        onClick={() => go(i)}
                        aria-current={i === place.step ? "step" : undefined}
                        aria-label={`Step ${i + 1}: ${s.title}${visited ? " (visited)" : ""}`}
                        title={s.title}
                        className="block min-h-11 w-full py-4"
                      >
                        <span
                          className={`block h-2.5 rounded-full transition-colors ${visited ? "bg-teal" : "bg-line"} ${i === place.step ? "ring-2 ring-navy ring-offset-2" : ""}`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}
          {steps.map((s, i) => (
            <div key={s.id} hidden={i !== place.step}>
              <h3
                id={i === place.step ? id("explore-step-title") : undefined}
                ref={i === place.step ? stepHeading : undefined}
                tabIndex={-1}
                className="mt-3 scroll-mt-24 text-[clamp(1.5rem,3.5vw,2.1rem)] font-bold leading-tight"
              >
                {s.title}
              </h3>
              {s.intro && <p className="mt-2 max-w-[70ch] whitespace-pre-line text-muted">{s.intro}</p>}
              <div className="mt-6">{s.node}</div>
            </div>
          ))}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
            <button type="button" className={outline} disabled={place.step === 0} onClick={() => go(place.step - 1)}>
              ← Back
            </button>
            {last ? (
              <a href={next.href} className={primary}>
                {next.label} <span aria-hidden="true">→</span>
              </a>
            ) : (
              <button type="button" className={primary} onClick={() => go(place.step + 1)}>
                Continue <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
          {step && <span className="sr-only" aria-live="polite">{`Step ${place.step + 1} of ${steps.length}: ${step.title}`}</span>}
        </section>
      )}
    </div>
  );
}
