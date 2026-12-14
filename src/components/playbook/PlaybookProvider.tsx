"use client";
// The playbook on this device. Every change is kept on the device straight
// away (so nothing is lost offline), then sent to the server about a second
// after typing stops. Changes from the learner's other devices come back on
// each sync. Signing out clears the device copy (ClearPlaybookOnSignOut).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { recordKey, type Data, type Kind, type PlaybookRecord, type Value } from "@/lib/playbook/schema";
import { keys, stateFrom, type PlaybookState } from "@/lib/playbook/rules";
import { PLAYBOOK_STORAGE_PREFIX } from "@/lib/device";

const VERSION = 1;
const DEBOUNCE = 800;
const RETRY = 15_000;
const BATCH = 100;

type Saved = {
  v: number;
  seq: number;
  records: Record<string, PlaybookRecord>;
  pending: Record<string, PlaybookRecord>;
  completed: number[];
  cycle: number;
};
export type SaveStatus = "saved" | "saving" | "offline" | "failed";

type Playbook = {
  state: PlaybookState;
  status: SaveStatus;
  /** True once the device copy has been read (and, when online, refreshed). */
  ready: boolean;
  offlineKey: string;
  answer: (key: string) => Value | undefined;
  setAnswer: (key: string, value: Value) => void;
  row: (kind: Kind, id: string) => Data | undefined;
  updateRow: (kind: Kind, id: string, changes: Data) => void;
  removeRow: (kind: Kind, id: string) => void;
  restart: () => Promise<boolean>;
  completeStep: (n: number) => Promise<{ ok: true } | { error: string; missing?: string[] }>;
};

const Context = createContext<Playbook | null>(null);

export function usePlaybook() {
  const playbook = useContext(Context);
  if (!playbook) throw new Error("usePlaybook needs a PlaybookProvider");
  return playbook;
}

const empty = (completed: number[]): Saved => ({ v: VERSION, seq: 0, records: {}, pending: {}, completed, cycle: 1 });

function read(storageKey: string, completed: number[]): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null") as Saved | null;
    if (saved?.v === VERSION) return { ...saved, completed: [...new Set([...saved.completed, ...completed])] };
  } catch {}
  return empty(completed);
}

