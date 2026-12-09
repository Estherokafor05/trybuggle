"use client";
// Builder blocks learners interact with. None of them is scored or saved:
// they are practice, with feedback straight away.
import { useEffect, useMemo, useRef, useState } from "react";

const card = "rounded-3xl border border-line bg-white p-5 sm:p-6";
const kicker = "text-xs font-semibold uppercase tracking-[0.1em] text-navy";
const primary = "inline-flex min-h-11 items-center justify-center rounded-full bg-navy px-5 font-semibold text-white hover:bg-navy/90";
const outline = "inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-5 font-semibold text-navy hover:bg-lavender";

// ---------------------------------------------------------------------------

export function QuickQuestion({ id, prompt, options, correct, explanation }: { id: string; prompt: string; options: { n: string; text: string }[]; correct: string; explanation: string }) {
  const [picked, setPicked] = useState("");
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const name = `q-${id}`;
  const right = options.find((o) => o.n === correct);
  return (
    <section className={card} aria-labelledby={`${name}-prompt`}>
      <p className={kicker}>Quick question</p>
      <form
        className="mt-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!picked) return setError("Choose an answer first.");
          setChecked(true);
        }}
      >
        <fieldset>
          <legend id={`${name}-prompt`} className="whitespace-pre-line text-lg font-semibold leading-relaxed">
            {prompt}
          </legend>
          <div className="mt-3 grid gap-2">
            {options.map((o) => {
              const mark = checked && (o.n === correct ? "bg-mint ring-2 ring-mint-ink/40" : o.n === picked ? "bg-peach" : "");
              return (
                <label key={o.n} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border border-line p-3 ${mark || "hover:bg-canvas"}`}>
                  <input
                    type="radio"
                    name={name}
                    value={o.n}
                    checked={picked === o.n}
                    disabled={checked}
                    onChange={() => {
                      setPicked(o.n);
                      setError("");
                    }}
                    className="mt-1 size-5 shrink-0 accent-brand"
                  />
                  <span className="leading-relaxed">{o.text}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {error && <p className="mt-2 text-sm font-semibold text-ink">{error}</p>}
        <div role="status" className="empty:hidden">
          {checked && (
            <div className={`mt-4 rounded-2xl p-4 ${picked === correct ? "bg-mint" : "bg-peach"}`}>
              <p className="font-bold">{picked === correct ? "That's right." : `Not quite. The answer is "${right?.text}".`}</p>
              {explanation && <p className="mt-1 whitespace-pre-line leading-relaxed">{explanation}</p>}
            </div>
          )}
        </div>
        <div className="mt-4">
          {checked ? (
            <button
              type="button"
              className={outline}
              onClick={() => {
                setChecked(false);
                setPicked("");
              }}
            >
              Try again
            </button>
          ) : (
            <button type="submit" className={primary}>
              Check my answer
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------------------

export function YourChoice({ id, prompt, options }: { id: string; prompt: string; options: { n: string; text: string; response: string }[] }) {
  const [picked, setPicked] = useState("");
  const chosen = options.find((o) => o.n === picked);
  return (
    <section className="rounded-3xl bg-hero-lavender p-5 sm:p-6" aria-labelledby={`choice-${id}`}>
      <p className={kicker}>Your choice</p>
      <p id={`choice-${id}`} className="mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed">
        {prompt}
      </p>
      <div className="mt-3 grid gap-2" role="group" aria-label="Choices">
        {options.map((o) => (
          <button
            key={o.n}
            type="button"
            aria-pressed={picked === o.n}
            onClick={() => setPicked(o.n)}
            className={`min-h-11 rounded-2xl border p-3 text-left font-semibold leading-relaxed ${
              picked === o.n ? "border-navy bg-navy text-white" : "border-line bg-white text-ink hover:bg-canvas"
            }`}
          >
            {o.text}
          </button>
        ))}
      </div>
      <div role="status" className="empty:hidden">
        {chosen && (
          <div className="mt-4 rounded-2xl bg-white p-4">
            <p className="text-sm font-semibold text-muted">You chose: {chosen.text}</p>
            <p className="mt-1 whitespace-pre-line leading-relaxed text-ink">{chosen.response}</p>
            <p className="mt-2 text-sm text-muted">Pick another choice to see what happens.</p>
          </div>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------

/** The same order on the server and in the browser, but not the order they were typed in. */
export function shuffled<T>(items: T[], seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function SortIt({ id, prompt, groupA, groupB, itemsA, itemsB, explanation }: { id: string; prompt: string; groupA: string; groupB: string; itemsA: string[]; itemsB: string[]; explanation: string }) {
  const cards = useMemo(() => shuffled([...itemsA.map((text) => ({ text, group: "a" })), ...itemsB.map((text) => ({ text, group: "b" }))], id), [id, itemsA, itemsB]);
  const [placed, setPlaced] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const score = cards.filter((c, i) => placed[i] === c.group).length;
  return (
    <section className={card} aria-labelledby={`sort-${id}`}>
      <p className={kicker}>Sort it</p>
      <p id={`sort-${id}`} className="mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed">
        {prompt}
      </p>
      <form
        className="mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (Object.keys(placed).length < cards.length) return setError("Put every card in a group first.");
          setChecked(true);
        }}
      >
        <ul className="grid gap-2">
          {cards.map((c, i) => {
            const ok = placed[i] === c.group;
            return (
              <li key={i}>
                <fieldset className={`grid gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${checked ? (ok ? "bg-mint" : "bg-peach") : ""}`}>
                  <legend className="sr-only">{c.text}</legend>
                  <span aria-hidden="true" className="font-semibold leading-relaxed">
                    {c.text}
                  </span>
                  <span className="flex flex-wrap gap-2">
                    {[
                      { v: "a", label: groupA },
                      { v: "b", label: groupB },
                    ].map((g) => (
                      <label
                        key={g.v}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 ${
                          placed[i] === g.v ? "bg-navy text-white ring-navy" : "bg-white text-ink ring-line hover:bg-canvas"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`sort-${id}-${i}`}
                          value={g.v}
                          checked={placed[i] === g.v}
                          disabled={checked}
                          onChange={() => {
                            setPlaced({ ...placed, [i]: g.v });
                            setError("");
                          }}
                          className="sr-only"
                        />
                        {g.label}
                      </label>
                    ))}
                  </span>
                  {checked && <span className="text-sm font-semibold sm:col-span-2">{ok ? "✓ Right" : `✗ This one is "${c.group === "a" ? groupA : groupB}"`}</span>}
                </fieldset>
              </li>
            );
          })}
        </ul>
        {error && <p className="mt-2 text-sm font-semibold text-ink">{error}</p>}
        <div role="status" className="empty:hidden">
          {checked && (
            <div className="mt-4 rounded-2xl bg-lavender p-4">
              <p className="font-bold">
                {score} of {cards.length} right{score === cards.length ? ". Well done." : "."}
              </p>
              {explanation && <p className="mt-1 whitespace-pre-line leading-relaxed">{explanation}</p>}
            </div>
          )}
        </div>
        <div className="mt-4">
          {checked ? (
            <button
              type="button"
              className={outline}
              onClick={() => {
                setChecked(false);
                setPlaced({});
              }}
            >
              Try again
            </button>
          ) : (
            <button type="submit" className={primary}>
              Check my answers
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

// ---------------------------------------------------------------------------

export type Scene = { image: string; alt: string; audio: string; script: string };

/** Seconds to show a scene that has no recording: long enough to read its script. */
const readingTime = (text: string) => Math.max(4, Math.round(text.split(/\s+/).filter(Boolean).length / 2.5));

/**
 * A narrated story: scenes with a picture, a voice recording and captions,
 * played one after another. Learners can pause, go back, jump to a scene,
 * turn captions off, or read the whole script instead.
 */
const src = (mediaId: string) => `/api/course-media/${mediaId}`;

export function NarratedStory({ id, title, intro, scenes }: { id: string; title: string; intro: string; scenes: Scene[] }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [ended, setEnded] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const headingId = `story-${id}`;
  const scene = scenes[at];
  const last = at === scenes.length - 1;

  const next = () => {
    if (last) {
      setPlaying(false);
      setEnded(true);
    } else setAt(at + 1);
  };

  // Play the current scene's recording, or wait long enough to read it.
  useEffect(() => {
    const el = audio.current;
    if (!playing) {
      el?.pause();
      return;
    }
    if (scene.audio && el) {
      el.play().catch(() => setPlaying(false));
      return;
    }
    const t = window.setTimeout(next, readingTime(scene.script) * 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, at]);

  const go = (i: number) => {
    setEnded(false);
    setAt(Math.max(0, Math.min(scenes.length - 1, i)));
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-white" aria-labelledby={headingId}>
      <div className="p-5 pb-3 sm:p-6 sm:pb-3">
        <p className={kicker}>Story</p>
        <h3 id={headingId} className="mt-1 text-xl font-bold">
          {title || "Watch the story"}
        </h3>
        {intro && <p className="mt-1 leading-relaxed text-ink">{intro}</p>}
      </div>
      <div className="relative bg-deep-bg">
        {scene.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src(scene.image)} alt={scene.alt} className="aspect-video w-full object-contain" />
        ) : (
          <div className="grid aspect-video place-items-center bg-hero-lavender p-6 text-center text-xl font-semibold leading-relaxed text-ink">
            <p className="max-w-[40ch] whitespace-pre-line">{scene.script}</p>
          </div>
        )}
        {ended && (
          <div className="absolute inset-0 grid place-items-center bg-navy/80 p-4 text-center text-white">
            <div>
              <p className="text-xl font-bold">The end</p>
              <button
                type="button"
                onClick={() => {
                  go(0);
                  setPlaying(true);
                }}
                className="mt-3 inline-flex min-h-11 items-center rounded-full bg-white px-5 font-semibold text-navy"
              >
                Watch again
              </button>
            </div>
          </div>
        )}
      </div>
      {scene.audio && <audio ref={audio} key={scene.audio} src={src(scene.audio)} preload="auto" onEnded={() => playing && next()} />}
      {captions && scene.image && scene.script && (
        <p className="border-b border-line bg-canvas px-5 py-3 text-center text-lg leading-relaxed text-ink sm:px-6">{scene.script}</p>
      )}
      <div className="flex flex-wrap items-center gap-2 p-4 sm:px-6">
        <button
          type="button"
          onClick={() => {
            if (ended) go(0);
            setPlaying(!playing);
          }}
          className={primary}
        >
          {playing ? "Pause" : at === 0 && !ended ? "Play the story" : "Play"}
        </button>
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} className={`${outline} disabled:opacity-40`} aria-label="Previous scene">
          ←
        </button>
        <button type="button" onClick={() => go(at + 1)} disabled={last} className={`${outline} disabled:opacity-40`} aria-label="Next scene">
          →
        </button>
        <span className="text-sm font-semibold text-muted" aria-live="polite">
          Scene {at + 1} of {scenes.length}
        </span>
        <label className="ml-auto inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={captions} onChange={(e) => setCaptions(e.target.checked)} className="size-5 accent-brand" />
          Captions
        </label>
      </div>
      {scenes.length > 1 && (
        <ol className="flex flex-wrap gap-1.5 px-4 pb-4 sm:px-6" aria-label="Scenes">
          {scenes.map((_, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to scene ${i + 1}`}
                aria-current={i === at ? "step" : undefined}
                className={`grid size-11 place-items-center rounded-full text-sm font-semibold ${i === at ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-lavender"}`}
              >
                {i + 1}
              </button>
            </li>
          ))}
        </ol>
      )}
      <details className="border-t border-line px-5 py-3 sm:px-6">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-navy">Read the story instead</summary>
        <ol className="mt-2 grid gap-2 pb-2">
          {scenes.map((s, i) => (
            <li key={i} className="leading-relaxed text-ink">
              <span className="font-semibold">Scene {i + 1}. </span>
              {s.script || s.alt}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
