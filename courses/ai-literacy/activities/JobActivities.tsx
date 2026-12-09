"use client";
// Episode 3.4: The Perfect Job Offer. Unscored practice on checking a job offer
// before paying or sharing anything. The company and every detail are made up.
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
import { jobFlags, jobSort } from "./completion";

/* ---------- 1. Spot the red flags ---------- */
const parts = [
  { id: "match", text: "Your experience looks like a great match.", why: "Flattering, but not a warning sign on its own. Real recruiters say this too." },
  { id: "fee", text: "Please pay a refundable training and equipment fee.", why: "A genuine employer doesn’t ask you to pay to get a job." },
  { id: "giftcard", text: "Buy a gift card and send us the code.", why: "Gift card codes work like cash and are very hard to get back." },
  { id: "deadline", text: "Within twenty-four hours.", why: "A deadline rushes you so you don’t stop to check." },
  { id: "secret", text: "Please keep the offer confidential.", why: "Keeping quiet stops you asking anyone else what they think." },
];
function Flags({ state, change }: { state: ActivityState; change: Change }) {
  const picked = state.items ?? [];
  const found = jobFlags.filter((id) => picked.includes(id)).length;
  const done = found === jobFlags.length && !picked.includes("match");
  const toggle = (id: string) =>
    change({ ...state, items: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  return (
    <>
      <Story who="Narrator">
        <p>
          Maya’s nephew Sam has been applying for jobs for weeks. He applies for an admin job,
          working from home, and an “AI recruiting assistant” sends him an offer letter within
          minutes. Then another message arrives.
        </p>
      </Story>
      <Instruction>Look at what the messages ask Sam to do. Tap every part that is a red flag.</Instruction>
      <div className="mt-3 rounded-2xl border border-line bg-white p-4">
        <p className="text-sm font-semibold text-muted">💬 Glimmerbrook Office Services · AI recruiting assistant (made up)</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {parts.map((p) => {
            const on = picked.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(p.id)}
                  className={`min-h-11 rounded-xl border-2 px-3 py-2 text-left font-semibold ${on ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                >
                  {p.text}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-2 text-sm text-muted">{found} of {jobFlags.length} found</p>
      {picked.length > 0 && (
        <ul className="mt-3 space-y-2">
          {parts
            .filter((p) => picked.includes(p.id))
            .map((p) => (
              <li key={p.id} role="status" className={`rounded-xl p-3 text-sm ${p.id === "match" ? "bg-peach/60" : "bg-mint/60"}`}>
                <b>{p.id === "match" ? "↺ Think again." : "✓"}</b> “{p.text}” {p.why}
              </li>
            ))}
        </ul>
      )}
      {done && (
        <Feedback tone="good" title="Money, a deadline and secrecy">
          A fee paid by gift card, a deadline and a request to keep quiet. Any one of these is a
          reason to stop. All three together is a pattern scammers use.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. Professional isn’t proof ---------- */
type Bin = "little" | "check";
const bins: { id: Bin; label: string }[] = [
  { id: "little", label: "Tells you very little" },
  { id: "check", label: "A reason to check" },
];
const sortItems: { id: string; text: string; why: string }[] = [
  { id: "spelling", text: "Perfect spelling and grammar", why: "AI can help scammers write smooth, error-free messages." },
  { id: "logo", text: "A smart company logo", why: "A logo is easy to make. It doesn’t prove the company exists." },
  { id: "name", text: "Your name at the top of the letter", why: "Anyone can type your name. You gave it to them when you applied." },
  { id: "replies", text: "Quick, friendly replies to your questions", why: "An AI tool can answer quickly at any time of day." },
  { id: "pay", text: "A request to pay a fee before you start", why: "Being asked for money to get a job is a reason to stop and check." },
  { id: "hurry", text: "A deadline to reply within a day", why: "Pressure to act fast is a reason to slow down." },
];
function Polish({ state, change }: { state: ActivityState; change: Change }) {
  const allRight = sortItems.every((i) => answer(state, i.id) === jobSort[i.id]);
  return (
    <>
      <Idea>
        <p>
          “It looked so professional,” says Sam. AI can help scammers write smooth messages, answer
          questions quickly and produce convincing-looking documents.
        </p>
      </Idea>
      <Instruction>Sort each one: does it tell you very little, or is it a reason to check?</Instruction>
      <ul className="mt-3 space-y-3">
        {sortItems.map((item) => {
          const chosen = answer(state, item.id) as Bin | undefined;
          const right = chosen === jobSort[item.id];
          return (
            <li key={item.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold leading-relaxed">{item.text}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {bins.map((b) => (
                    <label
                      key={b.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === b.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`job-${item.id}`} className="size-5 accent-brand" checked={chosen === b.id} onChange={() => change(withAnswer(state, item.id, b.id))} />
                      {b.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? item.why : "Could a scammer make this look right?"}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {allRight && (
        <Feedback tone="good" title="Look at the request">
          How it looks gives you very little to go on. What it asks you to do tells you much more.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 3. Check the company ---------- */
const checkChoice: Option[] = [
  { id: "link", text: "Click the website link in the message", feedback: "That link comes from whoever sent the message. It could lead to a fake site." },
  { id: "ask", text: "Ask the recruiting assistant if the company is genuine", feedback: "It will say yes. Check using something the sender doesn’t control." },
  { id: "search", text: "Search for the company yourself, then search its name with the words “job scam”", correct: true, feedback: "Yes. Find the company away from the message’s links." },
];
function Check({ state, change }: { state: ActivityState; change: Change }) {
  const chosen = answer(state, "q");
  return (
    <>
      <Story who="Narrator">
        <p>
          Sam sends Maya a screenshot: “Does this look right to you?” Maya calls him. “Have you
          paid anything?” “Not yet.” “Good. Let’s check who you’re speaking to.”
        </p>
      </Story>
      <Choice
        name="job-check"
        question="How should Sam and Maya check the company?"
        options={checkChoice}
        value={chosen}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
      {chosen === "search" && (
        <div className="mt-4 rounded-2xl border border-line bg-white p-4">
          <p className="text-sm font-semibold text-muted">🔎 Glimmerbrook Office Services job scam (example results)</p>
          <ul className="mt-2 space-y-2 text-sm">
            <li className="rounded-xl bg-peach/60 p-3">“I got the same offer from their AI recruiting assistant.”</li>
            <li className="rounded-xl bg-peach/60 p-3">“They asked me for a gift card too.”</li>
          </ul>
          <p className="mt-3 text-sm">Other people have received the same offer.</p>
        </div>
      )}
    </>
  );
}

/* ---------- 4. Save, report, block ---------- */
const actSteps = [
  { icon: "💾", title: "Save the messages", text: "Keep a copy of the advert, the chat and the letter. They may help if you report it." },
  { icon: "🚩", title: "Report the advert", text: "Tell the job site, so it can take the advert down before someone else pays." },
  { icon: "⛔", title: "Block the account", text: "Stop them contacting you again." },
  { icon: "📞", title: "Already paid?", text: "Contact the payment provider straight away and tell them what happened." },
];
function Act({ state, change }: { state: ActivityState; change: Change }) {
  const stage = state.stage ?? 0;
  const done = stage >= actSteps.length - 1;
  return (
    <>
      <Instruction>Sam knows it’s a scam. Work through what he does next.</Instruction>
      <ol className="mt-3 grid gap-2">
        {actSteps.slice(0, stage + 1).map((j) => (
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
          What next?
        </button>
      )}
      {done && (
        <Feedback tone="good" title="Save, report, block">
          Sam hadn’t paid, so he didn’t need the last step. If you have, act straight away.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const jobChoice: Option[] = [
  { id: "pay", text: "Pay the fee quickly. It’s refundable, and the job sounds perfect.", feedback: "A genuine employer doesn’t ask you to pay by gift card to start a job." },
  { id: "ask", text: "Ask the recruiting assistant whether the fee is really needed.", feedback: "Whoever is behind it will say yes. Check another way." },
  { id: "check", text: "Don’t pay. Show someone he trusts and check the company first.", correct: true, feedback: "Yes. Watch what happens next." },
];
const docsChoice: Option[] = [
  { id: "send", text: "Send them now so you don’t miss out", feedback: "Identity documents and bank details can be used to steal money or your identity. Check first." },
  { id: "check", text: "Find the company’s official website yourself and check the request through its own contact details", correct: true, feedback: "Yes. A real automated assistant can wait while you check who’s behind it." },
  { id: "ask", text: "Ask the assistant to promise it’s genuine", feedback: "A promise from the sender doesn’t prove anything. Check using details you found yourself." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">Before you accept an offer:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["Look at what it asks you to do", "Find the company yourself, away from the message’s links", "Never pay to get a job"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Story who="Narrator">
        <p>
          You apply for a job, and an automated assistant replies straight away. Before any
          interview, it asks you to upload a photo of your passport and your bank details “for
          payroll”.
        </p>
      </Story>
      <Choice
        name="job-docs"
        question="What should you do?"
        options={docsChoice}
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

export function JobActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "job-flags":
      return <Flags {...common} />;
    case "job-polish":
      return <Polish {...common} />;
    case "job-check":
      return <Check {...common} />;
    case "job-act":
      return <Act {...common} />;
    case "job-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
