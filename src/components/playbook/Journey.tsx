"use client";
import { useState } from "react";
import Link from "next/link";
import { BASE, stepOne } from "@/content/career-playbook";
import { linkedin, findable } from "@/content/playbook-guides";
import { auditText, keys, stepTwoKeys, coreTopics, positioningStatement } from "@/lib/playbook/rules";
import { usePlaybook } from "./PlaybookProvider";
import { AnswerField, secondary } from "./parts";
import { Panel, Choice, Copy, Draft, Checklist, Collection, Field, Fields, dateKey, options } from "./Workshop";
import { Export } from "./Export";
import { Publishing, Network, Speaking } from "./Practice";
import { Review } from "./Review";

export function Journey({ n }: { n: number }) {
  const { ready } = usePlaybook();
  const Screen = [Proof, Profiles, Mirror, Publishing, Network, Speaking, Review][n - 3];
  return ready ? (
    <div className="space-y-5 text-ink [overflow-wrap:anywhere]">
      <Screen />
    </div>
  ) : (
    <p role="status">Opening your work…</p>
  );
}
const formats = {
  case_study: "Case study",
  articles: "Article series",
  portfolio_page: "Portfolio page",
  repository: "Repository or demo",
  walkthrough: "Video or slides",
  framework: "Framework or template",
  mentorship: "Mentorship",
  invited: "Speaking or judging",
  change_led: "Change I led",
};
function Proof() {
  const { state, answer, updateRow } = usePlaybook();
  const rows = state.lists.proof_items ?? [];
  const results = [1, 2, 3, 4, 5]
    .map((n) => String(answer(stepTwoKeys.evidence(n)) ?? ""))
    .filter((v) => v.trim() && v.length <= 3000 && !rows.some((r) => r.data.result === v));
  return (
    <>
      <Panel name="Turn one result into a story">
        <p>These results come from Step 2. Your projects stay private until you choose what to include in a PDF.</p>
        {rows.length < 50 &&
          results.map((result, i) => (
            <button
              key={i}
              className="block w-full rounded-2xl border border-brand/30 bg-lavender/40 p-4 text-left hover:bg-lavender"
              onClick={() =>
                updateRow("proof_items", crypto.randomUUID(), {
                  position: rows.length,
                  format: "case_study",
                  result,
                  public: "no",
                })
              }
            >
              <span className="block text-sm font-semibold text-brand-deep">+ Use this result</span>
              {result}
            </button>
          ))}
        <Collection
          kind="proof_items"
          name="project"
          order
          initial={{ public: "no", format: "case_study" }}
          fields={[
            ["title", "Project title"],
            ["approach", "What did you do?", "long"],
            ["result", "What changed?", "long"],
            ["format", "Format", formats],
          ]}
        >
          {({ d, patch }) => (
            <>
              <details>
                <summary className="cursor-pointer font-semibold">Add context, challenge, lesson and links</summary>
                <Fields
                  kind="proof_items"
                  d={d}
                  patch={patch}
                  fields={[
                    ["context", "Context", "long"],
                    ["challenge", "Challenge", "long"],
                    ["lesson", "Lesson", "long"],
                  ]}
                />
                <Field
                  label="Links, one per line (up to 10)"
                  type="long"
                  value={Array.isArray(d.links) ? d.links.join("\n") : ""}
                  change={(v) =>
                    patch({
                      links: v
                        .split("\n")
                        .slice(0, 10)
                        .map((s) => s.slice(0, 500)),
                    })
                  }
                />
              </details>
              <Fields
                kind="proof_items"
                d={d}
                patch={(changes) => patch({ ...changes, in_portfolio: false })}
                fields={[["public", "Sharing permission", { no: "Private", yes: "Public", anonymised: "Anonymised" }]]}
              />
              {d.public === "anonymised" && <p>Remove identifying details yourself. Links will be left out.</p>}
              {(d.public === "yes" || d.public === "anonymised") && (
                <Fields
                  kind="proof_items"
                  d={d}
                  patch={patch}
                  fields={[["in_portfolio", "I’ve checked this story. Include it in my PDF.", "tick"]]}
                />
              )}
            </>
          )}
        </Collection>
      </Panel>
      <Panel fold name="Recommendations and testimonials">
        <p>Only include quotes you have permission to share.</p>
        <Collection
          kind="endorsers"
          name="recommendation"
          fields={[
            ["name", "Name"],
            ["role", "Role"],
            ["relationship", "How you worked together"],
            ["ask", "Request", { recommendation: "Recommendation", testimonial: "Testimonial", quote: "Quote" }],
            ["status", "Status", { to_ask: "To ask", asked: "Asked", received: "Received" }],
            ["quote", "Approved quote", "long"],
          ]}
        />
      </Panel>
      <Panel fold name="Preview and download my portfolio">
        <AnswerField answerKey={keys.name} label="Display name" />
        <AnswerField answerKey="contact" label="Public contact or profile link" />
        <AnswerField answerKey="portfolioHeadline" label="Portfolio headline" />
        <Export />
      </Panel>
    </>
  );
}
function Profiles() {
  const { state, answer } = usePlaybook();
  const topics = coreTopics(state);
  const headline = [answer(keys.role), topics.join(" · ")].filter(Boolean).join(" | ");
  const about = [
    positioningStatement(state),
    "I write about " + topics.join(", ") + ".",
    answer("contact") ? "Get in touch via " + answer("contact") : "Message me here to talk about " + topics[0] + ".",
  ].join("\n\n");
  return (
    <>
      <Panel name="Make your LinkedIn profile clear">
        <p>
          We’ve used your positioning and topics. Edit each draft or keep it as written. Copy it to LinkedIn when you’re
          ready.
        </p>
        <Draft id="headline" label="Headline" seed={headline} short />
        <Draft id="about" label="About" seed={about} />
        <a className={secondary} href="https://www.linkedin.com/" target="_blank" rel="noreferrer">
          Open LinkedIn ↗
        </a>
      </Panel>
      <Panel name="Where will people find your work?">
        <Choice id="home" label="Home base" options={options(["Substack", "My own website", "A platform for my field"])} />
        <p>
          {answer("home") === "My own website"
            ? "Add a Work page and link it from your navigation."
            : answer("home") === "A platform for my field"
              ? "Pin your best example on GitHub, Behance or your speaker page."
              : "Starting from scratch? Substack can host your writing and a newsletter."}{" "}
          Link to your{" "}
          <Link className="underline" href={BASE + "/step/3"}>
            Step 3 portfolio
          </Link>
          .
        </p>
      </Panel>
      <Panel fold name="Check my LinkedIn profile">
        <Checklist id="linkedin." items={linkedin} />
      </Panel>
      <Panel fold name="Track other profiles">
        <Collection
          kind="platforms"
          name="profile"
          fields={[
            ["platform", "Platform"],
            ["url", "Profile URL"],
            ["up_to_date", "Up to date", "tick"],
            ["action", "Next change"],
          ]}
        />
      </Panel>
    </>
  );
}
function Mirror() {
  const { answer, state, updateRow } = usePlaybook();
  const [prompt, set] = useState("who_is");
  const topic = coreTopics(state)[0];
  const role = answer(keys.role) || "[role]";
  const prompts: Record<string, string> = {
    who_is: "Who is " + (answer(keys.name) || "[name]") + ", " + role + "?",
    experts: "Who are experts in " + topic + " in " + (answer(keys.city) || "[region]") + "?",
    find_me: "Find me a " + role + " with this result: " + (answer(stepTwoKeys.evidence(1)) || "[result]"),
  };
  const tools = Object.fromEntries(stepOne.tools.map((t) => [t.id, t.name]));
  return (
    <>
      <Panel name="Check what people can find">
        <p>When a recruiter asks about someone like you, can they find an accurate description of your work?</p>
        <p>
          Copy one question, replace any brackets and try it in a tool you choose. Buggle won’t send your details or search
          for you.
        </p>
        <details>
          <summary className="cursor-pointer font-semibold">Edit name, role and region</summary>
          <AnswerField label="Name" answerKey={keys.name} />
          <AnswerField label="Role" answerKey={keys.role} />
          <AnswerField label="Region" answerKey={keys.city} />
        </details>
        <Field
          label="Question"
          value={prompt}
          change={(v) => set(v || "who_is")}
          options={{ who_is: "About me", experts: "Experts in my field", find_me: "Find someone like me" }}
        />
        <blockquote className="rounded-xl bg-lavender/60 p-4">{prompts[prompt]}</blockquote>
        <Copy text={prompts[prompt]} />
        <div className="flex flex-wrap gap-3">
          {stepOne.tools.map((t) => (
            <a
              className="font-semibold text-brand-deep underline"
              key={t.id}
              target="_blank"
              rel="noreferrer"
              href={"open" in t ? t.open : t.search.split("?")[0]}
            >
              {t.name} ↗
            </a>
          ))}
        </div>
        {auditText(state) && !state.lists.ai_checks?.some((r) => r.data.step === 5 && r.data.cycle === state.cycle) && (
          <button
            className={secondary}
            onClick={() =>
              updateRow("ai_checks", crypto.randomUUID(), {
                cycle: state.cycle,
                step: 5,
                prompt: "who_is",
                tested_on: dateKey(),
                answer: auditText(state).slice(0, 3000),
              })
            }
          >
            Reuse my Step 1 result
          </button>
        )}
        <Collection
          kind="ai_checks"
          name="search result"
          initial={{ cycle: state.cycle, step: 5, prompt, tested_on: dateKey() }}
          filter={(d) => d.step === 5 && d.cycle === state.cycle}
          fields={[
            ["tool", "Where did you check?", tools],
            ["answer", "What did it say?", "long"],
            [
              "accuracy",
              "What needs attention?",
              {
                accurate: "Nothing to fix",
                partly: "Missing details",
                wrong: "Incorrect information",
                nothing: "I didn’t appear",
              },
            ],
          ]}
        >
          {({ d, patch, id }) =>
            d.accuracy && d.accuracy !== "accurate" ? (
              <>
                <Field
                  label="Which public source could you update?"
                  value={String(d.fix_source ?? "")}
                  max={500}
                  change={(v) => {
                    patch({ fix_source: v });
                    updateRow("todos", "fix-" + id, { check_id: id, text: v.slice(0, 300), done_on: null });
                  }}
                />
                <p>Your dashboard will track this until you tick it off.</p>
              </>
            ) : null
          }
        </Collection>
      </Panel>
      <Panel name="Use the same short bio everywhere" fold>
        <Draft
          id="bio"
          label="Three-sentence bio"
          seed={positioningStatement(state) + " I write about " + coreTopics(state).join(", ") + "."}
        />
        <Checklist id="find." items={findable} />
      </Panel>
      <Panel name="Track mentions on other sites" fold>
        <Collection
          kind="mentions"
          name="mention"
          initial={{ mentioned_on: dateKey() }}
          fields={[
            ["site", "Website or event"],
            ["url", "Link"],
            ["mentioned_on", "Date", "date"],
          ]}
        />
      </Panel>
    </>
  );
}
