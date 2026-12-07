"use client";
// Episode 3.2: Mum, It's Me. Unscored practice on checking an urgent request
// before acting on it. Every number and name here is made up.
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
import { mumCodeWords, mumSigns } from "./completion";

/* ---------- 1. What is it asking? ---------- */
const parts = [
  { id: "hi", text: "Hi Mum. It’s me.", why: "A greeting on its own isn’t a warning sign. Anyone can say it." },
  { id: "phone", text: "My phone’s broken. I’ve borrowed someone’s phone.", why: "This explains away the unfamiliar number, so you don’t question it." },
  { id: "money", text: "I’m stuck and need money to get home.", why: "A request for money is always worth checking." },
  { id: "now", text: "Please send it now.", why: "Rushing you leaves no time to think." },
  { id: "talk", text: "I can’t talk.", why: "This stops you calling to check." },
  { id: "later", text: "I’ll explain later.", why: "This puts off the questions you’d normally ask." },
];
function Listen({ state, change }: { state: ActivityState; change: Change }) {
  const picked = state.items ?? [];
  const found = mumSigns.filter((id) => picked.includes(id)).length;
  const done = found === mumSigns.length && !picked.includes("hi");
  const toggle = (id: string) =>
    change({ ...state, items: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  return (
    <>
      <Story who="Narrator">
        <p>
          On Tuesday evening, Maya’s mum is making dinner when a voice note arrives from an
          unfamiliar number. It sounds just like Maya. An account number appears underneath.
        </p>
      </Story>
      <Instruction>Listen to what the message asks Mum to do. Tap every part that is a reason to stop and check.</Instruction>
      <div className="mt-3 rounded-2xl border border-line bg-white p-4">
        <p className="text-sm font-semibold text-muted">🎙 Voice note from +44 7••• ••• 392</p>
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
      <p className="mt-2 text-sm text-muted">{found} of {mumSigns.length} found</p>
      {picked.length > 0 && (
        <ul className="mt-3 space-y-2">
          {parts
            .filter((p) => picked.includes(p.id))
            .map((p) => (
              <li key={p.id} role="status" className={`rounded-xl p-3 text-sm ${p.id === "hi" ? "bg-peach/60" : "bg-mint/60"}`}>
                <b>{p.id === "hi" ? "↺ Think again." : "✓"}</b> “{p.text}” {p.why}
              </li>
            ))}
        </ul>
      )}
      {done && (
        <Feedback tone="good" title="Money, hurry and secrecy">
          Send money now. Keep it quiet. Don’t call back. When a message asks for these, stop and
          check, however familiar the voice sounds.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. Check another way ---------- */
const checkChoice: Option[] = [
  { id: "reply", text: "Reply to the voice note: “Is this really you?”", feedback: "Whoever sent it will just say yes. Check using something the sender doesn’t control." },
  { id: "callback", text: "Call back the number the voice note came from", feedback: "That number belongs to whoever sent the message. You’d be calling them, not Maya." },
  { id: "saved", text: "Call Maya on the number saved in your contacts", correct: true, feedback: "Yes. A number you already know reaches the real Maya." },
];
function Check({ state, change }: { state: ActivityState; change: Change }) {
  const chosen = answer(state, "q");
  return (
    <>
      <Idea>
        <p>
          A message can tell you anything about who sent it. To check, use a way of reaching the
          person that you already had before the message arrived.
        </p>
      </Idea>
      <Choice
        name="mum-check"
        question="Mum wants to check before she sends any money. What should she do?"
        options={checkChoice}
        value={chosen}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
      {chosen === "saved" && (
        <div className="mt-4 rounded-2xl border border-line bg-white p-4">
          <p className="text-sm font-semibold text-muted">📞 Calling Maya · Mobile · saved</p>
          <p className="mt-2"><b>Maya:</b> Hi Mum! I’m at the centre, looking for my keys. Why?</p>
          <p className="mt-1"><b>Mum:</b> I’ve just had a message. It sounded exactly like you.</p>
        </div>
      )}
    </>
  );
}

/* ---------- 3. How can a voice be copied? ---------- */
const copySteps = [
  { icon: "🎥", title: "A clip online", text: "Someone posts a short video where they talk, perhaps from a party or an open day." },
  { icon: "🤖", title: "AI copies the sound", text: "Some AI tools can copy the sound of a voice using recordings of that person speaking." },
  { icon: "🎙", title: "A new message", text: "The copied voice says words the real person never said: “Hi Mum. It’s me.”" },
  { icon: "📱", title: "An unfamiliar number", text: "It arrives from a number you don’t know, with a reason why." },
];
function Copy({ state, change }: { state: ActivityState; change: Change }) {
  const stage = state.stage ?? 0;
  const done = stage >= copySteps.length - 1;
  return (
    <>
      <Instruction>Follow how a scammer could make a voice note that sounds like someone you know.</Instruction>
      <ol className="mt-3 grid gap-2">
        {copySteps.slice(0, stage + 1).map((j) => (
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
        <Feedback tone="good" title="Sounding right isn’t proof">
          It might even copy the way someone says “Mum”. So check what the message asks you to do,
          not just how it sounds.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 4. A family code word ---------- */
type Kind = "good" | "found";
const kinds: { id: Kind; label: string }[] = [
  { id: "good", label: "Good code word" },
  { id: "found", label: "Too easy to find" },
];
const words: { id: string; text: string; why: string }[] = [
  { id: "dog", text: "The dog’s name", why: "Pet names often appear in photos and posts online." },
  { id: "street", text: "The name of your street", why: "Anyone with your address, or a parcel label, could know it." },
  { id: "team", text: "Your favourite football team", why: "If you’ve ever posted about a match, it’s out there." },
  { id: "joke", text: "A silly phrase from a family joke you’ve never posted", why: "Private, memorable and not online. That’s what makes it work." },
];
function Codeword({ state, change }: { state: ActivityState; change: Change }) {
  const allRight = words.every((w) => answer(state, w.id) === mumCodeWords[w.id]);
  return (
    <>
      <Story who="Narrator">
        <p>
          The next time they speak as a family, Maya and her mum agree on a private code word:
          something they haven’t shared online. If someone asks for urgent help, they can ask for
          the word as another check.
        </p>
      </Story>
      <Instruction>Which of these would make a good family code word?</Instruction>
      <ul className="mt-3 space-y-3">
        {words.map((w) => {
          const chosen = answer(state, w.id) as Kind | undefined;
          const right = chosen === mumCodeWords[w.id];
          return (
            <li key={w.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold leading-relaxed">{w.text}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {kinds.map((k) => (
                    <label
                      key={k.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === k.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`word-${w.id}`} className="size-5 accent-brand" checked={chosen === k.id} onChange={() => change(withAnswer(state, w.id, k.id))} />
                      {k.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? w.why : "Could a stranger find this out online?"}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {allRight && (
        <Feedback tone="good" title="A word, and a call back">
          A code word is an extra check, not a replacement. They still call back using a number
          they already know.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const mumChoice: Option[] = [
  { id: "send", text: "Send the money. It’s definitely her voice.", feedback: "A voice can be copied. Sounding right isn’t proof." },
  { id: "reply", text: "Reply to the voice note to ask if it’s really her.", feedback: "Whoever sent it will just say yes. Check another way." },
  { id: "call", text: "Call Maya on the number she already has saved.", correct: true, feedback: "Yes. Watch what Mum does next." },
];
const bossChoice: Option[] = [
  { id: "pay", text: "Buy the vouchers quickly so you don’t let them down", feedback: "Hurry, secrecy and money together are reasons to stop, even when the name looks right." },
  { id: "reply", text: "Reply to the message to ask if it’s really them", feedback: "The sender will say yes. Check using something they don’t control." },
  { id: "check", text: "Call your manager on the number you already have, or ask them in person", correct: true, feedback: "Yes. Check another way before you do anything." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">When a message is urgent:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["Listen to what it asks you to do", "Call back on a number you already know", "Already sent money? Contact your bank using its official details"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Story who="Narrator">
        <p>
          A message arrives that looks like it’s from your manager: “I’m in a meeting and can’t
          talk. I need you to buy some gift vouchers for a client right now. Keep it between us.”
        </p>
      </Story>
      <Choice
        name="mum-boss"
        question="What should you do?"
        options={bossChoice}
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

export function MumActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "mum-listen":
      return <Listen {...common} />;
    case "mum-check":
      return <Check {...common} />;
    case "mum-copy":
      return <Copy {...common} />;
    case "mum-codeword":
      return <Codeword {...common} />;
    case "mum-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
