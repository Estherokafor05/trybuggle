// What the Career Visibility Playbook stores, and what each value may hold.
// Shared by the app (to save on the device) and the server (to check every
// change before it is written). Tables are in migrations/029_career_playbook.sql.

// Returning learners can have six 3,000-character results plus tool labels.
export const AUDIT_LIMIT = 20_000;
export const AUDIT_EVIDENCE = "s1.evidence";
export const AUDIT_REPORT = "s1.report";
export const TOOLS = ["google", "linkedin", "chatgpt", "gemini", "perplexity", "copilot"] as const;
export const AI_TOOLS = ["chatgpt", "gemini", "perplexity", "copilot"] as const;
export const ACCURACY = ["accurate", "partly", "wrong", "nothing"] as const;
export const AREAS = [
  "positioning",
  "proof",
  "linkedin",
  "online",
  "ai",
  "content",
  "network",
  "speaking",
] as const;
export const CHECKPOINT_DAYS = [0, 30, 60, 90] as const;

export type Tool = (typeof TOOLS)[number];
export type Accuracy = (typeof ACCURACY)[number];
export type Area = (typeof AREAS)[number];

type Column =
  | { t: "text"; max: number }
  | { t: "int"; min: number; max: number }
  | { t: "bool" }
  | { t: "date" }
  | { t: "enum"; values: readonly string[] }
  | { t: "links" }
  | { t: "answer" }
  | { t: "texts"; keys: readonly string[] };

const text = (max: number): Column => ({ t: "text", max });
const int = (min: number, max: number): Column => ({ t: "int", min, max });
const oneOf = (...values: string[]): Column => ({ t: "enum", values });
const bool: Column = { t: "bool" };
const date: Column = { t: "date" };
const cycle = int(1, 100);
const position = int(0, 10_000);

/** Every synced kind: its table, its columns, and how many rows one person may keep. */
export const KINDS = {
  answers: { table: "playbook_answers", limit: 500, columns: { value: { t: "answer" } } },
  proof_items: {
    table: "playbook_proof_items",
    limit: 50,
    columns: {
      position,
      title: text(200),
      format: oneOf("case_study", "articles", "portfolio_page", "repository", "walkthrough", "framework", "mentorship", "invited", "change_led"),
      context: text(3000),
      challenge: text(3000),
      approach: text(3000),
      result: text(3000),
      lesson: text(3000),
      links: { t: "links" },
      public: oneOf("yes", "anonymised", "no"),
      in_portfolio: bool,
    },
  },
  endorsers: {
    table: "playbook_endorsers",
    limit: 50,
    columns: {
      position,
      name: text(200),
      role: text(200),
      relationship: text(200),
      ask: oneOf("recommendation", "testimonial", "quote"),
      status: oneOf("to_ask", "asked", "received"),
      quote: text(1500),
    },
  },
  ideas: {
    table: "playbook_ideas",
    limit: 300,
    columns: {
      text: text(500),
      topic: int(1, 3),
      content_type: oneOf("lesson", "point_of_view", "how_to", "case_study", "curated", "behind_the_scenes"),
    },
  },
  posts: {
    table: "playbook_posts",
    limit: 500,
    columns: { cycle, idea_id: text(80), planned_on: date, published_on: date },
  },
  contacts: {
    table: "playbook_contacts",
    limit: 300,
    columns: {
      name: text(200),
      group: oneOf("champions", "peers", "connectors", "decision_makers", "rising_talent"),
      last_contact_on: date,
      next_action: text(500),
    },
  },
  gives: {
    table: "playbook_gives",
    limit: 500,
    columns: { given_on: date, person: text(200), what: text(500) },
  },
  companies: {
    table: "playbook_companies",
    limit: 50,
    columns: { company: text(200), why: text(1000), followed: bool, job_alert: bool, decision_makers: text(1000) },
  },
  outlets: {
    table: "playbook_outlets",
    limit: 100,
    columns: {
      outlet: text(200),
      audience: text(500),
      contact: text(300),
      pitched_on: date,
      outcome: oneOf("waiting", "yes", "no", "not_now"),
      posted: bool,
      recording: bool,
      featured: bool,
      thanked: bool,
    },
  },
  talks: {
    table: "playbook_talks",
    limit: 50,
    columns: { position, kind: oneOf("idea", "past"), title: text(300), abstract: text(2000), link: text(500) },
  },
  platforms: {
    table: "playbook_platforms",
    limit: 50,
    columns: { platform: text(200), url: text(500), up_to_date: bool, action: text(500) },
  },
  mentions: {
    table: "playbook_mentions",
    limit: 200,
    columns: { site: text(200), url: text(500), mentioned_on: date },
  },
  ai_checks: {
    table: "playbook_ai_checks",
    limit: 500,
    columns: {
      cycle,
      step: int(1, 9),
      tested_on: date,
      tool: { t: "enum", values: TOOLS },
      prompt: oneOf("who_is", "experts", "find_me"),
      answer: text(3000),
      accuracy: { t: "enum", values: ACCURACY },
      fix_source: text(500),
    },
  },
  todos: {
    table: "playbook_todos",
    limit: 300,
    columns: { check_id: text(80), rule_key: text(80), text: text(300), done_on: date },
  },
  self_scores: {
    table: "playbook_self_scores",
    limit: 1000,
    columns: { cycle, day: int(0, 90), area: { t: "enum", values: AREAS }, score: int(1, 5), notes: text(2000) },
  },
  scorecard: {
    table: "playbook_scorecard",
    limit: 1000,
    columns: {
      cycle,
      day: int(0, 90),
      measure: oneOf("profile_views", "search_appearances", "inbound_messages", "invitations", "conversations", "ai_accuracy", "referrals"),
      amount: int(0, 10_000_000),
      rating: oneOf("yes", "partly", "no"),
    },
  },
  journal: {
    table: "playbook_journal",
    limit: 200,
    columns: {
      cycle,
      kind: oneOf("monthly", "quarterly"),
      entry_on: date,
      answers: { t: "texts", keys: ["went_well", "didnt", "change", "led_to", "known_for", "stop_start_continue"] },
    },
  },
  reminder_prefs: {
    table: "playbook_reminder_prefs",
    limit: 20,
    columns: { enabled: bool, time: text(5) },
  },
} as const satisfies Record<string, { table: string; limit: number; columns: Record<string, Column> }>;

