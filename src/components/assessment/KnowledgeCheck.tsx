"use client";
import { Buggle } from "@/components/Buggle";
import { POINTS } from "@/lib/points";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AskBuggle } from "./AskBuggle";
type Question = {
  id: string;
  prompt: string;
  options: { id: string; text: string }[];
};
type Result = {
  id: string;
  correct_count: number;
  passed: boolean;
  created_at: string;
  feedback: {
    id: string;
    prompt: string;
    correct: boolean;
    answer: string;
    expected: string;
    explanation: string;
  }[];
};
const button =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-navy px-5 py-3 font-semibold text-white hover:bg-brand-deep disabled:opacity-50";
export function KnowledgeCheck({
  slug,
  signedIn,
  endpoint = `/api/assessments/${slug}`,
  kicker = "Step 2 · Check it",
  title = "Knowledge check",
  intro = "Check what you’ve learned and review the answers afterwards.",
  noun = "knowledge check",
  afterPass,
  discuss,
  points = { firstTry: POINTS.checkFirstTry, later: POINTS.check },
}: {
  /** Points for passing the first time (rewards). Shown once, when earned. */
  points?: { firstTry: number; later: number };
  slug: string;
  signedIn: boolean;
  /** API base for loading questions and posting submissions. */
  endpoint?: string;
  kicker?: string;
  title?: string;
  intro?: string;
  noun?: string;
  /** Shown once the learner has passed, e.g. a link to their certificate. */
  afterPass?: ReactNode;
  /** Shown after any result, right or wrong: a way into the forum. */
  discuss?: ReactNode;
}) {
  const [questions, setQuestions] = useState<Question[]>([]),
    [answers, setAnswers] = useState<Record<string, string>>({}),
    [result, setResult] = useState<Result | null>(null),
    [everPassed, setEverPassed] = useState(false),
    // Null means unlimited tries (or already passed).
    [attemptsLeft, setAttemptsLeft] = useState<number | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [used, setUsed] = useState(0),
    [earned, setEarned] = useState<number | null>(null);
  const key = useRef<string>("");
  const [submitted, setSubmitted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  async function load() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(endpoint, {
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setQuestions(data.questions);
      setResult(data.latest);
      setEverPassed(data.passed);
      setAttemptsLeft(data.attemptsLeft ?? null);
      setUsed(data.attemptsUsed ?? 0);
      setSubmitted(false);
      key.current = crypto.randomUUID();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Could not load the knowledge check.",
      );
    } finally {
      setBusy(false);
    }
  }
  // Coming from "Take the knowledge check" (for example in the text version)
  // lands on #knowledge-check: open it, so there's no second button to press.
  useEffect(() => {
    const openFromLink = () => {
      if (window.location.hash === "#knowledge-check") void load();
    };
    openFromLink();
    window.addEventListener("hashchange", openFromLink);
    return () => window.removeEventListener("hashchange", openFromLink);
    // load is recreated each render; this only needs to run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setSubmitted(true);
    try {
      const response = await fetch(`${endpoint}/submissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          version: 1,
          submissionKey: key.current,
          answers,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setResult(data);
      if (data.passed && !everPassed) setEarned(used === 0 ? points.firstTry : points.later);
      setUsed((n) => n + 1);
      if (data.passed) {
        setEverPassed(true);
        setAttemptsLeft(null);
      } else setAttemptsLeft((left) => (left == null ? null : Math.max(0, left - 1)));
      requestAnimationFrame(() => heading.current?.focus());
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Could not confirm your result. Retry the same submission.",
      );
    } finally {
      setBusy(false);
    }
  }
  function retry() {
    setAnswers({});
    setResult(null);
    setMessage("");
    setSubmitted(false);
    key.current = crypto.randomUUID();
    requestAnimationFrame(() => heading.current?.focus());
  }
  return (
    <section
      id="knowledge-check"
      aria-labelledby="check-title"
      className="mt-7 scroll-mt-24 rounded-[2rem] border border-line bg-white p-5 sm:p-8"
    >
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">
        {kicker}
      </p>
      <h2
        id="check-title"
        ref={heading}
        tabIndex={-1}
        className="mt-1 text-2xl font-bold"
      >
        {title}
      </h2>
      <p className="mt-3 leading-relaxed">{intro}</p>
      {!signedIn && (
        <p className="mt-3 rounded-xl bg-canvas px-4 py-3 text-sm leading-relaxed">
          No account needed. Your results are kept for you on this device. Sign
          up whenever you want to save your progress or get your certificate.
        </p>
      )}
      <>
          {!questions.length && (
            <button
              className={button + " mt-5"}
              disabled={busy}
              onClick={() => void load()}
            >
              {busy ? "Loading…" : `Open the ${noun}`}
            </button>
          )}
          {everPassed && (
            <div className="mt-5 rounded-xl bg-mint p-4">
              <p className="font-semibold">
                ✓ You have passed{" "}
                {noun === "knowledge check" ? "this lesson’s knowledge check" : `the ${noun}`}
                . Your verified pass stays recorded if you practise again.
              </p>
              {afterPass}
            </div>
          )}
          {result ? (
            <div className="mt-5">
              <div className="flex items-center gap-3">
                <Buggle mood={result.passed ? "cheer" : "happy"} size="sm" />
                <div>
                  <p className="text-xl font-bold">
                    {result.passed
                      ? `${noun.charAt(0).toUpperCase()}${noun.slice(1)} passed`
                      : "Review your answers"}
                  </p>
                  {!result.passed && (
                    <p className="text-sm text-muted">Choose an answer below to see why it was right or wrong.</p>
                  )}
                </div>
              </div>
              {result.passed && earned != null && (
                <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-lavender px-3 py-1 text-sm font-semibold text-navy">
                  <span aria-hidden="true" className="inline-block motion-safe:animate-[badge-pop_0.5s_ease-out]">
                    ⭐
                  </span>
                  +{earned} points{earned === points.firstTry && points.firstTry !== points.later ? " for passing on your first try" : ""} ·{" "}
                  <a href="/leaderboard" className="underline underline-offset-4">
                    leaderboard
                  </a>
                </p>
              )}
              <p className="mt-2">
                {result.correct_count} of {result.feedback.length} correct ·{" "}
                {Math.round((result.correct_count / result.feedback.length) * 100)}%
              </p>
              <ol className="mt-5 space-y-4">
                {result.feedback.map((f, i) => (
                  <li key={f.id} className="rounded-xl border border-line p-4">
                    <h3 className="font-semibold">
                      {i + 1}. {f.prompt}
                    </h3>
                    <p className={`mt-2 font-semibold ${f.correct ? "text-teal" : "text-navy"}`}>
                      {f.correct ? "✓ Right" : "✗ Wrong"}
                    </p>
                    <p className="mt-2">My answer: {f.answer}</p>
                    {!f.correct && (
                      <p className="mt-2">Expected answer: {f.expected}</p>
                    )}
                    <AskBuggle correct={f.correct} explanation={f.explanation} />
                  </li>
                ))}
              </ol>
              {attemptsLeft === 0 && !everPassed ? (
                <p className="mt-5 rounded-xl bg-peach p-4 leading-relaxed">
                  You&apos;ve used all your tries for this {noun}. Contact Buggle Learn
                  support to ask for another go.
                </p>
              ) : (
                <>
                  {attemptsLeft != null && !everPassed && (
                    <p className="mt-5 text-sm font-semibold text-navy">
                      {attemptsLeft} {attemptsLeft === 1 ? "try" : "tries"} left
                    </p>
                  )}
                  <button className={button + " mt-5"} onClick={retry}>
                    {result.passed
                      ? `Practise this ${noun} again`
                      : "Retry this assessment"}
                  </button>
                </>
              )}
              {discuss}
            </div>
          ) : (
            questions.length > 0 && (
              <form onSubmit={submit} className="mt-6">
                <fieldset disabled={busy || submitted} className="space-y-7">
                  {questions.map((q, i) => (
                    <fieldset key={q.id}>
                      <legend className="font-semibold">
                        {i + 1}. {q.prompt}
                      </legend>
                      <div className="mt-3 space-y-2">
                        {q.options.map((option) => (
                          <label
                            key={option.id}
                            className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-line p-3 hover:bg-lavender"
                          >
                            <input
                              className="mt-1 size-5 shrink-0 accent-teal"
                              required
                              type="radio"
                              name={q.id}
                              value={option.id}
                              checked={answers[q.id] === option.id}
                              onChange={() =>
                                setAnswers({ ...answers, [q.id]: option.id })
                              }
                            />
                            <span>{option.text}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </fieldset>
                <button
                  type="submit"
                  disabled={busy}
                  className={button + " mt-6"}
                >
                  {busy
                    ? "Saving and checking…"
                    : submitted
                      ? "Retry the same submission"
                      : `Submit ${noun}`}
                </button>
                {submitted && !busy && message && (
                  <p className="mt-3 text-sm">
                    Your answers are held while this submission is unresolved,
                    so retrying cannot accidentally change or duplicate it.
                  </p>
                )}
              </form>
            )
          )}
      </>
      {message && (
        <p role="alert" className="mt-4 rounded-xl bg-peach p-4">
          {message}
        </p>
      )}
    </section>
  );
}
