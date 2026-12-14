"use client";
import { Journey } from "./Journey";
import Link from "next/link";
import { BASE, fill, ui } from "@/content/career-playbook";
import { LiveMilestones, SaveStatus, StepFooter, StepHeading } from "./parts";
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
      <div className="flex items-center justify-between">
        <Link className="font-semibold text-brand-deep underline" href={BASE + "/dashboard"}>
          ← My playbook
        </Link>
        <SaveStatus />
      </div>

      {n === 2 ? (
        <StepTwo />
      ) : (
        <div className="space-y-6">
          <StepHeading n={n} />
          <Journey n={n} />
          <StepFooter n={n} />
        </div>
      )}
      <LiveMilestones current={n} />
    </div>
  );
}
