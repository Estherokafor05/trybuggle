import { stepOne, ui } from "@/content/career-playbook";
import { baseline, BLANKS, EVIDENCE_BOXES, keys, searchCheckId, stepTwoKeys as two, type PlaybookState } from "./rules";
import { ACCURACY, AREAS, TOOLS } from "./schema";

export type Task = "audit" | "position";
export const fields = {
  audit: { summary: keys.searchAnswer, action1: keys.firstAction, action2: keys.secondAction },
  position: {
    ...Object.fromEntries(BLANKS.map((b) => [b, two.blank(b)])),
    topic1: two.topic(1),
    topic2: two.topic(2),
    topic3: two.topic(3),
    story: two.story,
  },
};
export type Answers = Record<string, string>;

// This is also what learners can inspect before sending. Never serialise the entire playbook.
export function inputs(task: Task, state: PlaybookState): Answers {
  const data: Answers = {};
  function put(key: string, value: unknown) {
    if (typeof value === "string" && value.trim()) data[key] = value.trim();
  }
  if (task === "audit") {
    const scores = baseline(state);
    for (const area of AREAS) if (scores[area]) data[area] = String(scores[area]);
    for (const tool of TOOLS) {
      const check = state.lists.ai_checks?.find((r) => r.id === searchCheckId(tool))?.data;
      put(tool + "Rating", check?.accuracy);
      put(tool + "Result", check?.answer);
    }
  } else {
    put("problem", state.answers[two.problem]);
    put("advantage", state.answers[two.advantage]);
    for (let i = 1; i <= EVIDENCE_BOXES; i++) put("result" + i, state.answers[two.evidence(i)]);
  }
  return data;
}

export function validInputs(task: Task, raw: unknown): raw is Answers {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const data = raw as Answers;
  const allowed: string[] =
    task === "audit"
      ? [...AREAS, ...TOOLS.flatMap((t) => [t + "Rating", t + "Result"])]
      : ["problem", "advantage", ...Array.from({ length: EVIDENCE_BOXES }, (_, i) => "result" + (i + 1))];
  if (!Object.entries(data).every(([k, v]) => allowed.includes(k) && typeof v === "string" && v.trim() && v.length <= 5000))
    return false;
  if (task === "position") return !!data.problem && Object.keys(data).some((k) => k.startsWith("result"));
  return (
    AREAS.every((k) => /^[1-5]$/.test(data[k])) &&
    TOOLS.every((t) => !data[t + "Rating"] || ACCURACY.some((a) => data[t + "Rating"] === a)) &&
    TOOLS.some((t) => data[t + "Result"])
  );
}

export function reviewLabels(task: Task): Answers {
  if (task === "position")
    return { ...ui.blanks, topic1: "Topic 1", topic2: "Topic 2", topic3: "Topic 3", story: ui.ai.story };
  return { summary: stepOne.searchAnswer, action1: ui.ai.action1, action2: ui.ai.action2 };
}

export function inputLabels(task: Task): Answers {
  if (task === "position")
    return {
      problem: ui.ai.problem,
      advantage: ui.ai.advantage,
      ...Object.fromEntries(
        Array.from({ length: EVIDENCE_BOXES }, (_, i) => ["result" + (i + 1), ui.result.replace("[n]", String(i + 1))]),
      ),
    };
  return Object.fromEntries([
    ...stepOne.areas.map((a) => [a.id, a.label]),
    ...stepOne.tools.flatMap((t) => [
      [t.id + "Rating", t.name + " · " + ui.ai.rating],
      [t.id + "Result", t.name],
    ]),
  ]);
}

export function parseDraft(task: Task, value: unknown): Answers | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const draft = value as Answers;
  const names = Object.keys(fields[task]);
  if (task === "audit") {
    names.push("area1", "area2");
    if (draft.area1 === draft.area2 || ![draft.area1, draft.area2].every((id) => AREAS.some((a) => a === id))) return null;
  }
  if (
    Object.keys(draft).length !== names.length ||
    !names.every((k) => typeof draft[k] === "string" && draft[k].length <= 2500 && (draft[k].trim() || k === "proof"))
  )
    return null;
  return draft;
}
