"use client";
// Builds a narrated story, scene by scene: a picture, a voice recording and
// the script (which becomes the captions). The scenes are kept in one hidden
// field, so the surrounding block form saves them like any other block.
import { useEffect, useRef, useState } from "react";
import { MediaUpload } from "./MediaUpload";

type Scene = { key: string; image: string; alt: string; audio: string; script: string };
const small = "inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-3 text-sm font-semibold text-navy hover:bg-lavender disabled:opacity-40";
const input = "min-h-11 w-full rounded-2xl border border-line bg-white px-3 py-2 text-base text-ink";
let counter = 0;
const newKey = () => `s${Date.now().toString(36)}${counter++}`;

export function StoryEditor({ actor, course, scenes: initial, max }: { actor: string; course: string; scenes: Omit<Scene, "key">[]; max: number }) {
  const [scenes, setScenes] = useState<Scene[]>(() =>
    (initial.length ? initial : [{ image: "", alt: "", audio: "", script: "" }]).map((s) => ({ ...s, key: newKey() })),
  );
  const field = useRef<HTMLInputElement>(null);
  const first = useRef(true);

  // Adding, removing or moving a scene counts as a change to save.
  const shape = scenes.map((s) => s.key).join();
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    field.current?.form?.dispatchEvent(new Event("input", { bubbles: true }));
  }, [shape]);

  const update = (i: number, change: Partial<Scene>) => setScenes((all) => all.map((s, j) => (j === i ? { ...s, ...change } : s)));
  const move = (i: number, by: number) =>
    setScenes((all) => {
      const next = [...all];
      const [s] = next.splice(i, 1);
      next.splice(i + by, 0, s);
      return next;
    });

  return (
    <div className="grid gap-3">
      <input ref={field} type="hidden" name="scenes" value={JSON.stringify(scenes.map((s) => ({ image: s.image, alt: s.alt, audio: s.audio, script: s.script })))} />
      <p className="text-sm text-muted">
        Each scene shows a picture while its recording plays, with the script as captions. Scenes without a recording stay on screen long enough to read.
      </p>
      <ol className="grid gap-3">
        {scenes.map((s, i) => (
          <li key={s.key} className="grid gap-3 rounded-2xl border border-line bg-white p-3" aria-label={`Scene ${i + 1}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold">Scene {i + 1}</p>
              <div className="flex flex-wrap gap-1">
                <button type="button" className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move scene ${i + 1} up`}>
                  ↑
                </button>
                <button type="button" className={small} disabled={i === scenes.length - 1} onClick={() => move(i, 1)} aria-label={`Move scene ${i + 1} down`}>
                  ↓
                </button>
                <button type="button" className={small} disabled={scenes.length === 1} onClick={() => setScenes((all) => all.filter((_, j) => j !== i))}>
                  Remove<span className="sr-only"> scene {i + 1}</span>
                </button>
              </div>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="grid content-start gap-2">
                <MediaUpload actor={actor} course={course} want="image" label={`Scene ${i + 1} picture`} hint="up to 10 MB" value={s.image} alt={s.alt} onChange={(id) => update(i, { image: id })} />
                <label className="grid gap-1 text-sm font-semibold">
                  Describe the picture
                  <input value={s.alt} onChange={(e) => update(i, { alt: e.target.value })} maxLength={300} className={input} />
                </label>
              </div>
              <div className="grid content-start gap-2">
                <MediaUpload actor={actor} course={course} want="audio" record label={`Scene ${i + 1} voice`} hint="record or upload" value={s.audio} onChange={(id) => update(i, { audio: id })} />
                <label className="grid gap-1 text-sm font-semibold">
                  Script <span className="font-normal text-muted">What the voice says. Shown as captions.</span>
                  <textarea value={s.script} onChange={(e) => update(i, { script: e.target.value })} rows={4} maxLength={2000} className={input} />
                </label>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className={`${small} justify-self-start`}
        disabled={scenes.length >= max}
        onClick={() => setScenes((all) => [...all, { key: newKey(), image: "", alt: "", audio: "", script: "" }])}
      >
        + Add a scene
      </button>
    </div>
  );
}
