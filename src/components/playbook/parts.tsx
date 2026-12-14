"use client";
// Building blocks for playbook screens: answers that save as you type, the
// save status, hints, the live milestone bar and each step's footer.
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { actions, BASE, fill, missingText, steps, ui } from "@/content/career-playbook";
import { missingFor } from "@/lib/playbook/rules";
import { MilestoneBar } from "./MilestoneBar";
import { usePlaybook } from "./PlaybookProvider";

export const inputClass =
  "mt-2 w-full rounded-xl border-2 border-navy/30 bg-white px-3 py-2.5 text-base text-ink focus-visible:outline-2 focus-visible:outline-brand-deep";
export const card = "rounded-3xl border border-line bg-white p-5 sm:p-6";
export const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy px-6 py-3 font-semibold text-white hover:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
export const secondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-navy/25 bg-white px-5 py-2.5 text-sm font-semibold text-navy hover:bg-lavender focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** A typed answer, saved as you type. */
export function AnswerField({
  answerKey,
  label,
  hint,
  multiline = false,
  autoComplete,
}: {
  answerKey: string;
  label: ReactNode;
  hint?: string;
  multiline?: boolean;
  autoComplete?: string;
}) {
  const { answer, setAnswer } = usePlaybook();
  const id = useId();
  const value = answer(answerKey);
  const common = {
    id,
    value: typeof value === "string" ? value : "",
    onChange: (e: { target: { value: string } }) => setAnswer(answerKey, e.target.value.slice(0, 5000)),
    "aria-describedby": hint ? `${id}-hint` : undefined,
    className: inputClass,
  };
  return (
    <div>
      <label htmlFor={id} className="block font-semibold text-ink">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {multiline ? <textarea rows={4} {...common} /> : <input type="text" autoComplete={autoComplete} {...common} />}
    </div>
  );
}

/** "If you are stuck" questions, folded away until wanted. */
export function Hints({ label, questions }: { label: string; questions: string[] }) {
  return (
    <details className="rounded-2xl bg-lavender/60 p-4">
      <summary className="cursor-pointer font-semibold text-navy">{label}</summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink">
        {questions.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ul>
    </details>
  );
}

export function SaveStatus() {
  const { status } = usePlaybook();
  const text = { saved: ui.saved, saving: ui.saving, offline: ui.offline, failed: ui.saveFailed }[status];
  const warn = status === "offline" || status === "failed";
  return (
    <p
      role="status"
      aria-live="polite"
      className={`text-sm ${warn ? "rounded-xl bg-peach px-3 py-2 text-ink" : "text-muted"}`}
    >
      {text}
    </p>
  );
}

export function LiveMilestones({ current }: { current?: number }) {
  return <MilestoneBar completed={usePlaybook().state.completed} current={current} />;
}

/** What's left to finish a step, the "Mark step complete" button, and links to the steps either side. */
export function StepFooter({ n }: { n: number }) {
  const { state, completeStep } = usePlaybook();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const finished = state.completed.includes(n);
  const missing = missingFor(n, state);
  const router = useRouter();
  const nextOpen = n < 9 && state.completed.includes(n);

  async function finish() {
    if (missing.length) {
      listRef.current?.focus();
      return;
    }
    setBusy(true);
    const result = await completeStep(n).catch(() => ({ error: "offline" }));
    setBusy(false);
    if ("ok" in result) {
      router.push(BASE + (n === 9 ? "/dashboard" : "/step/" + (n + 1)));
      return;
    } else setMessage(result.error === "offline" ? ui.offline : ui.saveFailed);
  }

  return (
    <div className="space-y-4">
      {!finished && (
        <div className={card}>
          {missing.length > 0 && (
            <div ref={listRef} tabIndex={-1} className="mb-4 focus-visible:outline-2 focus-visible:outline-brand-deep">
              <p className="font-semibold text-ink">{ui.stillToDo}</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-ink">
                {missing.map((m) => (
                  <li key={m}>{missingText[m]}</li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" onClick={finish} disabled={busy} className={primary}>
            {busy ? "Saving…" : n === 9 ? "Finish my playbook" : "Save and continue →"}
          </button>
        </div>
      )}
      {message && (
        <p role="status" className="rounded-2xl p-4 font-semibold bg-peach text-ink">
          {message}
        </p>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        {n > 1 ? (
          <Link href={`${BASE}/step/${n - 1}`} className={secondary}>
            ← {ui.previous}
          </Link>
        ) : (
          <span />
        )}
        {nextOpen && (
          <Link href={`${BASE}/step/${n + 1}`} className={primary}>
            {fill(ui.goTo, { next: n + 1 })} →
          </Link>
        )}
      </div>
    </div>
  );
}

export function StepHeading({ n }: { n: number }) {
  const step = steps[n - 1];
  if (n <= 2)
    return (
      <header className="playbook-grid rounded-3xl bg-brand-deep px-5 py-8 text-center text-white sm:p-10">
        <p className="inline-flex rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-brand-deep">
          {fill(ui.stepOf, { n })}
        </p>
        <h1 className="mx-auto mt-4 max-w-[24ch] font-display text-3xl font-bold leading-tight text-balance sm:text-4xl">
          {step.title}
        </h1>
        <p className="mx-auto mt-3 max-w-[55ch] leading-relaxed">{step.intro}</p>
        <a
          href="#ai-help"
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/75 px-5 py-2 font-semibold hover:bg-white/10 focus-visible:outline-white"
        >
          <span aria-hidden="true">✦</span>
          {ui.ai.label}
          <span aria-hidden="true">↓</span>
        </a>
      </header>
    );
  return (
    <header className="playbook-grid space-y-3 rounded-3xl bg-brand-deep p-6 text-white sm:p-9">
      <p className="inline-flex rounded-full bg-white px-4 py-1 text-sm font-semibold text-brand-deep">
        {fill(ui.stepOf, { n })}
      </p>
      <h1 className="font-display text-3xl font-bold text-balance sm:text-4xl">{step.title}</h1>
      <p className="max-w-[58ch] leading-relaxed">{actions[n - 3]}</p>
    </header>
  );
}
