"use client";
// One playbook step. Steps 3 to 9 show their introduction until they're built.
import { fill, ui } from "@/content/career-playbook";
import { card, LiveMilestones, SaveStatus, StepFooter, StepHeading } from "./parts";
import { StepOne } from "./StepOne";
import { StepTwo } from "./StepTwo";

export function StepScreen({ n }: { n: number }) {
  if (n === 1)
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-brand-deep">{fill(ui.stepOf, { n })}</p>
          <SaveStatus />
        </div>
        <StepOne />
        <LiveMilestones current={1} />
      </div>
    );
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <SaveStatus />
      </div>
      <LiveMilestones current={n} />
      {n === 2 ? (
        <StepTwo />
      ) : (
        <div className="space-y-6">
          <StepHeading n={n} />
          <p className={card}>{ui.comingSoon}</p>
          <StepFooter n={n} />
        </div>
      )}
    </div>
  );
}
