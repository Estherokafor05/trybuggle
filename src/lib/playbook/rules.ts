// The Career Visibility Playbook's rules, shared by the app and the server:
// what each step needs before it can be marked complete ("Done when"), which
// steps are open, what to do next, and your two priorities.
import { AUDIT_EVIDENCE, AUDIT_REPORT, TOOLS, AREAS, type Area, type Data, type Kind, type PlaybookRecord, type Value } from "./schema";
import { fill, missingText, stepTwo } from "@/content/career-playbook";

export type Row = { id: string; data: Data };
export type PlaybookState = {
  answers: Record<string, Value>;
  lists: Partial<Record<Kind, Row[]>>;
  /** Finished steps. */
  completed: number[];
  cycle: number;
};

export function stateFrom(records: Iterable<PlaybookRecord>, completed: number[], cycle: number): PlaybookState {
  const state: PlaybookState = { answers: {}, lists: {}, completed: [...completed].sort((a, b) => a - b), cycle };
  for (const r of records) {
    if (r.deleted) continue;
    if (r.kind === "answers") state.answers[r.id] = r.data.value ?? null;
    else (state.lists[r.kind] ??= []).push({ id: r.id, data: r.data });
  }
  return state;
}

// Where Step 1 keeps its answers. Step 1 is the Day 0 baseline of cycle 1.
export const keys = {
  name: "profile.name",
  role: "profile.role",
  city: "profile.city",
  timezone: "profile.timezone",
  evidence: AUDIT_EVIDENCE,
  report: AUDIT_REPORT,
  searchAnswer: "s1.search_answer",
  firstAction: "s1.action.1",
  secondAction: "s1.action.2",
};
// Step 2: positioning. Later steps reuse the statement and the 3 topics.
export const BLANKS = ["audience", "outcome", "how", "proof"] as const;
export const stepTwoKeys = {
  problem: "s2.problem",
  evidence: (n: number) => `s2.evidence.${n}`,
  advantage: "s2.advantage",
  blank: (b: (typeof BLANKS)[number]) => `s2.statement.${b}`,
  topic: (n: number) => `s2.topic.${n}`,
  story: "s2.story",
};
export const EVIDENCE_BOXES = 5;
export const EVIDENCE_NEEDED = 3;

export const baselineId = (area: Area) => `c1-d0-${area}`;
export const searchCheckId = (tool: string) => `c1-s1-${tool}`;

const filled = (v: Value | undefined) => (typeof v === "string" ? v.trim().length > 0 : v !== null && v !== undefined);
const row = (state: PlaybookState, kind: Kind, id: string) => state.lists[kind]?.find((r) => r.id === id)?.data;

/** Day 0 self-scores, by area. */
export function baseline(state: PlaybookState): Partial<Record<Area, number>> {
  const out: Partial<Record<Area, number>> = {};
  for (const area of AREAS) {
    const score = row(state, "self_scores", baselineId(area))?.score;
    if (typeof score === "number") out[area] = score;
  }
  return out;
}

/** The two lowest scores, once all 8 areas are scored. Ties go to the area listed first. */
export function priorities(state: PlaybookState): Area[] | null {
  const scores = baseline(state);
  if (AREAS.some((a) => scores[a] === undefined)) return null;
  return [...AREAS].sort((a, b) => scores[a]! - scores[b]! || AREAS.indexOf(a) - AREAS.indexOf(b)).slice(0, 2);
}

export type Missing = keyof typeof missingText;

/** Existing learners can reuse their search text. Never prefill scores or accuracy labels. */
export function auditText(state: PlaybookState): string {
  const text = state.answers[keys.evidence];
  if (typeof text === "string") return text;
  return TOOLS.map((tool) => {
    const result = row(state, "ai_checks", searchCheckId(tool))?.answer;
    return typeof result === "string" && result.trim() ? tool + " · " + result.trim() : "";
  })
    .filter(Boolean)
    .join("\n\n");
}

function stepOneMissing(state: PlaybookState): Missing[] {
  if (!auditText(state).trim()) return ["search"];
  const report = state.answers[keys.report];
  if (Array.isArray(report) && report.length === 5 && report.every((item) => item.trim())) return [];
  return filled(state.answers[keys.searchAnswer]) ? [] : ["searchAnswer"];
}

