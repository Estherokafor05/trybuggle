"use client";
// Step 2: Define your positioning and narrative. The statement and the 3 core
// topics written here are reused by later steps.
import type { ReactNode } from "react";
import { fill, stepOne, stepTwo, ui } from "@/content/career-playbook";
import { BLANKS, EVIDENCE_BOXES, positioningStatement, stepTwoKeys } from "@/lib/playbook/rules";
import { AnswerField, card, Hints, StepFooter, StepHeading } from "./parts";
import { Assistant } from "./Assistant";
import { usePlaybook } from "./PlaybookProvider";

/** One numbered part of the step: its heading, the playbook's prompt, then the answer boxes. */
function Part({ id, label, text, children }: { id: string; label: string; text: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className={card}>
      <h2 id={`${id}-heading`} className="font-display text-xl font-bold text-ink">
        {label}
      </h2>
      <p className="mt-2 text-ink">{text}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** "Your answer", with the part's name for screen readers so every box is told apart. */
const yourAnswer = (part: string) => (
  <>
    {stepOne.yourAnswer}
    <span className="sr-only">: {part}</span>
  </>
);

function Statement() {
  const { state } = usePlaybook();
  const statement = positioningStatement(state);
  return (
    <Part id="statement" label={stepTwo.statement.label} text={stepTwo.statement.text}>
      <blockquote className="rounded-2xl bg-canvas p-4 font-semibold text-navy">{stepTwo.statement.template}</blockquote>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {BLANKS.map((b) => (
          <AnswerField key={b} answerKey={stepTwoKeys.blank(b)} label={ui.blanks[b]} />
        ))}
      </div>
      <div className="mt-5 rounded-2xl bg-lavender/50 p-4">
        <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-muted">{ui.yourStatement}</h3>
        <p className={`mt-2 ${statement ? "text-lg font-semibold text-ink" : "text-muted"}`}>{statement ?? ui.statementWaiting}</p>
      </div>
    </Part>
  );
}

export function StepTwo() {
  return (
    <div className="space-y-6">
      <StepHeading n={2} />
      <Part id="problem" label={stepTwo.problem.label} text={stepTwo.problem.text}>
        <AnswerField answerKey={stepTwoKeys.problem} multiline label={yourAnswer(stepTwo.problem.label)} />
      </Part>
      <Part id="evidence" label={stepTwo.evidence.label} text={stepTwo.evidence.text}>
        <ol className="space-y-3">
          {Array.from({ length: EVIDENCE_BOXES }, (_, i) => (
            <li key={i}>
              <AnswerField answerKey={stepTwoKeys.evidence(i + 1)} label={fill(ui.result, { n: i + 1 })} />
            </li>
          ))}
        </ol>
      </Part>
      <Part id="advantage" label={stepTwo.advantage.label} text={stepTwo.advantage.text}>
        <AnswerField answerKey={stepTwoKeys.advantage} multiline label={yourAnswer(stepTwo.advantage.label)} />
      </Part>
      <Assistant task="position" />
      <Statement />
      <Part id="topics" label={stepTwo.topics.label} text={stepTwo.topics.text}>
        <ol className="grid gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <li key={n}>
              <AnswerField answerKey={stepTwoKeys.topic(n)} label={fill(ui.topic, { n })} />
            </li>
          ))}
        </ol>
      </Part>
      <Part id="story" label={stepTwo.story.label} text={stepTwo.story.text}>
        <AnswerField answerKey={stepTwoKeys.story} multiline label={yourAnswer(stepTwo.story.label)} />
      </Part>
      <Hints label={stepTwo.stuck.label} questions={stepTwo.stuck.questions} />
      <StepFooter n={2} />
    </div>
  );
}
