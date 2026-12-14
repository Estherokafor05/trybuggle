import { ui } from "@/content/career-playbook";
import { auditText, BLANKS, EVIDENCE_BOXES, keys, stepTwoKeys as two, type PlaybookState } from "./rules";
import { AREAS, AUDIT_LIMIT } from "./schema";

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
    put("evidence", auditText(state));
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
      ? ["evidence"]
      : ["problem", "advantage", ...Array.from({ length: EVIDENCE_BOXES }, (_, i) => "result" + (i + 1))];
  if (!Object.entries(data).every(([k, v]) => allowed.includes(k) && typeof v === "string" && v.trim() && v.length <= (task === "audit" ? AUDIT_LIMIT : 5000)))
    return false;
  if (task === "position") return !!data.problem && Object.keys(data).some((k) => k.startsWith("result"));
  return !!data.evidence;
}

export function reviewLabels(): Answers {
  return { ...ui.blanks, topic1: "Topic 1", topic2: "Topic 2", topic3: "Topic 3", story: ui.ai.story };
}

export function inputLabels(): Answers {
  return {
    problem: ui.ai.problem,
    advantage: ui.ai.advantage,
    ...Object.fromEntries(
      Array.from({ length: EVIDENCE_BOXES }, (_, i) => ["result" + (i + 1), ui.result.replace("[n]", String(i + 1))]),
    ),
  };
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