/** "I help [audience] to [outcome] by [how you do it]. I have done this at [proof].", once all four blanks are filled. */
export function positioningStatement(state: PlaybookState): string | null {
  const v = (b: (typeof BLANKS)[number]) => {
    const value = state.answers[stepTwoKeys.blank(b)];
    return typeof value === "string" ? value.trim() : "";
  };
  if (!BLANKS.every((b) => v(b))) return null;
  return fill(stepTwo.statement.template, {
    audience: v("audience"),
    outcome: v("outcome"),
    "how you do it": v("how"),
    proof: v("proof"),
  });
}

/** Your 3 core topics, in order; blank ones are empty strings. */
export function coreTopics(state: PlaybookState): string[] {
  return [1, 2, 3].map((n) => {
    const value = state.answers[stepTwoKeys.topic(n)];
    return typeof value === "string" ? value.trim() : "";
  });
}

function stepTwoMissing(state: PlaybookState): Missing[] {
  const missing: Missing[] = [];
  const has = (k: string) => filled(state.answers[k]);
  if (!has(stepTwoKeys.problem)) missing.push("problem");
  let results = 0;
  for (let n = 1; n <= EVIDENCE_BOXES; n++) if (has(stepTwoKeys.evidence(n))) results++;
  if (results < EVIDENCE_NEEDED) missing.push("evidence");
  if (!has(stepTwoKeys.advantage)) missing.push("advantage");
  if (!positioningStatement(state)) missing.push("statement");
  if (coreTopics(state).some((t) => !t)) missing.push("topics");
  if (!has(stepTwoKeys.story)) missing.push("story");
  return missing;
}

/** What is still needed before step n can be marked complete. Empty means ready. */
export function missingFor(n: number, state: PlaybookState): Missing[] {
  if (n === 1) return stepOneMissing(state);
  if (n === 2) return stepTwoMissing(state);
  const rows = (kind: Kind) => (state.lists[kind] ?? []).map((r) => r.data);
  const has = (key: string) => filled(state.answers[key]);
  const missing: Missing[] = [];
  if (n === 3 && !rows("proof_items").some((d) => filled(d.title) && filled(d.approach) && filled(d.result)))
    missing.push("proofItem");
  if (n === 4 && !(has("headline") && has("about") && has("home"))) missing.push("profile");
  if (
    n === 5 &&
    !rows("ai_checks").some((d) => d.step === 5 && d.cycle === state.cycle && d.tool && filled(d.answer) && d.accuracy)
  )
    missing.push("mirror");
  if (n === 6) {
    if (rows("ideas").filter((d) => filled(d.text) && d.topic && d.content_type).length < 3) missing.push("ideas");
    if (!has("channel") || !has("time") || !has("start." + state.cycle)) missing.push("schedule");
  }
  if (n === 7) {
    if (!rows("contacts").some((d) => filled(d.name) && filled(d.next_action))) missing.push("contact");
    if (!has("ask")) missing.push("ask");
  }
  if (n === 8) {
    if (!rows("talks").some((d) => d.kind === "idea" && filled(d.title) && filled(d.abstract))) missing.push("talk");
    if (
      !has("nextRung") ||
      new Set(
        rows("outlets")
          .map((d) =>
            String(d.outlet ?? "")
              .trim()
              .toLowerCase(),
          )
          .filter(Boolean),
      ).size < 5
    )
      missing.push("pitch");
  }
  if (n === 9) {
    if (
      !rows("scorecard").some(
        (d) =>
          d.cycle === state.cycle &&
          d.day === 0 &&
          d.measure &&
          (d.measure === "ai_accuracy" ? d.rating : typeof d.amount === "number"),
      )
    )
      missing.push("measure");
    if (
      !rows("journal").some(
        (d) =>
          d.cycle === state.cycle && d.answers && typeof d.answers === "object" && Object.values(d.answers).some(filled),
      )
    )
      missing.push("review");
  }
  return missing;
}

/** Step 1 is always open; every other step opens once the one before is finished. */
export const isOpen = (n: number, completed: number[]) => n === 1 || completed.includes(n - 1);

/** The first open step that isn't finished, or null when all 9 are done. */
export function nextStep(completed: number[]) {
  for (let n = 1; n <= 9; n++) if (!completed.includes(n)) return isOpen(n, completed) ? n : null;
  return null;
}
