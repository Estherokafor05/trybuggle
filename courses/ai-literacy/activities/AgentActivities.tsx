"use client";
// Episode 4.4: The Assistant That Booked the Wrong Hall. Unscored practice on
// assistants, workflows and agents, and where a person checks. All made up.
import type { ActivityState } from "@/lib/learning-state";
import {
  Choice,
  Feedback,
  Idea,
  Instruction,
  Reflection,
  Story,
  answer,
  withAnswer,
  type Change,
  type Option,
} from "./shared";
import type { Props } from "./shared";
import { agentKinds, agentStops } from "./completion";

/* ---------- 1. Where should it stop? ---------- */
const chain = [
  { id: "search", text: "Search for halls near the college" },
  { id: "compare", text: "Compare prices and dates" },
  { id: "page", text: "Open a booking page" },
  { id: "form", text: "Fill in the booking form" },
  { id: "book", text: "Confirm the booking" },
  { id: "pay", text: "Pay the deposit" },
];
function Stop({ state, change }: { state: ActivityState; change: Change }) {
  const picked = state.items ?? [];
  const found = agentStops.filter((id) => picked.includes(id)).length;
  const extra = picked.filter((id) => !agentStops.includes(id));
  const done = found === agentStops.length && extra.length === 0;
  const toggle = (id: string) =>
    change({ ...state, items: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  return (
    <>
      <Story who="Narrator">
        <p>
          Theo asks an AI tool to find a hall for forty people near the college, book it and pay
          the deposit. The tool can use websites and has a payment method. He goes to make tea.
        </p>
      </Story>
      <Instruction>These are the steps the tool takes. Tap every step where it should stop and wait for Theo.</Instruction>
      <ol className="mt-3 grid gap-2">
        {chain.map((c, i) => {
          const on = picked.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(c.id)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-2xl border-2 p-3 text-left font-semibold ${on ? "border-brand bg-lavender/60" : "border-line bg-white hover:bg-canvas"}`}
              >
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-canvas text-sm">{i + 1}</span>
                <span className="flex-1">{c.text}</span>
                {on && <span className="text-sm text-brand">✋ Wait for Theo</span>}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-sm text-muted">{found} of {agentStops.length} found</p>
      {extra.length > 0 && (
        <p role="status" className="mt-2 rounded-xl bg-peach/60 p-3 text-sm">
          <b>↺ Think again.</b> Searching, comparing and filling in a form don’t send, pay or commit to anything. The tool can do those by itself.
        </p>
      )}
      {done && (
        <Feedback tone="good" title="Before it books or pays">
          The tool can search, compare and prepare. It should stop before anything is booked or paid,
          so Theo can check the address first.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. Assistant, workflow or agent? ---------- */
type Kind = "assistant" | "workflow" | "agent";
const kinds: { id: Kind; label: string }[] = [
  { id: "assistant", label: "Assistant" },
  { id: "workflow", label: "Workflow" },
  { id: "agent", label: "Agent" },
];
const helpers: { id: string; text: string; why: string }[] = [
  { id: "invite", text: "You ask for a party invitation. It writes a draft, and you decide whether to send it.", why: "It prepares something, and you decide what happens next." },
  { id: "form", text: "Every time a booking form arrives, the details are saved and a confirmation is sent.", why: "The same steps run every time, set up in advance." },
  { id: "halls", text: "It searches for halls, compares prices, and tries another hall when one is full.", why: "It chooses its own next step to reach the goal." },
  { id: "summary", text: "Each new feedback form is summarised by AI and added to a weekly report.", why: "Fixed steps set up in advance. Some workflows include AI along the way." },
  { id: "reply", text: "It suggests three possible replies to a message. You pick one and edit it.", why: "It suggests, and you stay in charge." },
];
function Sort({ state, change }: { state: ActivityState; change: Change }) {
  const allRight = helpers.every((h) => answer(state, h.id) === agentKinds[h.id]);
  return (
    <>
      <Idea>
        <p>
          An assistant suggests or prepares, and you decide. A workflow follows steps someone set up
          in advance. An agent has more freedom to choose its next step.
        </p>
      </Idea>
      <Instruction>Which kind of helper is each one?</Instruction>
      <ul className="mt-3 space-y-3">
        {helpers.map((h) => {
          const chosen = answer(state, h.id) as Kind | undefined;
          const right = chosen === agentKinds[h.id];
          return (
            <li key={h.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold leading-relaxed">{h.text}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {kinds.map((k) => (
                    <label
                      key={k.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === k.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`kind-${h.id}`} className="size-5 accent-brand" checked={chosen === k.id} onChange={() => change(withAnswer(state, h.id, k.id))} />
                      {k.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? h.why : "Who decides the next step: you, a fixed set of steps, or the tool?"}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {allRight && (
        <Feedback tone="good" title="All five sorted">
          The more a tool can choose and do on its own, the more it matters where a person checks.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 3. A better request ---------- */
const requestChoice: Option[] = [
  { id: "vague", text: "“Find a hall near the college and book it.”", feedback: "This is what went wrong. “The college” could mean more than one place, and it books without asking." },
  { id: "polite", text: "“Please be careful and find a really good hall for the party.”", feedback: "Being polite doesn’t give it the address, the date or a point to stop." },
  { id: "clear", text: "“Find three halls near this exact address for forty people on this date. Show me the addresses, total costs and cancellation terms. Wait for my approval before booking or paying.”", correct: true, feedback: "Yes. Exact details, options to compare, and a clear point where it waits for you." },
];
function Request({ state, change }: { state: ActivityState; change: Change }) {
  return (
    <>
      <Story who="Narrator">
        <p>
          The tool booked a hall with the same name, near a different college, two hours away.
          Getting the deposit back depends on the booking terms. Theo wants to do better next time.
        </p>
      </Story>
      <Choice
        name="agent-request"
        question="Which instruction should Theo give the tool next time?"
        options={requestChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
    </>
  );
}

/* ---------- 4. Set the permissions ---------- */
const perms = [
  { id: "search", label: "Search websites for venues", need: true },
  { id: "approval", label: "Ask me before any booking or payment", need: true },
  { id: "pay", label: "Use my saved payment method", need: false },
  { id: "email", label: "Send emails from my account", need: false },
];
function Permissions({ state, change }: { state: ActivityState; change: Change }) {
  const on = state.items ?? [];
  const done = perms.every((p) => on.includes(p.id) === p.need);
  return (
    <>
      <Idea>
        <p>
          Clear instructions help, but permissions matter too. If a tool only needs to compare
          venues, give it access for that job, and use approval controls where they exist.
        </p>
      </Idea>
      <Instruction>This is a made-up settings screen. Theo only wants the tool to compare venues. Switch on just what it needs.</Instruction>
      <div className="mt-3 rounded-2xl border border-line bg-white p-2">
        <p className="px-3 pt-2 text-sm font-semibold text-muted">⚙️ AI agent · Permissions (example)</p>
        {perms.map((p) => {
          const isOn = on.includes(p.id);
          return (
            <div key={p.id} className="flex items-center justify-between gap-4 border-t border-line px-3 py-3 first-of-type:border-t-0">
              <span className="font-semibold">{p.label}</span>
              <button
                type="button"
                role="switch"
                aria-checked={isOn}
                aria-label={p.label}
                onClick={() => change({ ...state, items: isOn ? on.filter((x) => x !== p.id) : [...on, p.id] })}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-deep ${isOn ? "bg-teal" : "bg-line"}`}
              >
                <span className={`absolute top-1 size-6 rounded-full bg-white transition-all ${isOn ? "left-7" : "left-1"}`} />
              </button>
            </div>
          );
        })}
      </div>
      {done && (
        <Feedback tone="good" title="Only what the job needs">
          It can search and compare, and it must ask before booking or paying. It can’t pay or
          send emails, because comparing venues doesn’t need either.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const agentChoice: Option[] = [
  { id: "never", text: "Never. It should have asked Theo before every single step.", feedback: "Asking at every step would make the tool hard to use. Searching and comparing are fine on its own. Watch what Sam says next." },
  { id: "search", text: "Before it searched for halls.", feedback: "Searching doesn’t commit Theo to anything. The risk comes later. Watch what Sam says next." },
  { id: "pay", text: "Before it booked and paid, so Theo could check the address.", correct: true, feedback: "Yes. That’s the point where a wrong assumption costs money. Watch what Sam says next." },
];
const fileChoice: Option[] = [
  { id: "go", text: "Let it go ahead. It knows which files are old.", feedback: "It might be wrong about what “old” means, and deleted files can be hard to get back." },
  { id: "list", text: "Ask it to list the files it would delete, then check the list before approving.", correct: true, feedback: "Yes. Look at the exact details before anything is deleted." },
  { id: "half", text: "Let it delete half now and half later.", feedback: "That still deletes files nobody has checked." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">Before anything important happens, look at the exact details:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["Who will receive the message?", "Which booking will be paid for?", "Which files will be deleted?"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Story who="Narrator">
        <p>An AI tool offers to tidy your shared folder: “I found 120 old files. Shall I delete them?”</p>
      </Story>
      <Choice
        name="agent-files"
        question="What should you do?"
        options={fileChoice}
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

export function AgentActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "agent-stop":
      return <Stop {...common} />;
    case "agent-kinds":
      return <Sort {...common} />;
    case "agent-request":
      return <Request {...common} />;
    case "agent-permissions":
      return <Permissions {...common} />;
    case "agent-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
