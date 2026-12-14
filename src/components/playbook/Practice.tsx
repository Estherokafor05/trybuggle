"use client";
import { useState } from "react";
import { communities, ladder, routine } from "@/content/playbook-guides";
import { keys, stepTwoKeys, coreTopics, positioningStatement } from "@/lib/playbook/rules";
import { usePlaybook } from "./PlaybookProvider";
import { secondary, AnswerField } from "./parts";
import {
  Panel,
  Choice,
  Field,
  Fields,
  Copy,
  Draft,
  Tick,
  Collection,
  grid,
  dateKey,
  options,
  plus,
  monday,
} from "./Workshop";
import { Export } from "./Export";

const formats = {
  lesson: "Lesson learned",
  point_of_view: "Point of view",
  how_to: "How-to",
  case_study: "Case study",
  curated: "Curated insight",
  behind_the_scenes: "Behind the scenes",
};
export function Week({ day, days = 7 }: { day: string; days?: number }) {
  const { state, row, updateRow, removeRow } = usePlaybook();
  const ideas = Object.fromEntries(
    (state.lists.ideas ?? []).filter((r) => r.data.text).map((r) => [r.id, String(r.data.text)]),
  );
  const posts = (state.lists.posts ?? []).filter(
    ({ data: d }) => d.cycle === state.cycle && String(d.planned_on) >= day && String(d.planned_on) < plus(day, days),
  );
  return (
    <div className="space-y-3">
      {posts.map(({ id, data: d }) => (
        <div key={id} className="rounded-xl bg-canvas p-4">
          <Field
            label={"Post for " + d.planned_on}
            options={ideas}
            value={String(d.idea_id ?? "")}
            change={(v) => updateRow("posts", id, { idea_id: v })}
          />
          {d.idea_id && !row("ideas", String(d.idea_id)) && <p>Idea removed. Pick another.</p>}
          <Tick
            label={d.published_on ? "Published " + d.published_on : "Mark as published"}
            checked={!!d.published_on}
            change={(v) => updateRow("posts", id, { published_on: v ? dateKey() : null })}
          />
          <button className="text-sm underline" onClick={() => removeRow("posts", id)}>
            Unplan post
          </button>
        </div>
      ))}
      {!posts.length && <p>No posts planned for this week.</p>}
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: days }, (_, i) => plus(day, i)).map((date) => (
          <button
            key={date}
            className="min-h-11 rounded-xl border border-line bg-white px-3 text-sm hover:bg-lavender"
            onClick={() =>
              updateRow("posts", crypto.randomUUID(), {
                cycle: state.cycle,
                planned_on: date,
                idea_id: Object.keys(ideas)[0] ?? null,
              })
            }
          >
            + {new Date(date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric" })}
            <span className="sr-only"> Plan post on {date}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
export function Streak() {
  const { state } = usePlaybook();
  const weeks = new Set(
    (state.lists.posts ?? []).flatMap((r) => (r.data.published_on ? [monday(String(r.data.published_on))] : [])),
  );
  let w = monday(),
    count = 0;
  if (!weeks.has(w)) w = plus(w, -7);
  while (weeks.has(w)) {
    count++;
    w = plus(w, -7);
  }
  return (
    <p className="font-semibold text-brand-deep">
      Publishing streak · {count} {count === 1 ? "week" : "weeks"}
    </p>
  );
}
export function Publishing() {
  const { state, answer, updateRow } = usePlaybook();
  const topics = coreTopics(state);
  const start = String(answer("start." + state.cycle) || dateKey());
  const ideas = state.lists.ideas ?? [];
  return (
    <>
      <Panel name="Turn your topics into three posts">
        <Choice
          id="channel"
          label="Primary channel"
          options={options(["LinkedIn", "Newsletter", "YouTube", "Podcast", "X", "Substack", "Other"])}
        />
        <p>Start with these editable ideas or add your own.</p>
        {!ideas.length && (
          <button
            className={secondary}
            onClick={() =>
              topics.forEach((topic, i) =>
                updateRow("ideas", crypto.randomUUID(), {
                  topic: i + 1,
                  text: (
                    ["What I wish I’d known about ", "How I approach ", "One thing I’d change about "][i] + topic
                  ).slice(0, 500),
                  content_type: ["lesson", "how_to", "point_of_view"][i],
                }),
              )
            }
          >
            Use my three topics
          </button>
        )}
        <Collection
          kind="ideas"
          name="idea"
          fields={[
            ["text", "Post idea", "long"],
            ["topic", "Topic", Object.fromEntries(topics.map((t, i) => [i + 1, t]))],
            ["content_type", "Format", formats],
          ]}
        />
      </Panel>
      <Panel fold name="Six formats and a writing routine">
        <div className={grid}>
          {Object.values(formats).map((f, i) => (
            <div className="rounded-2xl bg-lavender/50 p-4" key={f}>
              <strong>{f}</strong>
              <p>
                {
                  [
                    "Three mistakes I made scaling a team",
                    "A trend I disagree with",
                    "My step-by-step method",
                    "A result from my portfolio",
                    "A book that changed my practice",
                    "How I made a difficult choice",
                  ][i]
                }
              </p>
            </div>
          ))}
        </div>
        <ol className="list-decimal space-y-2 pl-5">
          {routine.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <Copy
          text={
            "Edit my draft in my own voice. Keep the facts and examples intact. Suggest a stronger opening, a structure and cuts to get below 250 words. My draft: "
          }
        />
        <p>
          Show the process with a diagram, a PDF carousel or a vertical video under 90 seconds. Try LinkedIn Live for a
          longer demonstration. Use the clock in LinkedIn’s post editor to schedule it. This planner never publishes for you.
        </p>
      </Panel>
      <Panel name="Set your publishing rhythm">
        <div className={grid}>
          <Choice id={"start." + state.cycle} label="First posting date" type="date" />
          <Choice id="time" label="Posting time" type="time" />
        </div>
        <Choice
          id="secondDay"
          label="Optional second posting day"
          options={options(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"])}
        />
        <p>Use the plus buttons to plan a post. Mark it published after you share it.</p>
        <p>Start with one post a week. Add a how-to in week five and aim for two posts a week from week nine.</p>
        <Streak />
        {answer("start." + state.cycle) &&
          Array.from({ length: 13 }, (_, i) => {
            const day = plus(start, i * 7);
            return (
              <details key={day} className="rounded-xl border border-line p-3">
                <summary className="cursor-pointer font-semibold">
                  Week {i + 1} · {day} · {i < 4 ? "1 post" : i < 8 ? "1 or 2 posts" : i === 12 ? "Review" : "2 posts"}
                </summary>
                <Week day={day} days={i === 12 ? 6 : 7} />
              </details>
            );
          })}
      </Panel>
    </>
  );
}

export function Network() {
  const { answer, state, setAnswer } = usePlaybook();
  const [role, set] = useState("");
  const count =
    state.lists.contacts?.filter(
      (r) => String(r.data.last_contact_on) >= monday() && String(r.data.last_contact_on) <= dateKey(),
    ).length ?? 0;
  return (
    <>
      <Panel name="Who will you reconnect with?">
        <p>{count} of 2 people contacted this week. Start with one former colleague and a specific next action.</p>
        <Collection
          kind="contacts"
          name="person"
          initial={{ group: "peers" }}
          fields={[
            ["name", "Person’s name"],
            [
              "group",
              "Group",
              {
                champions: "Champions",
                peers: "Peers",
                connectors: "Connectors",
                decision_makers: "Decision makers",
                rising_talent: "Rising talent",
              },
            ],
            ["last_contact_on", "Last contact", "date"],
            ["next_action", "How will you reconnect?"],
          ]}
        />
        <Draft
          id="ask"
          label="My introduction request"
          seed={"Could you introduce me to someone working on " + coreTopics(state)[0] + "? " + positioningStatement(state)}
        />
      </Panel>
      <Panel fold name="Find communities in my field">
        <Field label="Filter by role" value={role} options={options(Object.keys(communities))} change={set} />
        {Object.entries(communities)
          .filter(([r]) => !role || role === r)
          .map(([r, links]) => (
            <div key={r}>
              <strong>{r}</strong>
              {Object.entries(links).map(([name, url]) => {
                const id = "joined." + name.replace(/[^a-zA-Z]/g, "");
                return (
                  <div key={url} className="flex flex-wrap items-center justify-between gap-2">
                    <a className="underline" target="_blank" rel="noreferrer" href={url}>
                      {name} ↗
                    </a>
                    <Tick label={"Joined " + name} checked={!!answer(id)} change={(on) => setAnswer(id, on ? name : "")} />
                  </div>
                );
              })}
            </div>
          ))}
      </Panel>
      <Panel fold name="Track introductions and support">
        <Collection
          kind="gives"
          name="contribution"
          initial={{ given_on: dateKey() }}
          fields={[
            ["person", "Who did you help?"],
            ["what", "What did you share?"],
            ["given_on", "When?", "date"],
          ]}
        />
      </Panel>
      <Panel fold name="Companies to follow">
        <Collection
          kind="companies"
          name="company"
          fields={[
            ["company", "Company"],
            ["why", "Why this company?"],
            ["followed", "Following", "tick"],
            ["job_alert", "Job alerts on", "tick"],
            ["decision_makers", "Decision makers"],
          ]}
        />
      </Panel>
    </>
  );
}

export function Speaking() {
  const { state, answer, updateRow } = usePlaybook();
  const joined = Object.entries(state.answers)
    .filter(([k, v]) => k.startsWith("joined.") && v)
    .map(([, v]) => String(v));
  const rungs = Object.fromEntries(ladder.map((v, i) => [i + 1, i + 1 + ". " + v]));
  const bio = String(answer("bio") || positioningStatement(state));
  const [photo, set] = useState("");
  const outlets = state.lists.outlets ?? [];
  return (
    <>
      <Panel name="Choose your next audience">
        <Choice id="rung" label="Where are you now?" options={{ start: "Just starting", ...rungs }} />
        <Choice id="nextRung" label="Next opportunity" options={rungs} />
        <p>
          Start with {joined.join(", ") || "your professional communities"}. Offer a webinar, a guest newsletter or a
          workshop for a local non-profit.
        </p>
        <Collection
          kind="talks"
          name="talk"
          initial={{ kind: "idea" }}
          filter={(d) => d.kind === "idea"}
          fields={[
            ["title", "Talk title"],
            ["abstract", "What will people learn?", "long"],
          ]}
        />
      </Panel>
      <Panel name="Build a shortlist of five outlets">
        <p>List events, podcasts or publications that reach your audience. Add contact details and outcomes later.</p>
        {!outlets.length && (
          <button
            className={secondary}
            onClick={() =>
              Array.from({ length: 5 }, (_, i) => updateRow("outlets", crypto.randomUUID(), { outlet: joined[i] ?? "" }))
            }
          >
            Start my shortlist
          </button>
        )}
        {outlets.map(({ id, data }, i) => (
          <div key={id}>
            <Field
              label={"Outlet " + (i + 1)}
              value={String(data.outlet ?? "")}
              max={200}
              change={(v) => updateRow("outlets", id, { outlet: v })}
            />
          </div>
        ))}
        <details>
          <summary className="cursor-pointer font-semibold">Track pitches and follow up</summary>
          <Collection
            kind="outlets"
            name="outlet"
            fields={[
              ["outlet", "Outlet name"],
              ["audience", "Audience"],
              ["contact", "Contact"],
              ["pitched_on", "Pitch date", "date"],
              ["outcome", "Outcome", { waiting: "Waiting", yes: "Accepted", no: "Declined", not_now: "Later" }],
            ]}
          >
            {({ d, patch }) =>
              d.outcome === "yes" ? (
                <Fields
                  kind="outlets"
                  d={d}
                  patch={patch}
                  fields={[
                    ["posted", "Shared my appearance", "tick"],
                    ["recording", "Requested recording", "tick"],
                    ["featured", "Added to Featured", "tick"],
                    ["thanked", "Thanked host", "tick"],
                  ]}
                />
              ) : null
            }
          </Collection>
        </details>
      </Panel>
      <Panel fold name="Prepare and download my speaker kit">
        <AnswerField label="Speaker name" answerKey={keys.name} />
        <AnswerField label="Public contact or profile link" answerKey="contact" />
        <Draft id="shortBio" seed={bio} label="Short bio" words={50} />
        <Draft id="longBio" seed={bio + "\n" + answer(stepTwoKeys.story)} label="Long bio" words={150} />
        <label className="block">
          Headshot for this download only
          <input
            className="mt-2 block w-full"
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => {
              const file = e.target.files?.[0];
              set("");
              if (!file) return;
              if (file.size > 5000000) {
                alert("Choose an image under 5 MB.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => set(String(reader.result));
              reader.readAsDataURL(file);
            }}
          />
        </label>
        <Collection
          kind="talks"
          name="past appearance"
          initial={{ kind: "past" }}
          filter={(d) => d.kind === "past"}
          fields={[
            ["title", "Past appearance"],
            ["link", "Recording link"],
          ]}
        />
        <Export speaker photo={photo} />
      </Panel>
    </>
  );
}
