// The Career Visibility Playbook on the server: loading a learner's playbook,
// saving changes sent from their devices, and finishing steps.
//
// Every query is limited to the signed-in learner's own rows. Changes arrive
// already checked by parseRecord (src/lib/playbook/schema.ts). The latest
// change to a row wins; deletions blank the row and keep only a marker, so a
// deletion made on one device reaches the others.
import { columnsOf, KINDS, type Kind, type PlaybookRecord, type Value } from "@/lib/playbook/schema";
import { isOpen, missingFor, stateFrom } from "@/lib/playbook/rules";
import type { TransactionSql } from "postgres";
import { db } from "./database";

type Tx = TransactionSql;

/** The most changes one request may carry. The app sends them in smaller batches. */
export const MAX_BATCH = 200;
/** Device clocks can be wrong: a change is never dated more than 5 minutes ahead. */
const AHEAD = 5 * 60_000;
const KIND_LIST = Object.keys(KINDS) as Kind[];
const JSON_COLUMNS = new Set(["value", "links", "answers"]);

/** One learner at a time: their changes and step completions are written in order. */
const lock = (tx: Tx, learner: string) => tx`SELECT pg_advisory_xact_lock(hashtext(${`playbook:${learner}`}))`;

async function start(tx: Tx, learner: string) {
  await tx`INSERT INTO learners(id) VALUES(${learner}) ON CONFLICT DO NOTHING`;
  await tx`INSERT INTO playbook_cycles(learner_id, number) VALUES(${learner}, 1) ON CONFLICT DO NOTHING`;
}

function toRecord(kind: Kind, row: Record<string, unknown>): PlaybookRecord {
  const data: Record<string, Value> = {};
  for (const column of columnsOf(kind)) {
    const v = row[column];
    data[column] = v instanceof Date ? v.toISOString().slice(0, 10) : ((v ?? null) as Value);
  }
  return {
    kind,
    id: row.id as string,
    updatedAt: new Date(row.updated_at as string).toISOString(),
    ...(row.deleted_at ? { deleted: true } : {}),
    data,
  };
}

export type Loaded = { seq: number; records: PlaybookRecord[]; completed: number[]; cycle: number };

/**
 * The learner's playbook. With since=0, everything they have; otherwise only
 * rows changed after that point, including deletions.
 */
export async function loadPlaybook(learner: string, since = 0): Promise<Loaded> {
  return db().begin(async (tx) => {
    // Waits for any save of theirs still in progress, so nothing is skipped.
    await lock(tx, learner);
    await start(tx, learner);
    let seq = since;
    const records: PlaybookRecord[] = [];
    for (const kind of KIND_LIST) {
      const table = tx(KINDS[kind].table);
      const rows = since
        ? await tx`SELECT * FROM ${table} WHERE learner_id = ${learner} AND seq > ${since}`
        : await tx`SELECT * FROM ${table} WHERE learner_id = ${learner} AND deleted_at IS NULL`;
      for (const row of rows) {
        records.push(toRecord(kind, row));
        seq = Math.max(seq, Number(row.seq));
      }
    }
    if (!since) {
      // Nothing yet still gives a starting point, so the next load asks only for changes.
      const [{ last }] = await tx`SELECT CASE WHEN is_called THEN last_value ELSE 0 END AS last FROM playbook_seq`;
      seq = Math.max(seq, Number(last));
    }
    const steps = await tx`SELECT step FROM playbook_step_progress WHERE learner_id = ${learner}`;
    const [{ cycle }] = await tx`SELECT max(number) AS cycle FROM playbook_cycles WHERE learner_id = ${learner}`;
    return { seq, records, completed: steps.map((s) => Number(s.step)), cycle: Number(cycle) };
  });
}

export type SyncResult = { ok: true } | { error: "tooMany"; kind: Kind };