export function PlaybookProvider({
  user,
  accountName,
  completed,
  children,
}: {
  user: string;
  accountName: string;
  /** Finished steps as the server knew them when the page was drawn. */
  completed: number[];
  children: ReactNode;
}) {
  const storageKey = `${PLAYBOOK_STORAGE_PREFIX}${user}`;
  const saved = useRef<Saved>(empty(completed));
  // What the screen shows: a copy of the saved playbook, replaced on every change.
  const [snap, setSnap] = useState<Pick<Saved, "records" | "completed" | "cycle">>(() => ({
    records: {},
    completed,
    cycle: 1,
  }));
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [ready, setReady] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sending = useRef<Promise<boolean> | null>(null);

  const commit = useCallback(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved.current));
    } catch {}
    const s = saved.current;
    setSnap({ records: { ...s.records }, completed: [...s.completed], cycle: s.cycle });
  }, [storageKey]);

  const pull = useCallback(async () => {
    const res = await fetch(`/api/playbook?since=${saved.current.seq}`, { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) throw new Error(String(res.status));
    const body = (await res.json()) as { seq: number; records: PlaybookRecord[]; completed: number[]; cycle: number };
    const s = saved.current;
    for (const r of body.records) {
      const key = recordKey(r.kind, r.id);
      const mine = s.pending[key];
      if (mine && mine.updatedAt > r.updatedAt) continue; // our newer change is still on its way
      delete s.pending[key];
      s.records[key] = r;
    }
    s.seq = body.seq;
    s.completed = body.completed;
    s.cycle = body.cycle;
    commit();
  }, [commit]);

  /** Sends everything waiting. Resolves true when nothing is left to send. */
  const flush = useCallback((): Promise<boolean> => {
    clearTimeout(timer.current);
    sending.current ??= (async () => {
      try {
        // A click on Continue can share an in-flight autosave. Drain edits made
        // while pulling server changes before telling completion it is safe to run.
        do {
          while (Object.keys(saved.current.pending).length) {
            setStatus("saving");
            const batch = Object.values(saved.current.pending).slice(0, BATCH);
            const res = await fetch("/api/playbook/sync", {
              method: "POST",
              credentials: "same-origin",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ changes: batch }),
            });
            if (!res.ok) throw new Error(String(res.status));
            for (const sent of batch) {
              const key = recordKey(sent.kind, sent.id);
              if (saved.current.pending[key]?.updatedAt === sent.updatedAt) delete saved.current.pending[key];
            }
            commit();
          }
          await pull();
        } while (Object.keys(saved.current.pending).length);
        setStatus("saved");
        return true;
      } catch {
        setStatus(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "failed");
        timer.current = setTimeout(() => void flush(), RETRY);
        return false;
      } finally {
        sending.current = null;
      }
    })();
    return sending.current;
  }, [commit, pull]);

  const put = useCallback(
    (record: PlaybookRecord) => {
      const key = recordKey(record.kind, record.id);
      saved.current.records[key] = record;
      saved.current.pending[key] = record;
      commit();
      setStatus(navigator.onLine ? "saving" : "offline");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), DEBOUNCE);
    },
    [commit, flush],
  );

  // Start from the device copy, then catch up with the server.
  useEffect(() => {
    saved.current = read(storageKey, completed);
    commit();
    void (async () => {
      await flush();
      setReady(true);
      const s = saved.current;
      const answer = (k: string) => s.records[recordKey("answers", k)];
      const now = new Date().toISOString();
      // Reminders go out in the learner's own time zone.
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zone && zone.length <= 80 && answer(keys.timezone)?.data.value !== zone)
        put({ kind: "answers", id: keys.timezone, updatedAt: now, data: { value: zone } });
      // Start with the name on their account; they can change it.
      if (!answer(keys.name) && accountName.trim())
        put({ kind: "answers", id: keys.name, updatedAt: now, data: { value: accountName.trim().slice(0, 5000) } });
    })();
    const online = () => void flush();
    const hidden = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", hidden);
      clearTimeout(timer.current);
      if (Object.keys(saved.current.pending).length) void flush();
    };
    // Runs once per learner; completed and accountName are starting values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const value = useMemo<Playbook>(() => {
    const s = snap;
    const state = stateFrom(Object.values(s.records), s.completed, s.cycle);
    const now = () => new Date().toISOString();
    return {
      state,
      status,
      ready,
      offlineKey: storageKey + ".offline",
      answer: (key) => s.records[recordKey("answers", key)]?.data.value ?? undefined,
      setAnswer: (key, v) => put({ kind: "answers", id: key, updatedAt: now(), data: { value: v } }),
      row: (kind, id) => {
        const r = s.records[recordKey(kind, id)];
        return r && !r.deleted ? r.data : undefined;
      },
      updateRow: (kind, id, changes) => {
        // Merge with the latest copy, not the last drawn one, so quick changes all count.
        const before = saved.current.records[recordKey(kind, id)];
        put({ kind, id, updatedAt: now(), data: { ...(before && !before.deleted ? before.data : {}), ...changes } });
      },
      removeRow: (kind, id) => put({ kind, id, updatedAt: now(), deleted: true, data: {} }),
      restart: async () => {
        if (!(await flush())) return false;
        const response = await fetch("/api/playbook/cycle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cycle: s.cycle }),
        });
        await pull();
        return response.ok;
      },
      completeStep: async (n) => {
        if (!(await flush())) return { error: "offline" };
        const res = await fetch(`/api/playbook/steps/${n}/complete`, { method: "POST", credentials: "same-origin" });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) return { error: body.error ?? "failed", missing: body.missing };
        saved.current.completed = body.completed;
        commit();
        return { ok: true };
      },
    };
  }, [snap, status, ready, put, flush, commit, pull, storageKey]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
