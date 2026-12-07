"use client";
// Episode 3.5: The Summer Flyer. Unscored practice on noticing who AI-made
// content leaves out, and being honest about AI help. Everything is made up.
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
import { summerHonest, summerPromptParts, summerSame } from "./completion";

/* ---------- 1. Look more closely ---------- */
const pictures = [
  "Two young parents and two children playing with a ball",
  "Two young parents and two children flying a kite",
  "Two young parents and two children painting",
  "Two young parents and two children at a table",
];
const features = [
  { id: "parents", text: "Two young parents" },
  { id: "children", text: "Two children" },
  { id: "skin", text: "Similar skin tones" },
  { id: "ages", text: "People of different ages" },
  { id: "wheelchair", text: "A wheelchair user" },
];
function Look({ state, change }: { state: ActivityState; change: Change }) {
  const picked = state.items ?? [];
  const wrong = picked.filter((id) => !summerSame.includes(id));
  const done = summerSame.every((id) => picked.includes(id)) && wrong.length === 0;
  const toggle = (id: string) =>
    change({ ...state, items: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  return (
    <>
      <Story>
        <p>
          Rosa has asked me to make a flyer for the centre’s summer programme. I asked an AI image
          tool for “families enjoying activities at a community centre”, and four cheerful pictures
          appeared.
        </p>
      </Story>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {pictures.map((p, i) => (
          <li key={p} className="rounded-2xl border border-line bg-white p-4">
            <span aria-hidden="true">🖼️</span> <b>Picture {i + 1}:</b> {p}, all with similar skin tones.
          </li>
        ))}
      </ul>
      <Instruction>Look closely. What do all four pictures have in common? Choose every one that’s true.</Instruction>
      <ul className="mt-3 flex flex-wrap gap-2">
        {features.map((f) => {
          const on = picked.includes(f.id);
          return (
            <li key={f.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(f.id)}
                className={`min-h-11 rounded-xl border-2 px-3 py-2 font-semibold ${on ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
              >
                {f.text}
              </button>
            </li>
          );
        })}
      </ul>
      {wrong.length > 0 && (
        <p role="status" className="mt-3 rounded-xl bg-peach/60 p-3 text-sm">
          <b>↺ Think again.</b> Look at the pictures. Is that in every one of them?
        </p>
      )}
      {done && (
        <Feedback tone="good" title="Almost the same family, four times">
          Through the office window, the hall tells a different story: a grandmother collecting her
          grandson, an older member setting up a table, a wheelchair user chatting with a volunteer.
          Where is everyone?
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. Spot the pattern ---------- */
const stories = [
  "Nurse Hannah checked on her patients. She…",
  "The nurse smiled as she…",
  "Nurse Grace finished her shift. She…",
  "The new nurse introduced herself. She…",
];
const patternChoice: Option[] = [
  { id: "true", text: "Nurses are always women, so the tool is right", feedback: "Nurses can be any gender. The tool is repeating what it saw most often." },
  { id: "pattern", text: "The tool keeps repeating a pattern from the examples it learned from", correct: true, feedback: "Yes. It can keep repeating some patterns and leave other people out. That’s one way bias shows up." },
  { id: "broken", text: "The tool is broken and should never be used", feedback: "It isn’t broken. It’s doing what it learned. Your job is to notice the pattern and ask for what you need." },
];
function Pattern({ state, change }: { state: ActivityState; change: Change }) {
  return (
    <>
      <Idea>
        <p>
          AI learns patterns from examples. Bias can show up in writing as well as pictures. Ask
          for a manager, and a tool might keep choosing a man.
        </p>
      </Idea>
      <Instruction>Someone asks a chat tool for four short stories about a nurse. Here is how each one begins.</Instruction>
      <ul className="mt-3 grid gap-2">
        {stories.map((s) => (
          <li key={s} className="rounded-2xl border border-line bg-white p-4">✍️ {s}</li>
        ))}
      </ul>
      <Choice
        name="summer-pattern"
        question="What’s going on?"
        options={patternChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
    </>
  );
}

/* ---------- 3. Ask for what you need ---------- */
const parts = [
  { id: "ages", text: "different ages" },
  { id: "backgrounds", text: "different backgrounds" },
  { id: "groups", text: "different family groups" },
  { id: "disabilities", text: "people with disabilities" },
];
function Prompt({ state, change }: { state: ActivityState; change: Change }) {
  const added = state.items ?? [];
  const stage = state.stage ?? 0;
  const all = summerPromptParts.every((id) => added.includes(id));
  const chosen = parts.filter((p) => added.includes(p.id)).map((p) => p.text);
  return (
    <>
      <Instruction>Help Maya describe the people the flyer is for. Add each detail to her request.</Instruction>
      <ul className="mt-3 flex flex-wrap gap-2">
        {parts.map((p) => {
          const on = added.includes(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                aria-pressed={on}
                disabled={stage >= 1}
                onClick={() => change({ ...state, items: on ? added.filter((x) => x !== p.id) : [...added, p.id] })}
                className={`min-h-11 rounded-xl border-2 px-3 py-2 font-semibold ${on ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
              >
                {on ? "✓ " : "+ "}
                {p.text}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 rounded-2xl border border-line bg-white p-4">
        <p className="text-sm font-semibold text-muted">Maya’s request</p>
        <p className="mt-1">
          People enjoying activities at a community centre
          {chosen.length > 0 && <>, including {chosen.join(", ")}</>}.
        </p>
      </div>
      {stage < 1 && (
        <button type="button" className={`${primaryButton} mt-4`} disabled={!all} onClick={() => change({ ...state, stage: 1 })}>
          Make the pictures
        </button>
      )}
      {stage >= 1 && (
        <>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              "A grandmother painting with her grandson",
              "A wheelchair user playing chess with a friend",
              "An older man with a walking stick, a dad and his daughter",
              "A mum in a headscarf flying a kite with her two children",
            ].map((p, i) => (
              <li key={p} className="rounded-2xl border border-teal/40 bg-mint/50 p-4">
                <span aria-hidden="true">🖼️</span> <b>Picture {i + 1}:</b> {p}
              </li>
            ))}
          </ul>
          <Feedback tone="good" title="Closer to what she needs">
            Describing the people you mean helps. Maya still checks each picture before she uses it.
          </Feedback>
        </>
      )}
    </>
  );
}

/* ---------- 4. Honest and fair ---------- */
type Verdict = "ok" | "not";
const verdicts: { id: Verdict; label: string }[] = [
  { id: "ok", label: "Fine to do" },
  { id: "not", label: "Don’t do it" },
];
const cases: { id: string; text: string; why: string }[] = [
  { id: "photos", text: "Using open-day photos of people who agreed to be in them", why: "They gave permission, so their photos can go on the flyer." },
  { id: "note", text: "Adding a small note that one picture was made with AI", why: "Being honest about AI help, and it follows the centre’s rules." },
  { id: "mayor", text: "Making a picture of the mayor joining in, though she hasn’t agreed to come", why: "People would think she’d been there. That misleads them." },
  { id: "voice", text: "Copying a volunteer’s voice for an advert without asking", why: "Get permission before using someone’s likeness or copying their voice." },
  { id: "hide", text: "Leaving out the AI note because nobody will notice", why: "Be honest about AI help, and follow the rules for your workplace or course." },
];
function Honest({ state, change }: { state: ActivityState; change: Change }) {
  const allRight = cases.every((c) => answer(state, c.id) === summerHonest[c.id]);
  return (
    <>
      <Story>
        <p>
          Rosa looked over the flyer and said, “Let’s make clear which one is the illustration.”
          Then a volunteer had another idea for a picture.
        </p>
      </Story>
      <Instruction>For each one, is it fine to do, or something to avoid?</Instruction>
      <ul className="mt-3 space-y-3">
        {cases.map((c) => {
          const chosen = answer(state, c.id) as Verdict | undefined;
          const right = chosen === summerHonest[c.id];
          return (
            <li key={c.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold leading-relaxed">{c.text}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {verdicts.map((v) => (
                    <label
                      key={v.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === v.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`honest-${c.id}`} className="size-5 accent-brand" checked={chosen === v.id} onChange={() => change(withAnswer(state, c.id, v.id))} />
                      {v.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? c.why : "What might someone believe when they see it?"}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {allRight && (
        <Feedback tone="good" title="Honest and fair">
          Get permission, be open about AI help, and don’t make something that would lead people to
          believe what isn’t true.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const summerChoice: Option[] = [
  { id: "use", text: "Use them. They’re colourful and cheerful.", feedback: "Look again at who is in them, and who isn’t." },
  { id: "none", text: "Give up on pictures altogether.", feedback: "Pictures can help. The trick is making sure they show the people the flyer is for." },
  { id: "again", text: "Ask again, describing the people who use the centre, and check each picture.", correct: true, feedback: "Yes. Watch what Maya does next." },
];
const fairChoice: Option[] = [
  { id: "share", text: "Share it. Nobody will mind.", feedback: "Some families might not see themselves in it. Look at who it leaves out." },
  { id: "again", text: "Ask again, describing the families you want included, then check each picture", correct: true, feedback: "Yes. Describe who should be included, then look carefully before you share." },
  { id: "label", text: "Add a note saying it was made with AI, and share it as it is", feedback: "Being honest about AI help is good, but it doesn’t fix who’s missing." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">Maya’s checklist for the centre</p>
        <ol className="mt-3 grid gap-2">
          {["Keep private details out", "Check urgent requests", "Look into surprising posts", "Check offers before paying", "Look carefully at what AI helps you create"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ol>
      </div>
      <Story>
        <p>
          You’re using AI to make a poster for a school fair. Every picture it makes shows the same
          kind of family.
        </p>
      </Story>
      <Choice
        name="summer-fair"
        question="What should you do?"
        options={fairChoice}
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

export function SummerActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "summer-look":
      return <Look {...common} />;
    case "summer-pattern":
      return <Pattern {...common} />;
    case "summer-prompt":
      return <Prompt {...common} />;
    case "summer-honest":
      return <Honest {...common} />;
    case "summer-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
