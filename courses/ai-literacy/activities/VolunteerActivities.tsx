"use client";
// Episode 3.1: The Volunteer List. Unscored practice on what to keep out of a
// chat tool. Every name, number and address here is made up.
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
  type Props,
} from "./shared";
import { volunteerSort } from "./completion";
import { ScriptedChat } from "@/components/blocks/ScriptedChat";

/* ---------- 1. Where does it go? ---------- */
const journey = [
  { icon: "💻", title: "Grace’s device", text: "She pastes the list and presses Send." },
  { icon: "🏢", title: "The company’s computers", text: "The message leaves her device and goes to the company that runs the chat tool." },
  { icon: "🗄️", title: "It may be kept", text: "Depending on the service and its settings, the company may keep what she sent." },
  { icon: "👀", title: "It may be reviewed by staff", text: "Some chats may be read by people who work for the company." },
  { icon: "🧠", title: "It may be used to improve the AI", text: "Some chats may be used to train or improve the tool." },
];
function Where({ state, change }: { state: ActivityState; change: Change }) {
  const stage = state.stage ?? 0;
  const done = stage >= journey.length - 1;
  return (
    <>
      <Story>
        <p>
          Grace has pasted the members list into a chat: names, phone numbers, home addresses and
          notes about who needs help getting to the centre. Her finger moves towards Send.
        </p>
      </Story>
      <Instruction>Follow the message after Grace presses Send.</Instruction>
      <ol className="mt-3 grid gap-2">
        {journey.slice(0, stage + 1).map((j, i) => (
          <li key={j.title} className={`flex gap-3 rounded-2xl border p-4 ${i === 0 ? "border-line bg-white" : "border-teal/40 bg-mint/50"}`}>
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
          {stage === 0 ? "Press Send" : "What happens next?"}
        </button>
      )}
      {done && (
        <Feedback tone="good" title="It leaves your device">
          Deleting the message afterwards doesn’t always delete the company’s copy straight away.
          The safest time to take private details out is before you press Send.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. Fine, remove first, or never? ---------- */
type Bin = "fine" | "remove" | "never";
const bins: { id: Bin; label: string }[] = [
  { id: "fine", label: "Fine to share" },
  { id: "remove", label: "Remove first" },
  { id: "never", label: "Never" },
];
const sortItems: { id: string; text: string; why: string }[] = [
  { id: "hours", text: "The centre’s opening times", why: "Public information with nothing private in it." },
  { id: "newsletter", text: "A draft newsletter about the bake sale", why: "Nothing personal in it, so it’s fine to ask for help with the wording." },
  { id: "duplicates", text: "A question about removing duplicates in a spreadsheet", why: "You can describe the problem without sharing anyone’s details." },
  { id: "members", text: "The members list with names and phone numbers", why: "Take the personal details out, or use made-up rows like “Member 1”." },
  { id: "complaint", text: "A complaint email that includes the member’s name", why: "The problem can stay. Replace the name with something like “a member”." },
  { id: "notes", text: "Meeting notes that name a colleague", why: "Swap the name for their role, or leave it out." },
  { id: "password", text: "Your online banking password", why: "No chat tool needs it. Keep passwords out completely." },
  { id: "card", text: "Your card number and security code", why: "Card details never go into a chat tool." },
  { id: "code", text: "A one-time code sent to your phone", why: "These codes protect your accounts. Never share them." },
  { id: "health", text: "A member’s health condition", why: "Health details are very private. Leave them out." },
];
function Sort({ state, change }: { state: ActivityState; change: Change }) {
  const sorted = sortItems.filter((i) => answer(state, i.id));
  const allRight = sortItems.every((i) => answer(state, i.id) === volunteerSort[i.id]);
  return (
    <>
      <Idea>
        <p>
          Not everything is private. Plenty of what you’d ask a chat tool has nothing personal in
          it. The trick is spotting what does.
        </p>
      </Idea>
      <Instruction>Sort each one: fine to share, remove the private details first, or never share?</Instruction>
      <ul className="mt-3 space-y-3">
        {sortItems.map((item) => {
          const chosen = answer(state, item.id) as Bin | undefined;
          const right = chosen === volunteerSort[item.id];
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
                      <input type="radio" name={`sort-${item.id}`} className="size-5 accent-brand" checked={chosen === b.id} onChange={() => change(withAnswer(state, item.id, b.id))} />
                      {b.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? item.why : "Look again at what’s in it."}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-muted">{sorted.length} of {sortItems.length} sorted</p>
      {allRight && (
        <Feedback tone="good" title="All ten sorted">
          General information is fine. Personal details come out first. Passwords, card details,
          one-time codes and health details stay out altogether.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 3. Take it out ---------- */
const privateParts = [
  { id: "name", real: "Adaeze Mensah", label: "Member 1" },
  { id: "phone", real: "0••• ••• 214", label: "[phone number]" },
  { id: "address", real: "12 Elm Road", label: "[address]" },
];
const fixedReply =
  "Here’s a friendly reply you could send: “Dear Member 1, thank you for letting us know about the missed lift on Tuesday. I’m sorry you were left waiting. We’ve spoken to our volunteer drivers, and from next week someone will call you the evening before to confirm your pick-up time.”";
function TakeOut({ state, change }: { state: ActivityState; change: Change }) {
  const swapped = state.items ?? [];
  const stage = state.stage ?? 0;
  const allSwapped = privateParts.every((p) => swapped.includes(p.id));
  const part = (id: string) => {
    const p = privateParts.find((x) => x.id === id)!;
    const done = swapped.includes(id);
    return (
      <button
        type="button"
        aria-pressed={done}
        disabled={stage >= 1}
        onClick={() => change({ ...state, items: [...new Set([...swapped, id])] })}
        className={`mx-0.5 rounded-md px-1.5 py-0.5 font-semibold ${done ? "bg-mint text-navy" : "bg-peach underline decoration-dotted underline-offset-4 hover:bg-orange-200"}`}
      >
        {done ? p.label : p.real}
      </button>
    );
  };
  return (
    <>
      <Story>
        <p>
          Later that week, Grace needs to reply to a member who missed her lift to the centre. She
          wants help with the wording, and this time she checks the message before she pastes it.
        </p>
      </Story>
      <Instruction>Tap each private detail to swap it for a label.</Instruction>
      <div className="mt-3 rounded-2xl border border-line bg-white p-4 leading-loose">
        Help me write a kind reply to {part("name")}, who lives at {part("address")} and called
        from {part("phone")}. Her volunteer driver didn’t turn up on Tuesday, so she missed the
        lunch club.
      </div>
      <p className="mt-2 text-sm text-muted">{swapped.length} of {privateParts.length} details swapped</p>
      {stage < 1 && (
        <button type="button" className={`${primaryButton} mt-4`} disabled={!allSwapped} onClick={() => change({ ...state, stage: 1 })}>
          Send the request
        </button>
      )}
      {stage >= 1 && (
        <>
          <ScriptedChat
            messages={[
              { from: "you", text: "Help me write a kind reply to Member 1, who lives at [address] and called from [phone number]. Her volunteer driver didn’t turn up on Tuesday, so she missed the lunch club." },
              { from: "ai", text: fixedReply },
            ]}
            instant={stage >= 2}
            onReplyShown={() => stage < 2 && change({ ...state, stage: 2 })}
          />
          {stage >= 2 && (
            <Feedback tone="good" title="Just as useful">
              The reply works just as well with labels. Grace adds the member’s name herself, in
              the centre’s own email, before she sends it.
            </Feedback>
          )}
        </>
      )}
    </>
  );
}

/* ---------- 4. Find the setting ---------- */
const switches = [
  { id: "history", label: "Chat history", help: "Save my chats so I can find them later" },
  { id: "training", label: "Use my chats to improve the tool", help: "Let the company use my chats for training" },
];
function Settings({ state, change }: { state: ActivityState; change: Change }) {
  const off = state.items ?? [];
  const done = switches.every((s) => off.includes(s.id));
  return (
    <>
      <Story>
        <p>
          Maya shows Grace the privacy settings. Some tools let you stop your chats being used for
          training. Some offer temporary chats that stay out of your history.
        </p>
      </Story>
      <Instruction>This is a made-up settings screen. Switch off both settings.</Instruction>
      <div className="mt-3 rounded-2xl border border-line bg-white p-2">
        <p className="px-3 pt-2 text-sm font-semibold text-muted">⚙️ Settings · Privacy (example)</p>
        {switches.map((s) => {
          const isOn = !off.includes(s.id);
          return (
            <div key={s.id} className="flex items-center justify-between gap-4 border-t border-line px-3 py-3 first-of-type:border-t-0">
              <span>
                <span className="block font-semibold">{s.label}</span>
                <span className="text-sm text-muted">{s.help}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={isOn}
                aria-label={s.label}
                onClick={() => change({ ...state, items: isOn ? [...off, s.id] : off.filter((x) => x !== s.id) })}
                className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-deep ${isOn ? "bg-teal" : "bg-line"}`}
              >
                <span className={`absolute top-1 size-6 rounded-full bg-white transition-all ${isOn ? "left-7" : "left-1"}`} />
              </button>
            </div>
          );
        })}
      </div>
      {done && (
        <Feedback tone="good" title="Both off, and still careful">
          Less is kept now, but the options vary from tool to tool, and keeping a chat out of your
          history doesn’t necessarily mean nothing is stored. Keep private details out anyway.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const sendChoice: Option[] = [
  { id: "send", text: "Send it. The tool is only tidying it, not keeping it.", feedback: "What you send goes to the company that runs the tool, and it may be kept." },
  { id: "delete", text: "Send it, then delete the chat afterwards.", feedback: "Deleting your copy doesn’t always delete theirs straight away." },
  { id: "remove", text: "Take out the personal details first, or ask Rosa where member details can go.", correct: true, feedback: "Yes. Watch what Maya does next." },
];
const cvChoice: Option[] = [
  { id: "paste", text: "Paste the whole CV in as it is", feedback: "A CV usually has your phone number, email and home address at the top. The tool doesn’t need them to improve the wording." },
  { id: "remove", text: "Take out your contact details first, then paste the rest", correct: true, feedback: "Yes. The tool can help with your experience and wording without knowing how to reach you." },
  { id: "screenshot", text: "Send a screenshot instead, so nothing is copied", feedback: "A screenshot shows the same details. Check what’s in it before you send it." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">Before you paste:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["Check what’s in the message", "Keep passwords, bank codes and card details out", "For work information, check which tools are allowed"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Story>
        <p>You want a chat tool to help you improve your CV before you apply for a job.</p>
      </Story>
      <Choice
        name="volunteer-cv"
        question="What should you do first?"
        options={cvChoice}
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

export function VolunteerActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "list-where":
      return <Where {...common} />;
    case "list-sort":
      return <Sort {...common} />;
    case "list-takeout":
      return <TakeOut {...common} />;
    case "list-settings":
      return <Settings {...common} />;
    case "list-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
