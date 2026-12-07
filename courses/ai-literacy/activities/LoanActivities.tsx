"use client";
// Episode 4.2: Why Was She Turned Down? Unscored practice on what an automated
// decision can and can't tell you. The lender and its figures are made up.
import type { ActivityState } from "@/lib/learning-state";
import {
  Choice,
  Feedback,
  Idea,
  Instruction,
  Reflection,
  Story,
  answer,
  primaryButton,
  withAnswer,
  type Change,
  type Option,
} from "./shared";
import type { Props } from "./shared";
import { loanMeasures, loanReasons } from "./completion";

/* ---------- 1. What could explain it? ---------- */
const reasons = [
  { id: "missing", text: "Some information was missing", why: "A gap in the application can lead to a refusal." },
  { id: "error", text: "There was an error in her records", why: "Records can be wrong. That’s why it’s worth asking to check them." },
  { id: "rule", text: "A lending rule ruled it out", why: "Lenders can have fixed rules that apply whatever the model predicts." },
  { id: "concern", text: "A genuine concern about repayments", why: "Sometimes a refusal reflects a real risk." },
  { id: "bias", text: "Bias in the system", why: "Possible, if the examples or information gave an unfair picture of businesses like hers." },
  { id: "proved", text: "The system proved her business is failing", why: "A refusal on its own proves nothing about her business." },
];
function Explain({ state, change }: { state: ActivityState; change: Change }) {
  const picked = state.items ?? [];
  const found = loanReasons.filter((id) => picked.includes(id)).length;
  const done = found === loanReasons.length && !picked.includes("proved");
  const toggle = (id: string) =>
    change({ ...state, items: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  return (
    <>
      <Story who="Narrator">
        <p>
          Lena runs a small catering business from her home kitchen. She applied for a loan for a
          bigger oven and was turned down almost immediately. All she was told: she didn’t meet the
          criteria, and an automated system assessed it.
        </p>
      </Story>
      <Instruction>Tap every reason that could explain the decision. Leave out anything the decision can’t tell us.</Instruction>
      <ul className="mt-3 flex flex-wrap gap-2">
        {reasons.map((r) => {
          const on = picked.includes(r.id);
          return (
            <li key={r.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(r.id)}
                className={`min-h-11 rounded-xl border-2 px-3 py-2 text-left font-semibold ${on ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
              >
                {r.text}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm text-muted">{found} of {loanReasons.length} found</p>
      {picked.length > 0 && (
        <ul className="mt-3 space-y-2">
          {reasons
            .filter((r) => picked.includes(r.id))
            .map((r) => (
              <li key={r.id} role="status" className={`rounded-xl p-3 text-sm ${r.id === "proved" ? "bg-peach/60" : "bg-mint/60"}`}>
                <b>{r.id === "proved" ? "↺ Think again." : "✓"}</b> {r.why}
              </li>
            ))}
        </ul>
      )}
      {done && (
        <Feedback tone="good" title="Several possibilities">
          Any of these could explain it. “The system decided” doesn’t tell you which, so the next
          step is to ask.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. What did it learn from? ---------- */
const learnSteps = [
  { icon: "🗂️", title: "Past loan records", text: "Details about earlier applications, and whether each loan was repaid." },
  { icon: "🧠", title: "A model finds patterns", text: "It learns which details went with loans that were repaid." },
  { icon: "🏬", title: "Mostly businesses with shops", text: "Imagine most of the examples came from businesses with their own shop premises." },
  { icon: "🏠", title: "Few home kitchens", text: "With few examples like Lena’s, the model might handle her business less reliably." },
];
function Learn({ state, change }: { state: ActivityState; change: Change }) {
  const stage = state.stage ?? 0;
  const done = stage >= learnSteps.length - 1;
  return (
    <>
      <Instruction>Follow how a system like this could be built.</Instruction>
      <ol className="mt-3 grid gap-2">
        {learnSteps.slice(0, stage + 1).map((j) => (
          <li key={j.title} className="flex gap-3 rounded-2xl border border-line bg-white p-4">
            <span aria-hidden="true" className="text-2xl">{j.icon}</span>
            <span>
              <b className="block">{j.title}</b>
              {j.text}
            </span>
          </li>
        ))}
      </ol>
      {!done && (
        <button type="button" className={`${primaryButton} mt-4`} onClick={() => change({ ...state, stage: stage + 1 })}>
          What happens next?
        </button>
      )}
      {done && (
        <Feedback tone="good" title="The examples matter">
          A model can only learn from the examples it’s given. Gaps in them can make it less reliable
          for the people who were missing.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 3. Easy to measure ---------- */
type Kind = "fair" | "mislead";
const kinds: { id: Kind; label: string }[] = [
  { id: "fair", label: "Useful evidence" },
  { id: "mislead", label: "Could mislead" },
];
const measures: { id: string; text: string; why: string }[] = [
  { id: "premises", text: "How large the business premises are", why: "Easy to measure, but a small kitchen can serve plenty of happy customers." },
  { id: "shopfront", text: "Whether the business has a shop front", why: "Many successful businesses run from home or online." },
  { id: "bills", text: "Years of paying bills on time", why: "This says something real about repaying." },
  { id: "orders", text: "Regular orders from repeat customers", why: "Steady income is relevant to repaying a loan." },
];
function Measure({ state, change }: { state: ActivityState; change: Change }) {
  const allRight = measures.every((m) => answer(state, m.id) === loanMeasures[m.id]);
  return (
    <>
      <Idea>
        <p>
          The information people choose to feed a system matters. The thing that’s easiest to
          measure may give the wrong impression.
        </p>
      </Idea>
      <Instruction>Would each one give a fair picture of Lena’s business, or could it mislead?</Instruction>
      <ul className="mt-3 space-y-3">
        {measures.map((m) => {
          const chosen = answer(state, m.id) as Kind | undefined;
          const right = chosen === loanMeasures[m.id];
          return (
            <li key={m.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold leading-relaxed">{m.text}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {kinds.map((k) => (
                    <label
                      key={k.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === k.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`measure-${m.id}`} className="size-5 accent-brand" checked={chosen === k.id} onChange={() => change(withAnswer(state, m.id, k.id))} />
                      {k.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? m.why : "Does it tell you how well the business is really doing?"}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {allRight && (
        <Feedback tone="good" title="Size isn’t success">
          Judging a business mainly by its premises could put home businesses like Lena’s at an
          unfair disadvantage, again and again. That’s one way bias can creep in.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 4. Who does it get wrong? ---------- */
const groupChoice: Option[] = [
  { id: "enough", text: "Is 95% right good enough? Then we’re done.", feedback: "A good overall score can hide a group the system often gets wrong." },
  { id: "groups", text: "Who are the 5% of mistakes happening to?", correct: true, feedback: "Yes. A system can perform well overall while making far more mistakes for a smaller group." },
  { id: "faster", text: "Can it make decisions even faster?", feedback: "Speed doesn’t tell you whether it’s fair." },
];
function Groups({ state, change }: { state: ActivityState; change: Change }) {
  return (
    <>
      <div className="rounded-2xl border border-line bg-white p-4">
        <p className="text-sm font-semibold text-muted">Test results (example)</p>
        <p className="mt-1 text-2xl font-bold">95% of decisions matched what really happened</p>
      </div>
      <Choice
        name="loan-groups"
        question="You’re checking this system before it’s used. What should you ask next?"
        options={groupChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const loanChoice: Option[] = [
  { id: "same", text: "Yes. A computer treats everyone the same.", feedback: "A system can repeat gaps or unfairness from its examples. Watch what Maya and Sam find out." },
  { id: "how", text: "No. It tells us how she was assessed, not whether it was fair.", correct: true, feedback: "Yes. “Automated” describes the process, not the fairness. Watch what Maya and Sam find out." },
  { id: "unfair", text: "No. Automated decisions are always unfair.", feedback: "Not always. There could be several reasons. Watch what Maya and Sam find out." },
];
const askChoice: Option[] = [
  { id: "accept", text: "“Thanks. I understand the system decided.”", feedback: "That leaves Lena with no idea what to fix or challenge." },
  { id: "angry", text: "“Your computer is biased against me.”", feedback: "It might be, but she doesn’t know yet. Asking questions gets her further." },
  { id: "ask", text: "“Please explain the main reasons. Can I check the information you used? Is there a review process?”", correct: true, feedback: "Yes. Clear, polite questions she can follow up." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">If a system helps turn you down, ask:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["What were the main reasons?", "Can I check the information you used?", "Is there a review process?"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Choice
        name="loan-ask"
        question="Which message should Lena send the lender?"
        options={askChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
      <div className="mt-8 border-t border-line pt-6">
        <p className="text-lg font-bold">
          Your turn <span className="text-sm font-normal text-muted">(optional)</span>
        </p>
        <div className="mt-3">
          <Reflection prompts={prompts} slug={slug} scope={scope} />
        </div>
      </div>
    </>
  );
}

export function LoanActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "loan-reasons":
      return <Explain {...common} />;
    case "loan-examples":
      return <Learn {...common} />;
    case "loan-measure":
      return <Measure {...common} />;
    case "loan-groups":
      return <Groups {...common} />;
    case "loan-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
