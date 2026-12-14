"use client";
import { useState } from "react";
import { Week, Streak } from "./Practice";
import { Panel, Tick, dateKey, monday } from "./Workshop";
import { ReminderSettings } from "./Install";
import { keys } from "@/lib/playbook/rules";
import Link from "next/link";
import { BASE, fill, steps, ui, stepOne } from "@/content/career-playbook";
import { nextStep } from "@/lib/playbook/rules";
import { card, LiveMilestones, primary, SaveStatus } from "./parts";
import { usePlaybook } from "./PlaybookProvider";

export function Dashboard() {
  const { state, ready, row, updateRow, answer, restart } = usePlaybook();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const report = answer(keys.report);
  const gaps = (state.lists.ai_checks ?? []).filter(
    ({ data: d }) => d.step === 5 && d.accuracy && d.accuracy !== "accurate",
  );
  const appearances = (state.lists.outlets ?? []).filter((r) => r.data.outcome === "yes" && !r.data.posted);
  const next = nextStep(state.completed);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{ui.dashboard}</h1>
        <SaveStatus />
      </div>
      <LiveMilestones />
      {!next && ready && (
        <section className="playbook-grid space-y-4 rounded-3xl bg-brand-deep p-7 text-white">
          <h2 className="font-display text-3xl font-bold">You’ve completed all nine steps!</h2>
          <p>
            Come back to record days 30, 60 and 90. When you’re ready for another cycle, your drafts and past reviews will
            stay here.
          </p>
          <Link className={primary} href={BASE + "/step/9"}>
            Review cycle {state.cycle}
          </Link>
          <button
            disabled={busy}
            className="block min-h-11 underline"
            onClick={async () => {
              if (!confirm("Start a new cycle? Your current review will be archived.")) return;
              setBusy(true);
              try {
                if (!(await restart())) setError("Refresh to check your latest cycle.");
              } catch {
                setError("Check your connection and try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            Start a new 90-day cycle
          </button>
          {error && <p role="alert">{error}</p>}
        </section>
      )}
      {next && (
        <section aria-labelledby="next-heading" className={`${card} bg-lavender/40`}>
          <h2 id="next-heading" className="font-display text-xl font-bold text-ink">
            {ui.nextAction}
          </h2>
          <Link href={`${BASE}/step/${next}`} className={`${primary} mt-4`}>
            {fill(ui.continueStep, { n: next, title: steps[next - 1].title })} →
          </Link>
        </section>
      )}
      {ready && (
        <>
          {Array.isArray(report) && report.length === 5 && (
            <Panel name="Your two priorities">
              {[2, 4].map((i) => (
                <Tick
                  key={i}
                  label={report[i]}
                  checked={
                    !!row("todos", "audit-" + i)?.done_on && row("todos", "audit-" + i)?.text === report[i].slice(0, 300)
                  }
                  change={(done) =>
                    updateRow("todos", "audit-" + i, { text: report[i].slice(0, 300), done_on: done ? dateKey() : null })
                  }
                />
              ))}
            </Panel>
          )}
          {(gaps.length > 0 || appearances.length > 0) && (
            <Panel name="Follow up">
              {gaps.map(({ id, data: d }) => (
                <Tick
                  key={id}
                  checked={!!row("todos", "fix-" + id)?.done_on}
                  label={
                    String(
                      d.fix_source ||
                        (d.accuracy === "nothing"
                          ? "Get mentioned on a relevant site"
                          : "Correct the role and results on your profile"),
                    ) +
                    " · " +
                    (stepOne.tools.find((t) => t.id === d.tool)?.name ?? "Search")
                  }
                  change={(done) => updateRow("todos", "fix-" + id, { check_id: id, done_on: done ? dateKey() : null })}
                />
              ))}
              {appearances.map(({ id, data }) => (
                <Tick
                  key={id}
                  label={"Post about " + data.outlet}
                  checked={false}
                  change={(posted) => updateRow("outlets", id, { posted })}
                />
              ))}
            </Panel>
          )}
          {state.completed.includes(6) && (
            <Panel name="This week">
              <Streak />
              <Week day={monday()} />
              <Link className="block font-semibold underline" href={BASE + "/step/6"}>
                Plan the next 90 days
              </Link>
            </Panel>
          )}
          <ReminderSettings />
        </>
      )}
    </div>
  );
}
