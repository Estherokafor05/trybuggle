"use client";
// The playbook dashboard: milestone progress and the next action. Later
// phases add this week's posts, the streak, to-dos and reminders.
import Link from "next/link";
import { BASE, fill, steps, ui } from "@/content/career-playbook";
import { nextStep } from "@/lib/playbook/rules";
import { card, LiveMilestones, primary, SaveStatus } from "./parts";
import { usePlaybook } from "./PlaybookProvider";

export function Dashboard() {
  const { state } = usePlaybook();
  const next = nextStep(state.completed);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-ink sm:text-4xl">{ui.dashboard}</h1>
        <SaveStatus />
      </div>
      <LiveMilestones />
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
    </div>
  );
}
