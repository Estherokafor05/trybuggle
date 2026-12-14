"use client";
// Step 1: Audit your visibility today. Search first, then record the Day 0
// scores and review suggested improvements.
import { CopyButton } from "@/components/CopyButton";
import { fill, stepOne, ui } from "@/content/career-playbook";
import { baseline, baselineId, keys, priorities, searchCheckId } from "@/lib/playbook/rules";
import { ACCURACY, type Area } from "@/lib/playbook/schema";
import { AnswerField, card, Hints, inputClass, secondary, StepFooter, StepHeading } from "./parts";
import { Assistant } from "./Assistant";
import { usePlaybook } from "./PlaybookProvider";

const today = () => new Date().toISOString().slice(0, 10);

function Details() {
  return (
    <div className="mt-5">
      <h3 className="font-display text-lg font-bold text-ink">
        {ui.details}
      </h3>
      <p className="mt-1 text-muted">{ui.detailsHint}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <AnswerField answerKey={keys.name} label={ui.name} autoComplete="name" />
        <AnswerField answerKey={keys.role} label={ui.role} autoComplete="organization-title" />
        <AnswerField answerKey={keys.city} label={ui.city} autoComplete="address-level2" />
      </div>
    </div>
  );
}

function AreaScore({ area, label, five, highlight }: { area: Area; label: string; five: string; highlight: boolean }) {
  const { row, updateRow } = usePlaybook();
  const id = baselineId(area);
  const saved = row("self_scores", id);
  const save = (changes: { score?: number; notes?: string }) => updateRow("self_scores", id, { cycle: 1, day: 0, area, ...changes });
  const picked = ui.scoring.levels.find((l) => l.n === saved?.score);
  return (
    <li className={`rounded-2xl border p-4 ${highlight ? "border-brand bg-lavender/50" : "border-line"}`}>
      <fieldset>
        <legend className="font-semibold text-ink">{label}</legend>
        <p className="mt-1 text-sm text-muted">
          {stepOne.fiveLabel}: {five}
        </p>
        <p className="sr-only">{stepOne.scoreLabel}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {ui.scoring.levels.map(({ n: score, label: level, text }) => (
            <label key={score} title={`${score} ${level}: ${text}`} className="relative cursor-pointer">
              <input
                type="radio"
                name={`score-${area}`}
                value={score}
                checked={saved?.score === score}
                onChange={() => save({ score })}
                className="peer absolute inset-0 cursor-pointer opacity-0"
              />
              <span className="flex size-11 items-center justify-center rounded-full border-2 border-navy/30 bg-white font-bold text-ink peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-deep">
                {score}
              </span>
              <span className="sr-only"> {level}</span>
            </label>
          ))}
        </div>
        {/* What the chosen number means, in words. */}
        <p aria-live="polite" className={`mt-2 text-sm ${picked ? "font-semibold text-navy" : "text-muted"}`}>
          {picked ? `${picked.n} ${picked.label}: ${picked.text}` : ui.notScored}
        </p>
      </fieldset>
      <label htmlFor={`notes-${area}`} className="mt-3 block text-sm font-semibold text-ink">
        {stepOne.notesLabel}
        <span className="sr-only">: {label}</span>
      </label>
      <p id={`notes-${area}-hint`} className="mt-1 text-sm text-muted">
        {ui.scoring.notesHint}
      </p>
      <textarea
        id={`notes-${area}`}
        aria-describedby={`notes-${area}-hint`}
        rows={2}
        value={typeof saved?.notes === "string" ? saved.notes : ""}
        onChange={(e) => save({ notes: e.target.value.slice(0, 2000) })}
        className={inputClass}
      />
    </li>
  );
}

