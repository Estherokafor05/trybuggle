"use client";
// The platform's learning blocks with this course's defaults: Maya tells the
// stories, and reflections offer this course's sample answers.
import type { ReactNode } from "react";
import {
  Reflection as BaseReflection,
  Story as BaseStory,
} from "@/components/blocks/Blocks";
import { reflectionExample } from "../content/reflection-examples";

export {
  Choice,
  Feedback,
  Idea,
  Instruction,
  Typewriter,
  activityButton,
  answer,
  correctAnswer,
  primaryButton,
  usePhases,
  useReducedMotion,
  withAnswer,
  type Change,
  type Option,
  type Props,
} from "@/components/blocks/Blocks";

export function MayaFace() {
  return (
    <svg viewBox="0 0 40 40" className="size-9 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#d8f4ec" />
      <path d="M8 40q0-12 12-12t12 12z" fill="#17867b" />
      <circle cx="20" cy="17" r="8" fill="#8d5a3b" />
      <path
        d="M11 17q-1-11 9-11t9 11q-2-6-9-6t-9 6z"
        fill="#21160f"
      />
      <circle cx="17" cy="17" r="1" fill="#17243c" />
      <circle cx="23" cy="17" r="1" fill="#17243c" />
      <path d="M17.5 20.5q2.5 2 5 0" stroke="#17243c" fill="none" />
    </svg>
  );
}

export function Story({
  children,
  who = "Maya",
  face = <MayaFace />,
}: {
  children: ReactNode;
  who?: string;
  face?: ReactNode;
}) {
  return (
    <BaseStory who={who} face={face}>
      {children}
    </BaseStory>
  );
}

export function Reflection(props: { prompts: string[]; slug: string; scope: string }) {
  return <BaseReflection {...props} example={reflectionExample(props.slug)} />;
}

/** Says whether a pick was right, then explains. */
export function Verdict({ right, children }: { right: boolean; children: ReactNode }) {
  return (
    <p role="status" className={`mt-2 rounded-xl p-3 text-sm leading-relaxed ${right ? "bg-mint/60" : "bg-peach/60"}`}>
      <b>{right ? "✓ Right." : "↺ Not quite."}</b> {children}
    </p>
  );
}

/** One labelled set of radio choices, two or three across. */
export function RadioRow({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: ReactNode;
  options: { id: string; label: string }[];
  value?: string;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{legend}</legend>
      <div className={`mt-3 grid gap-2 ${options.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {options.map((o) => (
          <label
            key={o.id}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2 ${value === o.id ? "border-brand bg-lavender/60" : "border-line hover:bg-canvas"}`}
          >
            <input
              type="radio"
              name={name}
              className="size-5 shrink-0 accent-brand"
              checked={value === o.id}
              onChange={() => onChange(o.id)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
