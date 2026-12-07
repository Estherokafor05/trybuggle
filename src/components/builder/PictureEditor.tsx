"use client";
// Builds an "Explore a picture" block: upload a picture, click it to add
// numbered points, and give each point a name and an explanation. Points can
// also be placed by typing how far across and down they are, for keyboard
// users. Everything is kept in hidden fields, so the block form saves it.
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { MediaUpload } from "./MediaUpload";

type P = { key: string; x: number; y: number; label: string; body: string };
const small = "inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-3 text-sm font-semibold text-navy hover:bg-lavender disabled:opacity-40";
const input = "min-h-11 w-full rounded-2xl border border-line bg-white px-3 py-2 text-base text-ink";
let counter = 0;
const newKey = () => `p${Date.now().toString(36)}${counter++}`;

export function PictureEditor({
  actor,
  course,
  mediaId: initialMedia,
  alt,
  points: initial,
  max,
}: {
  actor: string;
  course: string;
  mediaId: string;
  alt: string;
  points: { x: number; y: number; label: string; body: string }[];
  max: number;
}) {
  const [media, setMedia] = useState(initialMedia);
  const [points, setPoints] = useState<P[]>(() => initial.map((p) => ({ ...p, key: newKey() })));
  const field = useRef<HTMLInputElement>(null);
  const first = useRef(true);
  const focusLabel = useRef<string | null>(null);

  // Adding, moving or removing a point counts as a change to save.
  const shape = points.map((p) => `${p.key}:${p.x}:${p.y}`).join() + media;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    field.current?.form?.dispatchEvent(new Event("input", { bubbles: true }));
    if (focusLabel.current) {
      document.getElementById(focusLabel.current)?.focus();
      focusLabel.current = null;
    }
  }, [shape]);

  const update = (i: number, change: Partial<P>) => setPoints((all) => all.map((p, j) => (j === i ? { ...p, ...change } : p)));
  const add = (x: number, y: number) => {
    if (points.length >= max) return;
    const key = newKey();
    focusLabel.current = `point-${key}-label`;
    setPoints((all) => [...all, { key, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, label: "", body: "" }]);
  };
  const place = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    add(((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100);
  };

  return (
    <div className="grid gap-3">
      <input ref={field} type="hidden" name="points" value={JSON.stringify(points.map(({ x, y, label, body }) => ({ x, y, label, body })))} />
      <MediaUpload actor={actor} course={course} want="image" label="Picture" hint="PNG, JPEG, GIF or WebP." name="mediaId" value={media} onChange={setMedia} alt={alt} />
      {media && (
        <div className="grid gap-2">
          <p className="text-sm font-semibold">
            Click the picture to add a point{" "}
            <span className="font-normal text-muted">
              ({points.length} of {max}). Or use &quot;Add a point&quot; and type where it goes.
            </span>
          </p>
          {/* Clicking places a point; the "Add a point" button does the same from the keyboard. */}
          <div className={`relative overflow-hidden rounded-2xl border border-line bg-canvas ${points.length < max ? "cursor-crosshair" : ""}`} onClick={place}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/course-media/${media}`} alt="" className="block h-auto w-full select-none" draggable={false} />
            {points.map((p, i) => (
              <span
                key={p.key}
                aria-hidden="true"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                className="pointer-events-none absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-navy font-bold text-white shadow-md"
              >
                {i + 1}
              </span>
            ))}
          </div>
          <button type="button" className={`${small} justify-self-start`} disabled={points.length >= max} onClick={() => add(50, 50)}>
            + Add a point
          </button>
        </div>
      )}
      {points.length > 0 && (
        <ol className="grid gap-3">
          {points.map((p, i) => (
            <li key={p.key} className="grid gap-3 rounded-2xl border border-line bg-white p-3" aria-label={`Point ${i + 1}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold">Point {i + 1}</p>
                <button type="button" className={small} onClick={() => setPoints((all) => all.filter((_, j) => j !== i))}>
                  Remove<span className="sr-only"> point {i + 1}</span>
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_7rem_7rem]">
                <label className="grid gap-1 text-sm font-semibold">
                  Name
                  <input id={`point-${p.key}-label`} maxLength={80} value={p.label} onChange={(e) => update(i, { label: e.target.value })} className={input} />
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  Across (%)
                  <input type="number" min={0} max={100} step="any" value={p.x} onChange={(e) => update(i, { x: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} className={input} />
                </label>
                <label className="grid gap-1 text-sm font-semibold">
                  Down (%)
                  <input type="number" min={0} max={100} step="any" value={p.y} onChange={(e) => update(i, { y: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} className={input} />
                </label>
              </div>
              <label className="grid gap-1 text-sm font-semibold">
                What learners find out
                <textarea rows={2} maxLength={600} value={p.body} onChange={(e) => update(i, { body: e.target.value })} className={input} />
              </label>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