export type Kind = keyof typeof KINDS;
export type Value = string | number | boolean | null | string[] | Record<string, string>;
export type Data = Record<string, Value>;

/** One saved row: the same shape on the device, over the network and from the server. */
export type PlaybookRecord = {
  kind: Kind;
  id: string;
  updatedAt: string;
  deleted?: boolean;
  data: Data;
};

export const isKind = (kind: unknown): kind is Kind => typeof kind === "string" && Object.hasOwn(KINDS, kind);
const ID = /^[A-Za-z0-9_.:-]{1,80}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const plainText = (v: unknown, max: number) => typeof v === "string" && v.length <= max && !v.includes("\u0000");

function validValue(column: Column, v: unknown): v is Value {
  if (v === null) return true;
  switch (column.t) {
    case "text":
      return plainText(v, column.max);
    case "int":
      return Number.isInteger(v) && (v as number) >= column.min && (v as number) <= column.max;
    case "bool":
      return typeof v === "boolean";
    case "date":
      return typeof v === "string" && DATE.test(v) && !Number.isNaN(Date.parse(v));
    case "enum":
      return typeof v === "string" && column.values.includes(v);
    case "links":
      return Array.isArray(v) && v.length <= 10 && v.every((x) => plainText(x, 500));
    case "texts":
      return (
        typeof v === "object" &&
        !Array.isArray(v) &&
        Object.entries(v as object).every(([k, x]) => column.keys.includes(k) && plainText(x, 3000))
      );
    case "answer":
      // A typed answer, a number, a tick, or a short list (for example core topics or days).
      return (
        plainText(v, 5000) ||
        (typeof v === "number" && Number.isFinite(v)) ||
        typeof v === "boolean" ||
        (Array.isArray(v) && v.length <= 50 && v.every((x) => plainText(x, 500)))
      );
  }
}

/** Checks one incoming record. Returns it cleaned, or null if anything is wrong. */
export function parseRecord(raw: unknown): PlaybookRecord | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (Object.keys(r).some((k) => !["kind", "id", "updatedAt", "deleted", "data"].includes(k))) return null;
  if (!isKind(r.kind) || typeof r.id !== "string" || !ID.test(r.id)) return null;
  if (typeof r.updatedAt !== "string" || Number.isNaN(Date.parse(r.updatedAt))) return null;
  if (r.deleted !== undefined && typeof r.deleted !== "boolean") return null;
  if (r.kind === "reminder_prefs" && !["posting", "reconnect", "ai_test", "check_in", "quarterly"].includes(r.id)) return null;
  const columns: Record<string, Column> = KINDS[r.kind].columns;
  const data = r.data ?? {};
  if (typeof data !== "object" || Array.isArray(data)) return null;
  const clean: Data = {};
  for (const [key, value] of Object.entries(data as object)) {
    if (!Object.hasOwn(columns, key)) return null;
    if (r.kind === "answers" && r.id === AUDIT_EVIDENCE && value !== null) {
      if (!plainText(value, AUDIT_LIMIT)) return null;
    } else if (r.kind === "answers" && r.id === AUDIT_REPORT && value !== null) {
      // The Claude response validator accepts individual suggestions up to 2,500 characters.
      if (!Array.isArray(value) || ![0, 5].includes(value.length) || !value.every(x => plainText(x, 2500))) return null;
    } else if (!validValue(columns[key], value)) return null;
    if (r.kind === "reminder_prefs" && key === "time" && value !== null && !TIME.test(value as string)) return null;
    clean[key] = value as Value;
  }
  return { kind: r.kind, id: r.id, updatedAt: new Date(r.updatedAt).toISOString(), ...(r.deleted ? { deleted: true } : {}), data: clean };
}

export const columnsOf = (kind: Kind) => Object.keys(KINDS[kind].columns);
export const recordKey = (kind: Kind, id: string) => `${kind}:${id}`;
