"use client";
// One playbook step. Steps 3 to 9 show their introduction until they're built.
import { ui } from "@/content/career-playbook";
import { card, LiveMilestones, SaveStatus, StepFooter, StepHeading } from "./parts";
import { StepOne } from "./StepOne";
import { StepTwo } from "./StepTwo";

export function StepScreen({ n }: { n: number }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <SaveStatus />
      </div>
      <LiveMilestones current={n} />
      {n === 1 ? (
        <StepOne />
      ) : n === 2 ? (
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
