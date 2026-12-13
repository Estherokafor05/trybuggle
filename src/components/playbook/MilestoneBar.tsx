// The 9 milestones, shown on every playbook screen: which are complete, which
// is open next, and which are still locked. Open and finished steps are links.
import Link from "next/link";
import { LockIcon } from "@/components/LockIcon";
import { BASE, fill, steps, ui } from "@/content/career-playbook";
import { isOpen } from "@/lib/playbook/rules";

export function MilestoneBar({ completed, current }: { completed: number[]; current?: number }) {
  const done = completed.length;
  return (
    <nav aria-labelledby="milestones-heading" className="rounded-3xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="milestones-heading" className="font-display text-base font-bold text-ink">
          {ui.milestones}
        </h2>
        <p className="text-sm text-muted">{fill(ui.doneOf, { done })}</p>
      </div>
      <div
        role="progressbar"
        aria-label={ui.progress}
        aria-valuemin={0}
        aria-valuemax={9}
        aria-valuenow={done}
        aria-valuetext={fill(ui.doneOf, { done })}
        className="mt-3 h-2 w-full overflow-hidden rounded-full bg-canvas ring-1 ring-line/70"
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${(done / 9) * 100}%` }} />
      </div>
      <ol className="mt-4 grid grid-cols-9 gap-1 sm:gap-2">
        {steps.map((step) => {
          const finished = completed.includes(step.n);
          const open = isOpen(step.n, completed);
          const here = step.n === current;
          const state = finished ? ui.complete : open ? ui.open : ui.locked;
          const label = `${fill(ui.stepOf, { n: step.n })}: ${step.title}. ${state}`;
          const circle = `flex aspect-square w-full max-w-11 items-center justify-center rounded-full text-sm font-bold ${
            finished ? "bg-mint text-mint-ink" : open ? "bg-lavender text-navy" : "bg-canvas text-muted"
          } ${here ? "ring-2 ring-brand-deep ring-offset-2 ring-offset-white" : ""}`;
          return (
            <li key={step.n} className="flex justify-center">
              {open || finished ? (
                <Link
                  href={`${BASE}/step/${step.n}`}
                  aria-label={label}
                  aria-current={here ? "step" : undefined}
                  className={`${circle} hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-deep`}
                >
                  <span aria-hidden="true">{finished ? "✓" : step.n}</span>
                </Link>
              ) : (
                <span role="img" aria-label={label} className={circle}>
                  <LockIcon className="size-3.5" />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
