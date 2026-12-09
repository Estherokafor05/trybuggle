// When is a Read & Explore step actually finished, not just visited?
// Each rule mirrors the success state the activity itself shows the learner.
import type { ActivityState } from "@/lib/learning-state";

type All = Record<string, ActivityState>;
const m = (s: ActivityState | undefined, key: string) => s?.matches?.[key];
const allMatch = (s: ActivityState | undefined, expected: Record<string, string>) =>
  Object.entries(expected).every(([k, v]) => m(s, k) === v);
const dayPlaces = ["home", "journey", "centre", "shopping"];
/** Episode 2.3: which parts of Maya's first flyer draft to keep or change. */
/** Episode 2.4: which of the guide's safety requirements the AI checklist covers. */
export const pagesCheck: Record<string, "on" | "missing"> = { fire: "on", contacts: "on", firstaid: "missing" };
/** Episode 3.1: fine to share, remove the private details first, or never share. */
export const volunteerSort: Record<string, "fine" | "remove" | "never"> = {
  hours: "fine",
  newsletter: "fine",
  duplicates: "fine",
  members: "remove",
  complaint: "remove",
  notes: "remove",
  password: "never",
  card: "never",
  code: "never",
  health: "never",
};
/** Episode 3.2: the parts of the voice note that are reasons to stop and check. */
export const mumSigns = ["phone", "money", "now", "talk", "later"];
/** Episode 3.2: which would make a good family code word. */
export const mumCodeWords: Record<string, "good" | "found"> = { dog: "found", street: "found", team: "found", joke: "good" };
/** Episode 3.3: the parts of the post that are reasons to stop and check. */
export const videoSigns = ["money", "limited", "today", "account"];
/** Episode 3.4: the parts of the recruiter's messages that are red flags. */
export const jobFlags = ["fee", "giftcard", "deadline", "secret"];
/** Episode 3.4: what tells you very little about an offer, and what is a reason to check. */
export const jobSort: Record<string, "little" | "check"> = {
  spelling: "little",
  logo: "little",
  name: "little",
  replies: "little",
  pay: "check",
  hurry: "check",
};
/** Episode 3.5: what all four first pictures have in common. */
export const summerSame = ["parents", "children", "skin"];
/** Episode 3.5: the details Maya adds to her request. */
export const summerPromptParts = ["ages", "backgrounds", "groups", "disabilities"];
/** Episode 3.5: fine to do, or don't do it. */
export const summerHonest: Record<string, "ok" | "not"> = { photos: "ok", note: "ok", mayor: "not", voice: "not", hide: "not" };
/** Episode 4.1: the messages to finish, and using a model versus training it. */
export const kbPrompts = ["see", "thanks", "bring"];
export const kbSort: Record<string, "using" | "training"> = { suggest: "using", millions: "training", earlier: "using", adjust: "training" };
/** Episode 4.2: reasons that could explain an automated refusal. */
export const loanReasons = ["missing", "error", "rule", "concern", "bias"];
/** Episode 4.2: useful evidence about a business, or a measure that could mislead. */
export const loanMeasures: Record<string, "fair" | "mislead"> = { premises: "mislead", shopfront: "mislead", bills: "fair", orders: "fair" };
/** Episode 4.3: what each job needs. */
export const toolKinds: Record<string, "rule" | "prediction" | "content"> = {
  reminder: "rule",
  spam: "prediction",
  journey: "prediction",
  letter: "content",
  picture: "content",
  lights: "rule",
};
/** Episode 4.3: the checks Rosa and Maya make before using AI on the feedback. */
export const toolChecks = ["approved", "names", "themes", "serious"];
/** Episode 4.4: the steps where the tool should stop and wait for Theo. */
export const agentStops = ["book", "pay"];
/** Episode 4.4: assistant, workflow or agent. */
export const agentKinds: Record<string, "assistant" | "workflow" | "agent"> = {
  invite: "assistant",
  form: "workflow",
  halls: "agent",
  summary: "workflow",
  reply: "assistant",
};
export const flyerSort: Record<string, "keep" | "change"> = { opening: "change", date: "keep", place: "keep", ending: "change" };

