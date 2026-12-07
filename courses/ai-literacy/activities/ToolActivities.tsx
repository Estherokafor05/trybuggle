"use client";
// Episode 4.3: Which Tool for Which Job? Unscored practice on choosing what a
// job needs before choosing a tool. Every comment and name here is made up.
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
import { toolKinds, toolChecks } from "./completion";

/* ---------- 1. Rule, prediction or new content? ---------- */
type Kind = "rule" | "prediction" | "content";
const kinds: { id: Kind; label: string }[] = [
  { id: "rule", label: "A rule" },
  { id: "prediction", label: "A prediction" },
  { id: "content", label: "New content" },
];
const jobs: { id: string; text: string; why: string }[] = [
  { id: "reminder", text: "Send the saved meeting reminder at nine on Monday", why: "You already know the message and the time. Someone can write that rule." },
  { id: "spam", text: "Decide which messages might be junk", why: "A spam filter estimates from patterns it learned from examples." },
  { id: "journey", text: "Estimate how long a trip might take", why: "A journey planner predicts from patterns in past trips and traffic." },
  { id: "letter", text: "Draft a thank-you letter", why: "A writing tool makes new content. Someone still checks it." },
  { id: "picture", text: "Make an illustration for a poster", why: "An image tool makes new content from your description." },
  { id: "lights", text: "Switch the hall lights off at ten every night", why: "Same thing, same time, every day: a rule." },
];
function Sort({ state, change }: { state: ActivityState; change: Change }) {
  const allRight = jobs.every((j) => answer(state, j.id) === toolKinds[j.id]);
  return (
    <>
      <Idea>
        <p>
          Some jobs need a rule that someone has written. Some need a prediction learned from
          examples. Some need new content, like a draft or a picture. One app can combine them.
        </p>
      </Idea>
      <Instruction>What does each job need?</Instruction>
      <ul className="mt-3 space-y-3">
        {jobs.map((j) => {
          const chosen = answer(state, j.id) as Kind | undefined;
          const right = chosen === toolKinds[j.id];
          return (
            <li key={j.id} className="rounded-2xl border border-line bg-white p-4">
              <fieldset>
                <legend className="font-semibold leading-relaxed">{j.text}</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {kinds.map((k) => (
                    <label
                      key={k.id}
                      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-semibold ${chosen === k.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
                    >
                      <input type="radio" name={`tool-${j.id}`} className="size-5 accent-brand" checked={chosen === k.id} onChange={() => change(withAnswer(state, j.id, k.id))} />
                      {k.label}
                    </label>
                  ))}
                </div>
                {chosen && (
                  <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${right ? "bg-mint/60" : "bg-peach/60"}`}>
                    <b>{right ? "✓" : "↺ Think again."}</b> {right ? j.why : "Is it fixed in advance, a best guess, or something new?"}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ul>
      {allRight && (
        <Feedback tone="good" title="Three kinds of job">
          Start with what the job needs. Only then think about which tool does it.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. The reminder ---------- */
const reminderChoice: Option[] = [
  { id: "ai", text: "Ask an AI chat tool to write a fresh reminder every week", feedback: "The message doesn’t change. A new draft each week only adds something to check." },
  { id: "schedule", text: "Set up a scheduled message with the saved reminder", correct: true, feedback: "Yes. You know the message and when it should go. A simple rule does the job." },
  { id: "predict", text: "Use a tool that predicts the best time to send it", feedback: "The time is already decided: nine on Monday. There’s nothing to predict." },
];
function Reminder({ state, change }: { state: ActivityState; change: Change }) {
  return (
    <>
      <Story who="Narrator">
        <p>
          Rosa’s first job: remind volunteers about Monday’s meeting. The message is the same
          every week, and it always goes at nine on Monday morning.
        </p>
      </Story>
      <Choice
        name="tool-reminder"
        question="What’s the simplest way to handle Rosa’s reminder?"
        options={reminderChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
    </>
  );
}

/* ---------- 3. The one that only appears once ---------- */
const comments = [
  { id: "food1", text: "The sandwiches ran out by lunchtime.", theme: "Food" },
  { id: "time1", text: "Could sessions start a bit later?", theme: "Timetable" },
  { id: "kids1", text: "More craft sessions for younger children, please.", theme: "Children’s activities" },
  { id: "ramp", text: "The side door ramp is broken, so I couldn’t get in with my wheelchair.", theme: "Only mentioned once" },
  { id: "food2", text: "Loved the fruit at break time.", theme: "Food" },
  { id: "kids2", text: "My son wants a football club next year.", theme: "Children’s activities" },
];
function OneOff({ state, change }: { state: ActivityState; change: Change }) {
  const stage = state.stage ?? 0;
  const picked = answer(state, "flag");
  return (
    <>
      <Story who="Narrator">
        <p>
          Two hundred people have written comments about the summer programme. An AI tool suggests
          three main themes: the food, the timetable, and more activities for children.
        </p>
      </Story>
      {stage < 1 ? (
        <>
          <div className="mt-3 rounded-2xl border border-line bg-white p-4">
            <p className="text-sm font-semibold text-muted">✨ Suggested themes (example)</p>
            <ul className="mt-2 grid gap-1">
              <li>🍰 The food: 64 comments</li>
              <li>🕘 The timetable: 41 comments</li>
              <li>🧒 More for children: 52 comments</li>
            </ul>
          </div>
          <button type="button" className={`${primaryButton} mt-4`} onClick={() => change({ ...state, stage: 1 })}>
            Read a sample of the comments
          </button>
        </>
      ) : (
        <>
          <Instruction>Read the sample. Which comment needs action, even though only one person raised it?</Instruction>
          <ul className="mt-3 space-y-2">
            {comments.map((c) => {
              const on = picked === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => change(withAnswer(state, "flag", c.id))}
                    className={`min-h-11 w-full rounded-xl border-2 px-3 py-2 text-left font-semibold ${on ? "border-brand bg-lavender/60" : "border-line bg-white hover:bg-canvas"}`}
                  >
                    “{c.text}”
                  </button>
                </li>
              );
            })}
          </ul>
          {picked && picked !== "ramp" && (
            <p role="status" className="mt-3 rounded-xl bg-peach/60 p-3 text-sm">
              <b>↺ Think again.</b> That one fits a theme the tool already found. Look for something about access or safety.
            </p>
          )}
          {picked === "ramp" && (
            <Feedback tone="good" title="Easy to miss, important to catch">
              A summary of the main themes might leave this out, because only one person raised it.
              So check the themes against the comments, and look for serious concerns on their own.
            </Feedback>
          )}
        </>
      )}
    </>
  );
}

/* ---------- 4. Before you use it ---------- */
const checks = [
  { id: "approved", text: "Use a tool the centre has approved" },
  { id: "names", text: "Remove names and contact details first" },
  { id: "themes", text: "Check the suggested themes against the comments" },
  { id: "serious", text: "Look for serious concerns, even if they appear once" },
  { id: "trust", text: "Trust the themes, because the tool read every comment" },
  { id: "delete", text: "Delete the comments once the tool has summarised them" },
];
function Checks({ state, change }: { state: ActivityState; change: Change }) {
  const picked = state.items ?? [];
  const toggle = (id: string) => change({ ...state, items: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  const done = toolChecks.every((id) => picked.includes(id)) && picked.every((id) => toolChecks.includes(id));
  return (
    <>
      <Instruction>Rosa wants to use AI for the feedback. Choose every check they should make.</Instruction>
      <ul className="mt-3 flex flex-wrap gap-2">
        {checks.map((c) => {
          const on = picked.includes(c.id);
          return (
            <li key={c.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(c.id)}
                className={`min-h-11 rounded-xl border-2 px-3 py-2 text-left font-semibold ${on ? "border-brand bg-lavender/60" : "border-line bg-white hover:bg-canvas"}`}
              >
                {on ? "✓ " : ""}
                {c.text}
              </button>
            </li>
          );
        })}
      </ul>
      {(picked.includes("trust") || picked.includes("delete")) && (
        <p role="status" className="mt-3 rounded-xl bg-peach/60 p-3 text-sm">
          <b>↺ Think again.</b> A tool can miss things, and the original comments are how you check it.
        </p>
      )}
      {done && (
        <Feedback tone="good" title="AI help, with people checking">
          The tool saves time sorting. People still decide what the comments mean and what to do about them.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const toolChoice: Option[] = [
  { id: "feedback", text: "Sorting the summer programme feedback", feedback: "Two hundred comments need reading and grouping. A fixed message can’t do that." },
  { id: "reminder", text: "Reminding volunteers about Monday’s meeting", correct: true, feedback: "Yes. Watch what Rosa says next." },
  { id: "letter", text: "Drafting the thank-you letter", feedback: "A letter needs new words, and Rosa will want to shape them. That’s more than a scheduled message." },
];
const turnChoice: Option[] = [
  { id: "ai", text: "Use an AI tool for everything, because it’s newer", feedback: "Newer isn’t the same as right for the job. Start with what the job needs." },
  { id: "needs", text: "Ask what the job involves, what would happen if it were wrong, and who checks", correct: true, feedback: "Yes. Then choose the simplest tool that does the job." },
  { id: "never", text: "Avoid AI tools, because they can make mistakes", feedback: "They can help with the right job. The question is what the job needs and who checks." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">Before you choose a tool:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["Is there a clear rule, a prediction, or a draft?", "What would happen if it were wrong?", "Who needs to check it?"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Story who="Narrator">
        <p>A friend says their workplace should “just use AI for everything now”.</p>
      </Story>
      <Choice
        name="tool-turn"
        question="What would you suggest instead?"
        options={turnChoice}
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

export function ToolActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "tool-sort":
      return <Sort {...common} />;
    case "tool-reminder":
      return <Reminder {...common} />;
    case "tool-oneoff":
      return <OneOff {...common} />;
    case "tool-checks":
      return <Checks {...common} />;
    case "tool-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
