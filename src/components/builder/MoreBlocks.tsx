"use client";
// More builder blocks for learners: an AI tool's reply that types itself out,
// putting cards in order, spotting the mistakes in a text, and exploring a
// picture point by point. Like the other practice blocks, nothing is scored.
import { useEffect, useMemo, useRef, useState } from "react";
import { spotParts, type Point } from "@/lib/builder-blocks";
import { shuffled } from "./InteractiveBlocks";

const card = "rounded-3xl border border-line bg-white p-5 sm:p-6";
const kicker = "text-xs font-semibold uppercase tracking-[0.1em] text-navy";
const primary = "inline-flex min-h-11 items-center justify-center rounded-full bg-navy px-5 font-semibold text-white hover:bg-navy/90";
const outline = "inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-white px-5 font-semibold text-navy hover:bg-lavender";
const small = "inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-lg font-bold text-navy hover:bg-lavender disabled:opacity-30";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// ---------------------------------------------------------------------------

/**
 * Someone asks an AI tool; the reply types itself out when the block comes
 * into view. Screen readers get the whole reply at once, and with reduced
 * motion it simply appears.
 */
export function AiReply({ id, tool, asker, prompt, reply, note }: { id: string; tool: string; asker: string; prompt: string; reply: string; note: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const [playing, setPlaying] = useState(false);
  const done = shown >= reply.length;

  useEffect(() => {
    // With reduced motion, or no way to tell when it's on screen, the whole reply shows at once.
    const el = box.current;
    if (reducedMotion() || !el || typeof IntersectionObserver === "undefined") {
      setShown(reply.length);
      return;
    }
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setPlaying(true);
          seen.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [reply]);

  useEffect(() => {
    if (!playing || done) return;
    // A little faster for long replies, so none takes much more than 8 seconds.
    const step = Math.max(2, Math.ceil(reply.length / 400));
    const t = window.setTimeout(() => setShown((n) => Math.min(reply.length, n + step)), 20);
    return () => window.clearTimeout(t);
  }, [playing, done, shown, reply.length]);

  return (
    <figure className="rounded-3xl bg-canvas p-4 sm:p-6" aria-labelledby={`ai-${id}`}>
      <p id={`ai-${id}`} className={kicker}>
        Asking {tool}
      </p>
      <div className="mt-3 flex justify-end">
        <div className="max-w-[85%] rounded-3xl rounded-br-md bg-lavender px-4 py-3">
          <p className="text-xs font-semibold text-muted">{asker}</p>
          <p className="mt-0.5 whitespace-pre-line leading-relaxed text-ink">{prompt}</p>
        </div>
      </div>
      <div ref={box} className="mt-3 flex justify-start">
        <div className="min-h-20 w-full max-w-[85%] rounded-3xl rounded-bl-md border border-line bg-white px-4 py-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-muted">
            <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-navy text-[10px] text-white">
              ✦
            </span>
            {tool}
          </p>
          <p className="sr-only">{reply}</p>
          <p aria-hidden="true" className="mt-1 whitespace-pre-line leading-relaxed text-ink">
            {reply.slice(0, shown)}
            {!done && <span className="ml-0.5 inline-block h-4 w-2 translate-y-0.5 animate-pulse rounded-sm bg-navy/60" />}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!done ? (
          <button type="button" className={outline} onClick={() => setShown(reply.length)}>
            Show the whole reply
          </button>
        ) : (
          !reducedMotion() && (
            <button
              type="button"
              className={outline}
              onClick={() => {
                setShown(0);
                setPlaying(true);
              }}
            >
              ↻ Play the reply again
            </button>
          )
        )}
      </div>
      {note && (
        <figcaption className="mt-4 rounded-2xl bg-mint p-4">
          <span className="font-bold text-navy">What to notice: </span>
          <span className="whitespace-pre-line leading-relaxed text-ink">{note}</span>
        </figcaption>
      )}
    </figure>
  );
}

// ---------------------------------------------------------------------------

/** Cards to put in the right order with ↑ and ↓, then check. */
export function PutInOrder({ id, prompt, items, explanation }: { id: string; prompt: string; items: string[]; explanation: string }) {
  const start = useMemo(() => {
    const order = shuffled(
      items.map((_, i) => i),
      id,
    );
    // Never start in the right order.
    return order.every((v, i) => v === i) ? [...order.slice(1), order[0]] : order;
  }, [id, items]);
  const [order, setOrder] = useState(start);
  const [checked, setChecked] = useState(false);
  const [said, setSaid] = useState("");
  const focusNext = useRef<string | null>(null);
  const right = order.filter((v, i) => v === i).length;

  useEffect(() => {
    if (!focusNext.current) return;
    const el = document.getElementById(focusNext.current) as HTMLButtonElement | null;
    focusNext.current = null;
    if (el && !el.disabled) el.focus();
  }, [order]);

  const move = (at: number, by: -1 | 1) => {
    const to = at + by;
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    [next[at], next[to]] = [next[to], next[at]];
    setOrder(next);
    setChecked(false);
    const card = next[to];
    // Keep focus on the card that moved; at the top or bottom, on its other button.
    const atEdge = (by === -1 && to === 0) || (by === 1 && to === next.length - 1);
    focusNext.current = `order-${id}-${card}-${atEdge ? (by === -1 ? "down" : "up") : by === -1 ? "up" : "down"}`;
    setSaid(`"${items[card]}" moved to position ${to + 1} of ${next.length}.`);
  };

  return (
    <section className={card} aria-labelledby={`order-${id}`}>
      <p className={kicker}>Put it in order</p>
      <p id={`order-${id}`} className="mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed">
        {prompt}
      </p>
      <p className="mt-1 text-sm text-muted">Use ↑ and ↓ to move each card, then check.</p>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
      <ol className="mt-3 grid gap-2">
        {order.map((card, i) => {
          const ok = card === i;
          return (
            <li
              key={card}
              className={`flex items-center gap-3 rounded-2xl border p-2 pl-3 ${checked ? (ok ? "border-mint-ink/30 bg-mint" : "border-line bg-peach") : "border-line bg-white"}`}
            >
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-white">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 leading-relaxed text-ink">
                {items[card]}
                {checked && <span className="block text-sm font-semibold">{ok ? "✓ In the right place" : "✗ Not here"}</span>}
              </span>
              <span className="flex shrink-0 gap-1">
                <button type="button" id={`order-${id}-${card}-up`} className={small} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move "${items[card]}" up`}>
                  ↑
                </button>
                <button
                  type="button"
                  id={`order-${id}-${card}-down`}
                  className={small}
                  disabled={i === order.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label={`Move "${items[card]}" down`}
                >
                  ↓
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <div role="status" className="empty:hidden">
        {checked && (
          <div className="mt-4 rounded-2xl bg-lavender p-4">
            <p className="font-bold">
              {right === items.length ? "All in the right order. Well done." : `${right} of ${items.length} in the right place. Move the others and check again.`}
            </p>
            {right === items.length && explanation && <p className="mt-1 whitespace-pre-line leading-relaxed">{explanation}</p>}
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={() => setChecked(true)}>
          Check the order
        </button>
        {checked && right < items.length && (
          <button
            type="button"
            className={outline}
            onClick={() => {
              setOrder(items.map((_, i) => i));
              setSaid("Showing the right order.");
            }}
          >
            Show me the right order
          </button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------

/** Splits plain text into sentences, keeping the spaces and line breaks. */
const sentences = (text: string) => text.match(/[^.!?\n]+(?:[.!?]+["')\]]*)?|[.!?]+|\n+/g) ?? [];

/**
 * A text with mistakes in it. Learners tap the parts they think are wrong,
 * then check: each mistake they found is explained, and any they missed.
 */
export function SpotMistakes({ id, prompt, text, explanation }: { id: string; prompt: string; text: string; explanation: string }) {
  // Every sentence and every mistake is a part learners can tap, so the
  // mistakes don't stand out before they are found.
  const pieces = useMemo(() => {
    const out: { text: string; why?: string; tappable: boolean }[] = [];
    for (const p of spotParts(text)) {
      if (p.kind === "mistake") out.push({ text: p.text, why: p.why, tappable: true });
      else for (const s of sentences(p.text)) out.push({ text: s, tappable: /\w/.test(s) });
    }
    return out;
  }, [text]);
  const total = pieces.filter((p) => p.why).length;
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const found = pieces.filter((p, i) => p.why && flagged.has(i)).length;
  const wrong = pieces.filter((p, i) => !p.why && flagged.has(i)).length;
  const toggle = (i: number) => {
    if (checked) return;
    const next = new Set(flagged);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setFlagged(next);
  };

  return (
    <section className={card} aria-labelledby={`spot-${id}`}>
      <p className={kicker}>Spot the mistakes</p>
      <p id={`spot-${id}`} className="mt-2 whitespace-pre-line text-lg font-semibold leading-relaxed">
        {prompt}
      </p>
      <p className="mt-1 text-sm text-muted">
        Tap the parts you think are wrong. There {total === 1 ? "is 1 mistake" : `are ${total} mistakes`}. Tap again to undo.
      </p>
      <div className="mt-3 whitespace-pre-line rounded-2xl bg-canvas p-4 text-lg leading-[2.4] text-ink">
        {pieces.map((p, i) => {
          if (!p.tappable) return <span key={i}>{p.text}</span>;
          const on = flagged.has(i);
          const tone = checked
            ? p.why
              ? on
                ? "bg-mint ring-2 ring-mint-ink/40"
                : "bg-peach ring-2 ring-navy/40 underline decoration-wavy"
              : on
                ? "bg-white line-through decoration-2 opacity-80"
                : ""
            : on
              ? "bg-peach ring-2 ring-navy"
              : "hover:bg-lavender";
          return (
            <span
              key={i}
              role="button"
              tabIndex={checked ? -1 : 0}
              aria-pressed={on}
              aria-disabled={checked || undefined}
              onClick={() => toggle(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggle(i);
                }
              }}
              className={`cursor-pointer rounded-lg px-1 py-2 [box-decoration-break:clone] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-deep ${tone}`}
            >
              {p.text}
            </span>
          );
        })}
      </div>
      <div role="status" className="empty:hidden">
        {checked && (
          <div className="mt-4 rounded-2xl bg-lavender p-4">
            <p className="font-bold">
              You found {found} of {total} {total === 1 ? "mistake" : "mistakes"}
              {wrong ? `, and tapped ${wrong} ${wrong === 1 ? "part that is" : "parts that are"} fine` : ""}.
            </p>
            <ol className="mt-3 grid gap-2">
              {pieces
                .map((p, i) => ({ ...p, i }))
                .filter((p) => p.why)
                .map((p) => (
                  <li key={p.i} className={`rounded-xl p-3 ${flagged.has(p.i) ? "bg-mint" : "bg-peach"}`}>
                    <p className="text-sm font-semibold">{flagged.has(p.i) ? "✓ You found:" : "✗ You missed:"}</p>
                    <p className="font-semibold">&ldquo;{p.text}&rdquo;</p>
                    <p className="mt-1 leading-relaxed">{p.why}</p>
                  </li>
                ))}
            </ol>
            {explanation && <p className="mt-3 whitespace-pre-line leading-relaxed">{explanation}</p>}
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
              setFlagged(new Set());
            }}
          >
            Try again
          </button>
        ) : (
          <button type="button" className={primary} onClick={() => setChecked(true)}>
            Check what I found
          </button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------

/** A picture with numbered points: tap one to learn about that part. */
export function ExplorePicture({ id, src, alt, title, points }: { id: string; src: string; alt: string; title: string; points: Point[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const show = (i: number) => {
    setOpen(i);
    setSeen((s) => new Set(s).add(i));
  };
  const point = open === null ? null : points[open];
  return (
    <section className={card} aria-labelledby={`pic-${id}`}>
      <p className={kicker}>Explore the picture</p>
      <p id={`pic-${id}`} className="mt-2 text-lg font-semibold leading-relaxed">
        {title || "Tap each number to find out more"}
      </p>
      <p className="mt-1 text-sm text-muted">
        {seen.size} of {points.length} points explored
      </p>
      <div className="relative mt-3 overflow-hidden rounded-2xl border border-line bg-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="block h-auto w-full" loading="lazy" />
        {points.map((p, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Point ${i + 1}: ${p.label}`}
            aria-pressed={open === i}
            aria-controls={`pic-${id}-detail`}
            onClick={() => show(i)}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            className={`absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white text-base font-bold shadow-md focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-deep ${
              open === i ? "bg-white text-navy ring-4 ring-navy" : seen.has(i) ? "bg-teal text-white" : "bg-navy text-white ring-4 ring-navy/25"
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div id={`pic-${id}-detail`} aria-live="polite" className="mt-3">
        {point ? (
          <div className="rounded-2xl bg-lavender p-4">
            <p className="font-bold text-navy">
              {open! + 1}. {point.label}
            </p>
            <p className="mt-1 whitespace-pre-line leading-relaxed text-ink">{point.body}</p>
            {points.length > 1 && (
              <button type="button" className={`${outline} mt-3`} onClick={() => show((open! + 1) % points.length)}>
                Next point →
              </button>
            )}
          </div>
        ) : (
          <p className="rounded-2xl bg-canvas p-4 text-ink">Tap a number on the picture to start.</p>
        )}
      </div>
      <details className="mt-3 rounded-2xl bg-canvas px-4 py-2">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-navy">Read all the points as a list</summary>
        <ol className="mb-2 grid gap-2">
          {points.map((p, i) => (
            <li key={i}>
              <span className="font-bold">
                {i + 1}. {p.label}:
              </span>{" "}
              {p.body}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

// ---------------------------------------------------------------------------

/**
 * Copies text to the clipboard. Where the browser won't allow it, the code is
 * selected instead, so learners can copy it themselves.
 */
function CopyButton({ text, what, select }: { text: string; what: string; select: () => void }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const t = window.setTimeout(() => setState("idle"), 2500);
    return () => window.clearTimeout(t);
  }, [state]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      select();
      setState("manual");
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 items-center justify-center rounded-full border border-deep-line px-4 text-sm font-semibold text-deep-ink hover:bg-white/10"
      >
        {state === "copied" ? "Copied" : `Copy ${what}`}
      </button>
      <span role="status" className="sr-only">
        {state === "copied" ? `${what[0].toUpperCase()}${what.slice(1)} copied` : state === "manual" ? "Selected. Press Ctrl+C, or Cmd+C on a Mac, to copy." : ""}
      </span>
      {state === "manual" && (
        <span aria-hidden="true" className="text-sm text-deep-muted">
          Selected: press Ctrl+C or Cmd+C
        </span>
      )}
    </>
  );
}

function selectAll(el: HTMLElement | null) {
  if (!el) return;
  const range = document.createRange();
  range.selectNodeContents(el);
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

const codePanel = "overflow-hidden rounded-3xl bg-deep-bg text-deep-ink";
const codeBar = "flex flex-wrap items-center justify-between gap-2 border-b border-deep-line px-4 py-2 sm:px-5";
// Scrolls sideways rather than wrapping, so indentation stays readable; it can
// be focused, so keyboard users can scroll it too.
const codeBody = "overflow-x-auto px-4 py-4 font-mono text-sm leading-relaxed sm:px-5 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-brand";

/** A piece of code or a file, with its name and a copy button. */
export function CodeBlock({ id, title, language, code, caption }: { id: string; title: string; language: string; code: string; caption: string }) {
  const pre = useRef<HTMLPreElement>(null);
  const name = title || language || "Code";
  return (
    <figure aria-labelledby={`code-${id}`}>
      <div className={codePanel}>
        <div className={codeBar}>
          <p id={`code-${id}`} className="min-w-0 truncate font-mono text-sm text-deep-muted">
            {name}
            {title && language && <span className="sr-only"> ({language})</span>}
          </p>
          <div className="flex items-center gap-3">
            <CopyButton text={code} what="code" select={() => selectAll(pre.current)} />
          </div>
        </div>
        <pre ref={pre} tabIndex={0} aria-label={`${name}, code`} className={codeBody}>
          <code>{code}</code>
        </pre>
      </div>
      {caption && <figcaption className="mt-2 text-sm text-muted">{caption}</figcaption>}
    </figure>
  );
}

/**
 * Commands to type in a terminal, each after a "$" that isn't copied, and
 * optionally what learners should see once they've run them.
 */
export function TerminalBlock({ id, title, commands, output, caption }: { id: string; title: string; commands: string; output: string; caption: string }) {
  const pre = useRef<HTMLPreElement>(null);
  const list = commands.split("\n").filter((l) => l.trim());
  const one = list.length === 1;
  return (
    <figure aria-labelledby={`term-${id}`}>
      <div className={codePanel}>
        <div className={codeBar}>
          <p id={`term-${id}`} className="min-w-0 truncate text-sm font-semibold text-deep-muted">
            {title || (one ? "Type this in your terminal" : "Type these in your terminal")}
          </p>
          <div className="flex items-center gap-3">
            <CopyButton text={list.join("\n")} what={one ? "command" : "commands"} select={() => selectAll(pre.current)} />
          </div>
        </div>
        {/* The "$" can't be selected, so selecting the commands to copy them by hand leaves it out. */}
        <pre ref={pre} tabIndex={0} aria-label={one ? "Command" : "Commands, one on each line"} className={codeBody}>
          {list.map((l, i) => (
            <span key={i} className="block">
              <span aria-hidden="true" className="select-none text-teal-light">
                ${" "}
              </span>
              {l}
            </span>
          ))}
        </pre>
        {output && (
          <div className="border-t border-deep-line">
            <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-[0.1em] text-deep-muted sm:px-5">What you should see</p>
            <pre tabIndex={0} aria-label="What you should see" className={`${codeBody} pt-2 text-deep-muted`}>
              <code>{output}</code>
            </pre>
          </div>
        )}
      </div>
      {caption && <figcaption className="mt-2 text-sm text-muted">{caption}</figcaption>}
    </figure>
  );
}