const rules: Record<string, (s: ActivityState | undefined, all: All) => boolean> = {
  // Lesson 1
  meet: (s) => m(s, "q") === "systems",
  automatic: (s) => m(s, "timer") === "no" && (s?.stage ?? 0) >= 3,
  learn: (s) => Boolean(m(s, "test2")),
  request: (s) => (s?.stage ?? 0) >= 1,
  investigate: (s) => Boolean(s?.revised),
  reflect: (s) => m(s, "health") === "expert",
  // Lesson 2
  "day-map": (_s, all) => dayPlaces.every((id) => all[id]?.revised),
  home: (s) => Boolean(s?.revised),
  journey: (s) => Boolean(s?.revised),
  centre: (s) => Boolean(s?.revised),
  shopping: (s) => Boolean(s?.revised),
  "day-reflect": (_s, all) => dayPlaces.every((id) => all[id]?.revised),
  // Lesson 3
  "time-1950": (s) => m(s, "q") === "behaviour",
  "time-1956": (s) => m(s, "q") === "ai",
  "time-rules": (s) => m(s, "q") === "rule",
  "time-1997": (s) => allMatch(s, { chess: "rules", photos: "learn", printer: "rules", speech: "learn" }),
  "time-2022": (s) => m(s, "q") === "chat",
  "time-reflect": (s) => m(s, "q") === "decades",
  // Lesson 4
  "rec-desk": (s) => Object.keys(s?.matches ?? {}).length >= 4,
  "rec-reminder": (s) => m(s, "q") === "rule",
  "rec-checkin": (s) => m(s, "q") === "steps",
  "rec-inbox": (s) => (s?.stage ?? 0) >= 2,
  "rec-mistake": (s) => allMatch(s, { q1: "parking", q2: "deliveries", q3: "it", q4: "visitor" }),
  "rec-sort": (s) => allMatch(s, { calendar: "ordinary", tablet: "ordinary", inbox: "ai", sheet: "ordinary", chatbot: "unknown" }),
  // Lesson 5
  "hr-brief": (s) => {
    const chosen = new Set(s?.items ?? []);
    return s?.stage === 1 && ["job", "title", "tone"].every((x) => chosen.has(x)) && !chosen.has("names") && !chosen.has("cv");
  },
  "hr-facts": (s) => Boolean(s?.revised),
  "hr-questions": (s) => allMatch(s, { q1: "keep", q2: "keep", q3: "remove", q4: "keep", q5: "remove", q6: "keep" }),
  "hr-privacy": (s) => m(s, "q") === "approved",
  "hr-ranking": (s) => s?.stage === 1,
  "hr-checking": (s) => allMatch(s, { s1: "light", s2: "check", s3: "check", s4: "person", s5: "person" }),
  // Episode 2.1
  "chat-busy": (s) => allMatch(s, { newsletter: "yes", rooms: "no", emails: "yes", volunteers: "no", ideas: "yes" }),
  "chat-ask": (s) => (s?.stage ?? 0) >= 2,
  "chat-check": (s) => m(s, "q") === "fifty" && Boolean(s?.revised),
  "chat-why": (s) => Boolean(m(s, "w1")) && Boolean(m(s, "w2")),
  "chat-turn": (s) => m(s, "q") === "draft-check",
  // Episode 2.2
  "email-first": (s) => ["exciting", "family", "date"].every((id) => s?.items?.includes(id)),
  "email-missing": (s) => m(s, "q") === "who-what",
  "email-build": (s) => (s?.stage ?? 0) >= 2,
  "email-private": (s) => m(s, "q") === "describe",
  "email-turn": (s) => m(s, "q") === "clear",
  "flyer-first": (s) => allMatch(s, flyerSort),
  "flyer-next": (s) => m(s, "q") === "keep-change",
  "flyer-tone": (s) => (s?.stage ?? 0) >= 2,
  "flyer-check": (s) => m(s, "q") === "volunteer",
  "flyer-turn": (s) => m(s, "q") === "keep-change",
  "pages-first": (s) => m(s, "q") === "where",
  "pages-send": (s) => m(s, "q") === "check",
  "pages-check": (s) => allMatch(s, pagesCheck),
  "pages-fix": (s) => m(s, "q") === "honest",
  "pages-turn": (s) => m(s, "q") === "money",
  "grant-first": (s) => ["name", "amount", "link"].every((id) => s?.items?.includes(id)),
  "grant-check": (s) => m(s, "q") === "official",
  "grant-steer": (s) => (s?.stage ?? 0) >= 2,
  "grant-funder": (s) => m(s, "q") === "criteria",
  "grant-turn": (s) => m(s, "q") === "check",
  "list-where": (s) => (s?.stage ?? 0) >= 4,
  "list-sort": (s) => allMatch(s, volunteerSort),
  "list-takeout": (s) => (s?.stage ?? 0) >= 2,
  "list-settings": (s) => ["history", "training"].every((id) => s?.items?.includes(id)),
  "list-turn": (s) => m(s, "q") === "remove",
  "mum-listen": (s) => mumSigns.every((id) => s?.items?.includes(id)) && !s?.items?.includes("hi"),
  "mum-check": (s) => m(s, "q") === "saved",
  "mum-copy": (s) => (s?.stage ?? 0) >= 3,
  "mum-codeword": (s) => allMatch(s, mumCodeWords),
  "mum-turn": (s) => m(s, "q") === "check",
  "video-spot": (s) => videoSigns.every((id) => s?.items?.includes(id)) && !s?.items?.includes("camera"),
  "video-source": (s) => m(s, "q") === "official",
  "video-look": (s) => m(s, "q") === "notenough",
  "video-search": (s) => (s?.stage ?? 0) >= 3,
  "video-turn": (s) => m(s, "q") === "check",
  "job-flags": (s) => jobFlags.every((id) => s?.items?.includes(id)) && !s?.items?.includes("match"),
  "job-polish": (s) => allMatch(s, jobSort),
  "job-check": (s) => m(s, "q") === "search",
  "job-act": (s) => (s?.stage ?? 0) >= 3,
  "job-turn": (s) => m(s, "q") === "check",
  "summer-look": (s) => summerSame.every((id) => s?.items?.includes(id)) && (s?.items ?? []).every((id) => summerSame.includes(id)),
  "summer-pattern": (s) => m(s, "q") === "pattern",
  "summer-prompt": (s) => (s?.stage ?? 0) >= 1,
  "summer-honest": (s) => allMatch(s, summerHonest),
  "summer-turn": (s) => m(s, "q") === "again",
  "kb-predict": (s) => kbPrompts.every((id) => !!m(s, id)),
  "kb-train": (s) => (s?.stage ?? 0) >= 4,
  "kb-test": (s) => m(s, "q") === "new",
  "kb-sort": (s) => allMatch(s, kbSort),
  "kb-turn": (s) => m(s, "q") === "rare",
  "loan-reasons": (s) => loanReasons.every((id) => s?.items?.includes(id)) && !s?.items?.includes("proved"),
  "loan-examples": (s) => (s?.stage ?? 0) >= 3,
  "loan-measure": (s) => allMatch(s, loanMeasures),
  "loan-groups": (s) => m(s, "q") === "groups",
  "loan-turn": (s) => m(s, "q") === "ask",
  "tool-sort": (s) => allMatch(s, toolKinds),
  "tool-reminder": (s) => m(s, "q") === "schedule",
  "tool-oneoff": (s) => m(s, "flag") === "ramp",
  "tool-checks": (s) => toolChecks.every((id) => s?.items?.includes(id)) && (s?.items ?? []).every((id) => toolChecks.includes(id)),
  "tool-turn": (s) => m(s, "q") === "needs",
  "agent-stop": (s) => agentStops.every((id) => s?.items?.includes(id)) && (s?.items ?? []).every((id) => agentStops.includes(id)),
  "agent-kinds": (s) => allMatch(s, agentKinds),
  "agent-request": (s) => m(s, "q") === "clear",
  "agent-permissions": (s) => ["search", "approval"].every((id) => s?.items?.includes(id)) && !["pay", "email"].some((id) => s?.items?.includes(id)),
  "agent-turn": (s) => m(s, "q") === "list",
};

/** True once the learner has done what the step asks, not merely opened it. */
export function stepComplete(stepId: string, all: All) {
  return rules[stepId]?.(all[stepId], all) ?? false;
}