/** How to pick a score and what to write in Notes, above the 8 areas. */
function ScoringGuide() {
  const g = ui.scoring;
  return (
    <div className="mt-4 rounded-2xl bg-lavender/50 p-4 sm:p-5">
      <h3 className="font-display text-lg font-bold text-ink">{g.heading}</h3>
      <p className="mt-1 text-ink">{g.intro}</p>
      <dl className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-3">
        {g.levels.map((l) => (
          <div key={l.n} className="flex items-start gap-3 sm:contents">
            <dt className="flex shrink-0 items-center gap-2 font-semibold text-ink">
              <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full border-2 border-navy/30 bg-white text-sm font-bold">
                {l.n}
              </span>
              <span>
                <span className="sr-only">{l.n} </span>
                {l.label}
              </span>
            </dt>
            <dd className="pt-1 text-ink sm:pt-1.5">{l.text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-ink">{g.notes}</p>
      <p className="mt-2 font-semibold text-ink">{g.honest}</p>
    </div>
  );
}

function SelfScore() {
  const { state } = usePlaybook();
  const top = priorities(state) ?? [];
  return (
    <section aria-labelledby="score-heading" className={card}>
      <h2 id="score-heading" className="font-display text-xl font-bold text-ink">
        {stepOne.scoreLabel}
      </h2>
      <p className="mt-1 text-ink">{stepOne.scale}.</p>
      <ScoringGuide />
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {stepOne.areas.map((a) => (
          <AreaScore key={a.id} area={a.id} label={a.label} five={a.five} highlight={top.includes(a.id)} />
        ))}
      </ul>
    </section>
  );
}

/** "Who is [your name], [your role] in [your city]?", filled in from your details. */
function useQuestion() {
  const { answer } = usePlaybook();
  const text = (k: string) => {
    const v = answer(k);
    return typeof v === "string" ? v.trim() : "";
  };
  const name = text(keys.name);
  const question = fill(stepOne.searchTest.question, {
    "your name": name || "[your name]",
    "your role": text(keys.role) || "[your role]",
    "your city": text(keys.city) || "[your city]",
  });
  return { question, name };
}

function ToolCheck({ tool }: { tool: (typeof stepOne.tools)[number] }) {
  const { row, updateRow } = usePlaybook();
  const id = searchCheckId(tool.id);
  const saved = row("ai_checks", id);
  const save = (changes: { answer?: string; accuracy?: string }) =>
    updateRow("ai_checks", id, { cycle: 1, step: 1, tool: tool.id, prompt: "who_is", tested_on: today(), ...changes });
  const { question, name } = useQuestion();
  const href = "search" in tool ? tool.search + encodeURIComponent(tool.id === "linkedin" ? name || question : question) : tool.open;
  return (
    <li className="rounded-2xl border border-line p-4">
      <h3 className="font-display text-lg font-bold text-ink">{tool.name}</h3>
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${secondary} mt-2`}>
        {fill("search" in tool ? ui.searchTool : ui.openTool, { tool: tool.name })}
        <span aria-hidden="true">↗</span>
      </a>
      <label htmlFor={`came-up-${tool.id}`} className="mt-3 block text-sm font-semibold text-ink">
        {ui.cameUp}
        <span className="sr-only">: {tool.name}</span>
      </label>
      <textarea
        id={`came-up-${tool.id}`}
        rows={2}
        value={typeof saved?.answer === "string" ? saved.answer : ""}
        onChange={(e) => save({ answer: e.target.value.slice(0, 3000) })}
        className={inputClass}
      />
      <fieldset className="mt-3">
        <legend className="text-sm font-semibold text-ink">
          {ui.howAccurate}
          <span className="sr-only"> {tool.name}</span>
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ACCURACY.map((a) => (
            <label key={a} className="relative cursor-pointer">
              <input type="radio" name={`accuracy-${tool.id}`} checked={saved?.accuracy === a} onChange={() => save({ accuracy: a })} className="peer absolute inset-0 cursor-pointer opacity-0" />
              <span className="inline-flex min-h-11 items-center rounded-full border-2 border-navy/30 bg-white px-4 text-sm font-semibold text-ink peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-deep">
                {ui.accuracy[a]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </li>
  );
}

function SearchTest() {
  const { question } = useQuestion();
  return (
    <section aria-labelledby="search-heading" className={card}>
      <h2 id="search-heading" className="font-display text-xl font-bold text-ink">
        {stepOne.searchTest.label}
      </h2>
      <p className="mt-2 text-ink">{stepOne.searchTest.text}</p>
      <Details />
      <div className="mt-4 rounded-2xl bg-canvas p-4">
        <p className="font-mono text-base font-semibold text-navy">{question}</p>
        <CopyButton text={question} label={ui.copyQuestion} copiedLabel={ui.copied} className={`${secondary} mt-3`} />
      </div>
      <p className="mt-4 text-ink">{stepOne.searchTest.ask}</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {stepOne.tools.map((tool) => (
          <ToolCheck key={tool.id} tool={tool} />
        ))}
      </ul>
    </section>
  );
}

function Priorities() {
  const { state } = usePlaybook();
  const top = priorities(state);
  const scores = baseline(state);
  const label = (area: Area) => stepOne.areas.find((a) => a.id === area)!.label;
  return (
    <section aria-labelledby="priorities-heading" className={`${card} bg-lavender/40`}>
      <h2 id="priorities-heading" className="font-display text-xl font-bold text-ink">
        {ui.prioritiesHeading}
      </h2>

      {top ? (
        <>
          <ol className="mt-3 space-y-2">
            {top.map((area) => (
              <li key={area} className="flex items-center justify-between rounded-xl bg-white px-4 py-3 font-semibold text-ink">
                {label(area)}
                <span className="font-mono text-navy">{scores[area]}/5</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-ink">
            {ui.prioritiesMarked}
          </p>
        </>
      ) : (
        <p className="mt-3 text-muted">{ui.prioritiesWaiting}</p>
      )}
    </section>
  );
}

export function StepOne() {
  return (
    <div className="space-y-6">
      <StepHeading n={1} />
      <SearchTest />
      <SelfScore />
      <Priorities />
      <Assistant task="audit" />
      <section className={card} aria-labelledby="review-heading">
        <h2 id="review-heading" className="font-display text-xl font-bold text-ink">{ui.ai.reviewAudit}</h2>
        <div className="mt-5">
          <AnswerField
            answerKey={keys.searchAnswer}
            multiline
            label={
              <>
                <span className="block text-sm font-semibold uppercase tracking-[0.06em] text-muted">{stepOne.yourAnswer}</span>
                {stepOne.searchAnswer}
              </>
            }
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <AnswerField answerKey={keys.firstAction} multiline hint={ui.ai.optional} label={ui.ai.action1} />
          <AnswerField answerKey={keys.secondAction} multiline hint={ui.ai.optional} label={ui.ai.action2} />
        </div>
      </section>
      <Hints label={stepOne.stuck.label} questions={stepOne.stuck.questions} />
      <StepFooter n={1} />
    </div>
  );
}