/** Saves changes from a device. A change older than what's stored is ignored. */
export async function syncPlaybook(learner: string, changes: PlaybookRecord[]): Promise<SyncResult> {
  if (changes.length > MAX_BATCH) throw new Error("Too many changes in one request");
  const latest = new Date(Date.now() + AHEAD);
  try {
    return await db().begin(async (tx) => {
      await lock(tx, learner);
      await start(tx, learner);
      const touched = new Set<Kind>();
      for (const change of changes) {
        const updatedAt = new Date(Math.min(Date.parse(change.updatedAt), latest.getTime()));
        const columns = columnsOf(change.kind);
        const values: Record<string, unknown> = {};
        for (const column of columns) {
          // A deletion blanks the row: only the marker is kept.
          const v = change.deleted ? null : (change.data[column] ?? null);
          values[column] = v !== null && JSON_COLUMNS.has(column) ? tx.json(v as never) : v;
        }
        const set = { ...values, updated_at: updatedAt, deleted_at: change.deleted ? updatedAt : null };
        const table = tx(KINDS[change.kind].table);
        await tx`
          INSERT INTO ${table} ${tx({ learner_id: learner, id: change.id, ...set })}
          ON CONFLICT (learner_id, id) DO UPDATE SET ${tx(set)}, seq = nextval('playbook_seq')
          WHERE ${table}.updated_at <= excluded.updated_at`;
        touched.add(change.kind);
      }
      for (const kind of touched) {
        const [{ n }] =
          await tx`SELECT count(*)::int AS n FROM ${tx(KINDS[kind].table)} WHERE learner_id = ${learner} AND deleted_at IS NULL`;
        if (n > KINDS[kind].limit) throw new TooMany(kind);
      }
      return { ok: true } as const;
    });
  } catch (error) {
    if (error instanceof TooMany) return { error: "tooMany", kind: error.kind };
    throw error;
  }
}

class TooMany extends Error {
  constructor(readonly kind: Kind) {
    super(`Too many ${kind}`);
  }
}

export type CompleteResult = { ok: true; completed: number[] } | { error: "locked" | "notReady"; missing?: string[] };

/** Marks step n complete, after checking it's open and its "Done when" rule is met. */
export async function completeStep(learner: string, n: number): Promise<CompleteResult> {
  return db().begin(async (tx) => {
    await lock(tx, learner);
    await start(tx, learner);
    const done = (await tx`SELECT step FROM playbook_step_progress WHERE learner_id = ${learner}`).map((s) =>
      Number(s.step),
    );
    if (!isOpen(n, done)) return { error: "locked" } as const;
    if (!done.includes(n)) {
      const records: PlaybookRecord[] = [];
      for (const kind of KIND_LIST)
        for (const row of await tx`SELECT * FROM ${tx(KINDS[kind].table)} WHERE learner_id = ${learner} AND deleted_at IS NULL`)
          records.push(toRecord(kind, row));
      const [{ cycle }] = await tx`SELECT max(number) AS cycle FROM playbook_cycles WHERE learner_id = ${learner}`;
      const missing = missingFor(n, stateFrom(records, done, Number(cycle)));
      if (missing.length) return { error: "notReady", missing } as const;
      await tx`INSERT INTO playbook_step_progress(learner_id, step) VALUES(${learner}, ${n}) ON CONFLICT DO NOTHING`;
      done.push(n);
    }
    return { ok: true, completed: done.sort((a, b) => a - b) } as const;
  });
}

/** Start another review without clearing the learner’s work or prior measurements. */
export async function nextCycle(learner: string, expected: number) {
  return db().begin(async (tx) => {
    await lock(tx, learner);
    const [current] = await tx`SELECT max(number) AS cycle FROM playbook_cycles WHERE learner_id=${learner}`;
    if (current.cycle !== expected || expected >= 100) return false;
    const removed = await tx`DELETE FROM playbook_step_progress WHERE learner_id=${learner} AND step=9 RETURNING step`;
    if (!removed.length) return false;
    await tx`UPDATE playbook_cycles SET completed_at=now() WHERE learner_id=${learner} AND number=${expected}`;
    await tx`INSERT INTO playbook_cycles(learner_id,number) VALUES(${learner},${expected + 1})`;
    await tx`INSERT INTO playbook_answers(learner_id,id,value,updated_at)
     VALUES(${learner},${"start." + (expected + 1)},to_jsonb(current_date::text),now()) ON CONFLICT DO NOTHING`;
    return true;
  });
}

/** Finished steps, for pages drawn on the server. */
export async function completedSteps(learner: string) {
  const rows = await db()`SELECT step FROM playbook_step_progress WHERE learner_id = ${learner}`;
  return rows.map((r) => Number(r.step)).sort((a, b) => a - b);
}
