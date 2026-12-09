"use client";
// Episode 3.3: The Video in the Group Chat. Unscored practice on checking a
// surprising post before passing it on. The presenter, account and app are made up.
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
import { videoSigns } from "./completion";

/* ---------- 1. What is the post asking? ---------- */
const parts = [
  { id: "camera", text: "She looks straight into the camera", why: "That’s how most presenters talk. It doesn’t tell you whether the video is real." },
  { id: "money", text: "“This app doubled my savings in a month”", why: "A promise of easy money is a reason to slow down." },
  { id: "limited", text: "“Spaces are limited”", why: "Saying there isn’t much time or space pushes you to act before you check." },
  { id: "today", text: "“Sign up today”", why: "Being told to act quickly is a reason to take your time." },
  { id: "account", text: "Posted by “Daily Money Wins”, an account with no clear connection to her", why: "If it really were her, you’d expect it on her own official page." },
];
function Spot({ state, change }: { state: ActivityState; change: Change }) {
  const picked = state.items ?? [];
  const found = videoSigns.filter((id) => picked.includes(id)).length;
  const done = found === videoSigns.length && !picked.includes("camera");
  const toggle = (id: string) =>
    change({ ...state, items: picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id] });
  return (
    <>
      <Story>
        <p>
          On Wednesday morning, the centre’s group chat won’t stop buzzing. Someone has shared a video
          of a well-known TV presenter. “I don’t usually talk about money,” she says. “But this app
          doubled my savings in a month.”
        </p>
      </Story>
      <Instruction>Tap every part of the post that is a reason to stop and check.</Instruction>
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
      <p className="mt-2 text-sm text-muted">{found} of {videoSigns.length} found</p>
      {picked.length > 0 && (
        <ul className="mt-3 space-y-2">
          {parts
            .filter((p) => picked.includes(p.id))
            .map((p) => (
              <li key={p.id} role="status" className={`rounded-xl p-3 text-sm ${p.id === "camera" ? "bg-peach/60" : "bg-mint/60"}`}>
                <b>{p.id === "camera" ? "↺ Think again." : "✓"}</b> {p.why}
              </li>
            ))}
        </ul>
      )}
      {done && (
        <Feedback tone="good" title="Easy money, in a hurry">
          A familiar face doesn’t make a post true. Easy money, a rush to sign up and an unknown
          account are all reasons to check before you act or pass it on.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 2. Where did it come from? ---------- */
const sourceChoice: Option[] = [
  { id: "link", text: "Tap the sign-up link in the video to see what the app is", feedback: "That link was chosen by whoever made the video. Check somewhere they don’t control." },
  { id: "popular", text: "Trust it, because so many people in the chat are sharing it", feedback: "Lots of shares only shows that it’s spreading, not that it’s true." },
  { id: "official", text: "Search for the presenter’s official page herself", correct: true, feedback: "Yes. Her own page is the place to see what she has really said." },
];
function Source({ state, change }: { state: ActivityState; change: Change }) {
  const chosen = answer(state, "q");
  return (
    <>
      <Idea>
        <p>
          A surprising post is only as trustworthy as where it came from. The account that posted
          this video has no clear connection to the presenter.
        </p>
      </Idea>
      <Choice
        name="video-source"
        question="Maya wants to check the video. What should she do?"
        options={sourceChoice}
        value={chosen}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
      {chosen === "official" && (
        <div className="mt-4 rounded-2xl border-2 border-line bg-peach/40 p-4">
          <p className="text-sm font-semibold text-muted">⚠️ Pinned on the presenter’s official page</p>
          <p className="mt-2 font-semibold">“There’s a fake video of me promoting an investment app. Please don’t send money.”</p>
        </div>
      )}
    </>
  );
}

/* ---------- 3. Can you tell by looking? ---------- */
const lookChoice: Option[] = [
  { id: "real", text: "It must be real", feedback: "Some fakes look and sound convincing. A careful look isn’t enough on its own." },
  { id: "notenough", text: "It isn’t enough to tell either way", correct: true, feedback: "Yes. Nothing odd doesn’t mean nothing wrong. Check where it came from." },
  { id: "fake", text: "It must be fake", feedback: "Looking normal doesn’t prove it’s fake either. You need to check somewhere else." },
];
function Look({ state, change }: { state: ActivityState; change: Change }) {
  return (
    <>
      <Idea>
        <p>
          Someone has made the presenter appear to say words she never said. This is often called a
          deepfake. Sometimes you can spot something odd: the mouth might move strangely, or the
          voice might sound flat.
        </p>
      </Idea>
      <Story>
        <p>Maya watches the video again. The mouth moves normally. The voice sounds natural.</p>
      </Story>
      <Choice
        name="video-look"
        question="What does that tell her?"
        options={lookChoice}
        value={answer(state, "q")}
        onChange={(id) => change(withAnswer(state, "q", id))}
      />
    </>
  );
}

/* ---------- 4. Search with a screenshot ---------- */
const searchSteps = [
  { icon: "📸", title: "Take a screenshot", text: "Pause the video on a clear frame and take a screenshot." },
  { icon: "🔍", title: "Search with the picture", text: "A reverse image search looks for where that picture has appeared before." },
  { icon: "🗂️", title: "Look at what comes back", text: "You might find an older video with a completely different story, or nothing at all." },
  { icon: "✋", title: "Still not sure?", text: "It won’t always find an answer. If you still can’t confirm something, you can leave it unshared." },
];
function Search({ state, change }: { state: ActivityState; change: Change }) {
  const stage = state.stage ?? 0;
  const done = stage >= searchSteps.length - 1;
  return (
    <>
      <Instruction>Follow a reverse image search, one step at a time.</Instruction>
      <ol className="mt-3 grid gap-2">
        {searchSteps.slice(0, stage + 1).map((j) => (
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
        <Feedback tone="good" title="One more way to check">
          A reverse image search can show where a picture came from. When nothing confirms a post,
          not sharing it is a perfectly good choice.
        </Feedback>
      )}
    </>
  );
}

/* ---------- 5. Your turn ---------- */
export const videoChoice: Option[] = [
  { id: "go", text: "Go for it. She’s well known, so it must be genuine.", feedback: "A familiar face and voice can be faked. Check where the video came from first." },
  { id: "small", text: "Try a small amount first to see if it works.", feedback: "A small amount is still money sent to someone you haven’t checked." },
  { id: "hold", text: "Hold off until you’ve checked where the video came from.", correct: true, feedback: "Yes. Watch what Maya does next." },
];
const forwardChoice: Option[] = [
  { id: "forward", text: "Forward it to the family chat straight away", feedback: "If it isn’t true, you’d be spreading it to people who trust you." },
  { id: "caveat", text: "Forward it with “Not sure if this is true”", feedback: "People often skip the warning and act on the post. Check first instead." },
  { id: "check", text: "Check the council’s official website and reliable reporting, or leave it unshared", correct: true, feedback: "Yes. Check where it came from before you pass it on." },
];
function Turn({ state, change, slug, scope, prompts }: { state: ActivityState; change: Change; slug: string; scope: string; prompts: string[] }) {
  return (
    <>
      <div className="rounded-2xl bg-mint/60 p-5">
        <p className="text-lg font-bold">Before you pass on a surprising post:</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {["Ask where it came from", "Check the person’s official page and reliable reporting", "Take your time with easy money and a rush to act"].map((q, i) => (
            <li key={q} className="flex gap-3">
              <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-teal text-xs text-white">{i + 1}</span>
              {q}
            </li>
          ))}
        </ul>
      </div>
      <Story who="Narrator">
        <p>
          A friend shares a post: “The council is giving every household a £500 energy payment.
          Claim yours today before the link closes!”
        </p>
      </Story>
      <Choice
        name="video-forward"
        question="What should you do?"
        options={forwardChoice}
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

export function GroupChatActivity(p: Props) {
  const common = { state: p.state, change: p.change };
  switch (p.id) {
    case "video-spot":
      return <Spot {...common} />;
    case "video-source":
      return <Source {...common} />;
    case "video-look":
      return <Look {...common} />;
    case "video-search":
      return <Search {...common} />;
    case "video-turn":
      return <Turn {...common} slug={p.slug} scope={p.scope} prompts={p.prompts} />;
    default:
      return null;
  }
}
