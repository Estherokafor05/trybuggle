"use client";
// Episode 4.1: How Did My Keyboard Learn My Words? Unscored practice on
// training, testing and the difference between using and training a model.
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
import { kbPrompts, kbSort } from "./completion";

/* ---------- 1. Guess the next word ---------- */
const prompts: { id: string; start: string; options: string[]; common: string }[] = [
  { id: "see", start: "See you at the…", options: ["weekend", "centre", "volcano"], common: "weekend" },
  { id: "thanks", start: "Thanks for the…", options: ["help", "giraffe", "lift"], common: "help" },
  { id: "bring", start: "Can you bring the…", options: ["kids", "tea urn", "food"], common: "kids" },
];
function Predict({ state, change }: { state: ActivityState; change: Change }) {
  const done = kbPrompts.every((id) => answer(state, id));
  return (
    <>
      <Story who="Narrator">
        <p>
          On Saturday afternoon, Maya types a message to Rosa: “See you at the…”. Her keyboard
          suggests “centre”. “How did it know?” she asks. “It learned patterns from examples,” says
          Sam, who has just started a computing course.
        </p>
      </Story>
      <Instruction>You be the keyboard. Choose the word you think most often comes next.</Instruction>
      <ul className="mt-3 space-y-3">
        {prompts.map((p) => {
          const chosen = answer(state, p.id);
          return (
            <li key={p.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold">{p.start}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.options.map((o) => (
                    <label
                      key={o}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === o ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`kb-${p.id}`} className="size-5 accent-brand" checked={chosen === o} onChange={() => change(withAnswer(state, p.id, o))} />
                      {o}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className="mt-2 rounded-xl bg-mint/60 p-3 text-sm">
                    {chosen === p.common
                      ? `✓ A common pattern. A keyboard might well suggest “${p.common}”.`
                      : `Possible. In lots of everyday messages, “${p.common}” might be more common, so a keyboard would be more likely to suggest that.`}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {done && (
        <Feedback tone="good" title="You used patterns too">
          You guessed from what usually comes next. A keyboard does something similar, using
          patterns learned from lots of example text. That’s why “the tea urn” is harder for it to
          guess.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. Step through training ---------- */
const loop = [
  { icon: "📚", title: "Examples", text: "The makers gather lots of example text. This is the training data." },
  { icon: "🔮", title: "Predict", text: "The keyboard guesses the next word in an example: “See you at the… party?”" },
  { icon: "✅", title: "Check", text: "It checks against the example. The real next word was “weekend”." },
  { icon: "🔧", title: "Adjust", text: "It adjusts a little, so a similar guess is more likely to be right next time." },
  { icon: "🔁", title: "Repeat, many times", text: "Over a huge number of examples, the predictions get better. This is machine learning, and the result is a model." },
];
function Train({ state, change }: { state: ActivityState; change: Change }) {
  const stage = state.stage ?? 0;
  const done = stage >= loop.length - 1;
  return (
    <>
      <Instruction>Step through how a keyboard is trained.</Instruction>
      <ol className="mt-3 grid gap-2">
        {loop.slice(0, stage + 1).map((j) => (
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
          Next step
        </button>
      )}
      {done && (
        <Feedback tone="good" title="Predict, check, adjust">
          Nobody wrote out every sentence. The keyboard learned patterns from examples, which is
          why it can suggest words in sentences it has never seen.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 3. A fair test ---------- */
const testChoice: Option[] = [
  { id: "same", text: "Test it on the same sentences it practised on", feedback: "It might just have remembered them, like learning the answers to practice questions." },
  { id: "new", text: "Test it on new sentences it didn’t practise on", correct: true, feedback: "Yes. New examples show whether it can use what it learned." },
  { id: "ask", text: "Ask the makers whether they think it works", feedback: "Opinions aren’t a test. Checking its predictions on new examples is." },
];
function Test({ state, change }: { state: ActivityState; change: Change }) {
  return (
    <>
      <Idea>
        <p>
          Think of revising with practice questions. If the exam repeats exactly the same
          questions, you might pass by remembering the answers. New questions show whether you can
          use what you learned.
        </p>
      </Idea>
      <Choice
        name="kb-test"
        question="How could the makers check whether the keyboard has learned anything useful?"
        options={testChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
    </>
  );
}

/* ---------- 4. Using or training? ---------- */
type Kind = "using" | "training";
const kinds: { id: Kind; label: string }[] = [
  { id: "using", label: "Using a model" },
  { id: "training", label: "Training a model" },
];
const items: { id: string; text: string; why: string }[] = [
  { id: "suggest", text: "Your keyboard suggests “centre” as you type", why: "The trained model is making a prediction." },
  { id: "millions", text: "The makers feed it huge amounts of example text", why: "That’s training: learning patterns from training data." },
  { id: "earlier", text: "A chat tool answers using something you said earlier in the same conversation", why: "It’s using the conversation. That doesn’t necessarily mean it has permanently learned it." },
  { id: "adjust", text: "It checks its guesses against examples and adjusts", why: "Predict, check, adjust: that’s the training loop." },
];
function Sort({ state, change }: { state: ActivityState; change: Change }) {
  const allRight = items.every((i) => answer(state, i.id) === kbSort[i.id]);
  return (
    <>
      <Story who="Narrator">
        <p>
          “But does every AI learn from me every time I use it?” Maya asks. “Not automatically,”
          says Sam. Using a trained model and training it are different things.
        </p>
      </Story>
      <Instruction>Is each one using a model, or training it?</Instruction>
      <ul className="mt-3 space-y-3">
        {items.map((item) => {
          const chosen = answer(state, item.id) as Kind | undefined;
          const right = chosen === kbSort[item.id];
          return (
            <li key={item.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold leading-relaxed">{item.text}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {kinds.map((k) => (
                    <label
                      key={k.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === k.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`kb-sort-${item.id}`} className="size-5 accent-brand" checked={chosen === k.id} onChange={() => change(withAnswer(state, item.id, k.id))} />
                      {k.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? item.why : "Is the model learning here, or making a prediction?"}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {allRight && (
        <Feedback tone="good" title="Two different things">
          Training is how a model learns. Using it is asking it for predictions. Some keyboards can
          also personalise suggestions from your typing, depending on the keyboard and its settings.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const keyboardChoice: Option[] = [
  { id: "broken", text: "The keyboard is broken.", feedback: "It’s working as designed. It predicts from patterns, and the pattern didn’t fit this time." },
  { id: "pattern", text: "“Bring the kids” is a more familiar pattern, and it can’t know Maya means the tea urn.", correct: true, feedback: "Yes. Watch what Sam says next." },
  { id: "programmed", text: "Someone programmed it to always say “kids”.", feedback: "Nobody wrote that rule. It learned patterns from lots of example text." },
];
const nameChoice: Option[] = [
  { id: "broken", text: "The keyboard has stopped working", feedback: "It still works. It’s predicting from the patterns it learned." },
  { id: "rare", text: "It rarely saw that name in its examples, so a more familiar word seems likelier", correct: true, feedback: "Yes. Models can struggle with unfamiliar names or situations missing from their examples." },
  { id: "purpose", text: "It’s changing the name on purpose", feedback: "It doesn’t have intentions. It suggests what its patterns make most likely." },
];
function Turn({ state, change, slug, scope, prompts: reflections }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">A suggestion is a prediction:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["It comes from patterns in examples", "It can fit the words and still miss what you meant", "Take it if it’s right, correct it if it isn’t"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Story who="Narrator">
        <p>
          Your friend has an unusual name. Every time you type it, your keyboard changes it to a
          different, more common word.
        </p>
      </Story>
      <Choice
        name="kb-name"
        question="What’s the most likely reason?"
        options={nameChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
      <div className="mt-8 border-t border-line pt-6">
        <p className="text-lg font-bold">
          Your turn <span className="text-sm font-normal text-muted">(optional)</span>
        </p>
        <div className="mt-3">
          <Reflection prompts={reflections} slug={slug} scope={scope} />
        </div>
      </div>
    </>
  );
}

export function KeyboardActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "kb-predict":
      return <Predict {...common} />;
    case "kb-train":
      return <Train {...common} />;
    case "kb-test":
      return <Test {...common} />;
    case "kb-sort":
      return <Sort {...common} />;
    case "kb-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
