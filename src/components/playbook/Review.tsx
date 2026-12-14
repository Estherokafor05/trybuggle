"use client";
import { useState } from "react";
import { CHECKPOINT_DAYS } from "@/lib/playbook/schema";
import { usePlaybook } from "./PlaybookProvider";
import { Field, Panel, dateKey, grid } from "./Workshop";
import { secondary } from "./parts";

const measures = {
  profile_views: "Profile views",
  search_appearances: "Search appearances",
  inbound_messages: "Inbound messages",
  invitations: "Invitations",
  conversations: "New conversations",
  ai_accuracy: "Does AI describe you correctly?",
  referrals: "Referrals",
};
const rating = { yes: "Yes", partly: "Partly", no: "No" };
export function Review() {
  const { state, row, updateRow } = usePlaybook();
  const [day, setDay] = useState(0);
  const [previous, setPrevious] = useState(0);
  const cycle = previous || state.cycle;
  const journalId = "review-" + cycle + "-" + day;
  const journal = row("journal", journalId);
  const answers = (journal?.answers ?? {}) as Record<string, string>;
  const numeric = (v: unknown) => (typeof v === "number" ? v : v === "yes" ? 2 : v === "partly" ? 1 : v === "no" ? 0 : null);
  return (
    <>
      <Panel name={"Your progress · Cycle " + cycle}>
        <p>
          Start with one figure from LinkedIn, your inbox or your network. Leave anything you haven’t measured blank. Come
          back every 30 days.
        </p>
        {state.cycle > 1 && (
          <Field
            label="View cycle"
            value={String(cycle)}
            options={Object.fromEntries(Array.from({ length: state.cycle }, (_, i) => [i + 1, "Cycle " + (i + 1)]))}
            change={(v) => setPrevious(Number(v) === state.cycle ? 0 : Number(v))}
          />
        )}
        <div className="flex flex-wrap gap-2">
          {CHECKPOINT_DAYS.map((n) => (
            <button
              key={n}
              aria-pressed={day === n}
              className={secondary + " aria-pressed:bg-lavender"}
              onClick={() => setDay(n)}
            >
              Day {n}
            </button>
          ))}
        </div>
        <div className={grid}>
          {Object.entries(measures).map(([measure, label]) => {
            const id = (n: number) => "metric-" + cycle + "-" + n + "-" + measure;
            const ai = measure === "ai_accuracy";
            const values = CHECKPOINT_DAYS.map((n) => row("scorecard", id(n))?.[ai ? "rating" : "amount"]);
            const max = Math.max(1, ...values.map((v) => numeric(v) ?? 0));
            const points = values.flatMap((v, i) => {
              const y = numeric(v);
              return y === null ? [] : [6 + i * 50 + "," + (48 - (y / max) * 42)];
            });
            return (
              <div key={measure} className="rounded-xl border border-line p-4">
                {previous ? (
                  <strong>{label}</strong>
                ) : (
                  <Field
                    label={label}
                    type={ai ? "text" : "number"}
                    options={ai ? rating : undefined}
                    value={String(values[day / 30] ?? "")}
                    change={(v) => {
                      if (!ai && v && (!/^\d+$/.test(v) || Number(v) > 10000000)) return;
                      updateRow("scorecard", id(day), {
                        measure,
                        cycle,
                        day,
                        [ai ? "rating" : "amount"]: v ? (ai ? v : Number(v)) : null,
                      });
                    }}
                  />
                )}
                {points.length > 0 && (
                  <>
                    <svg viewBox="0 0 162 54" className="my-2 h-16 w-full text-brand-deep" aria-hidden="true">
                      <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="2" />
                      {points.map((p) => (
                        <circle key={p} cx={p.split(",")[0]} cy={p.split(",")[1]} r="3" fill="currentColor" />
                      ))}
                    </svg>
                    <p className="text-sm">
                      {values.map((v, i) => "Day " + CHECKPOINT_DAYS[i] + " · " + (v ?? "–")).join(" / ")}
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
      {previous > 0 && (
        <Panel name="Past activity" fold>
          {state.lists.posts
            ?.filter((r) => r.data.cycle === cycle)
            .map(({ id, data: d }) => (
              <p key={id}>
                {String(d.published_on || d.planned_on)} · {String(row("ideas", String(d.idea_id))?.text || "Post")}
              </p>
            ))}
          {state.lists.ai_checks
            ?.filter((r) => r.data.cycle === cycle && r.data.step === 5)
            .map(({ id, data: d }) => (
              <p key={id}>
                {String(d.tool)} · {String(d.answer ?? "")}
              </p>
            ))}
        </Panel>
      )}
      <Panel name={"Review journal · Day " + day}>
        <p>{String(journal?.entry_on || dateKey())}</p>
        {Object.entries({
          went_well: "What went well?",
          didnt: "What didn’t work?",
          change: "What will you change or keep doing?",
          ...(day === 90
            ? {
                led_to: "What led to a real conversation?",
                known_for: "What are you known for?",
                stop_start_continue: "What will you stop, start and continue?",
              }
            : {}),
        }).map(([k, label]) =>
          previous ? (
            <p key={k}>
              {label} {answers[k] || "–"}
            </p>
          ) : (
            <Field
              key={k}
              label={label}
              type="long"
              max={3000}
              value={answers[k] ?? ""}
              change={(v) =>
                updateRow("journal", journalId, {
                  cycle,
                  entry_on: journal?.entry_on || dateKey(),
                  kind: day === 90 ? "quarterly" : "monthly",
                  answers: { ...answers, [k]: v },
                })
              }
            />
          ),
        )}
      </Panel>
    </>
  );
}
