// The shape of AI for Testers content, as the lesson builder stores it.
import type { BlockKind } from "../../src/server/builder";

/** A block, with the same fields the builder's form sends. */
export type Block = { kind: Exclude<BlockKind, "part">; fields: Record<string, string> };

/** A step of Read and explore: a "Lesson part" block, then its blocks. */
export type Step = { title: string; intro?: string; blocks: Block[] };

export type Question = {
  prompt: string;
  options: string[];
  /** Which option is right, counted from 0. */
  correct: number;
  explanation: string;
};

export type Unit = {
  title: string;
  summary: string;
  minutes: number;
  computerOnly?: boolean;
  steps: Step[];
  check: Question[];
};

export type Chapter = { title: string; units: Unit[] };
