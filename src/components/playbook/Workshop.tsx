"use client";
import { useState, type ReactNode } from "react";
import { KINDS, type Kind, type Data } from "@/lib/playbook/schema";
import { usePlaybook } from "./PlaybookProvider";
import { card, inputClass, secondary } from "./parts";

export const title = "font-display text-xl font-bold text-ink";
export const grid = "grid gap-4 sm:grid-cols-2";
export function Panel({ name, children, fold = false }: { name: string; children: ReactNode; fold?: boolean }) {
  const body = <div className="mt-4 space-y-4">{children}</div>;
  return fold ? (
    <details className={card}>
      <summary className="cursor-pointer font-semibold text-navy">{name}</summary>
      {body}
    </details>
  ) : (
    <section className={card}>
      <h2 className={title}>{name}</h2>
      {body}
    </section>
  );
}
export function Copy({ text }: { text: string }) {
  const [status, set] = useState("");
  return (
    <>
      <button
        className={secondary}
        type="button"
        disabled={!text.trim()}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("Copied");
          } catch {
            set("Select the text and copy it manually.");
          }
          setTimeout(() => set(""), 2500);
        }}
      >
        Copy
      </button>{" "}
      <span role="status">{status}</span>
    </>
  );
}
type Options = Record<string, string>;
export function Field({
  label,
  value,
  change,
  options,
  type = "text",
  max = 5000,
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  options?: Options;
  type?: string;
  max?: number;
}) {
  const attrs = {
    value,
    onChange: (e: { target: { value: string } }) => change(e.target.value),
    className: inputClass + " font-normal min-w-0",
  };
  return (
    <label className="block min-w-0 font-semibold">
      {label}
      {options ? (
        <select {...attrs}>
          <option value="">Choose…</option>
          {Object.entries(options).map(([k, v]) => (
            <option value={k} key={k}>
              {v}
            </option>
          ))}
        </select>
      ) : type === "long" ? (
        <textarea rows={3} maxLength={max} {...attrs} />
      ) : (
        <input type={type} maxLength={max} {...attrs} />
      )}
    </label>
  );
}
export function Choice({ id, label, options, type }: { id: string; label: string; options?: Options; type?: string }) {
  const { answer, setAnswer } = usePlaybook();
  return (
    <Field label={label} value={String(answer(id) ?? "")} change={(v) => setAnswer(id, v)} options={options} type={type} />
  );
}
export function Draft({
  id,
  label,
  seed,
  short = false,
  words,
}: {
  id: string;
  label: string;
  seed: string;
  short?: boolean;
  words?: number;
}) {
  const { answer, setAnswer } = usePlaybook();
  const value = String(answer(id) ?? seed.slice(0, 5000));
  return (
    <div className="space-y-2">
      <Field label={label} value={value} change={(v) => setAnswer(id, v)} type={short ? "text" : "long"} />
      {words && (
        <p className="text-sm text-muted">
          {value.match(/\S+/g)?.length ?? 0} words · aim for {words}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {answer(id) == null && value.trim() && (
          <button className={secondary} onClick={() => setAnswer(id, value)}>
            Keep this draft
          </button>
        )}
        <Copy text={value} />
      </div>
    </div>
  );
}
export function Tick({ label, checked, change }: { label: ReactNode; checked: boolean; change: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input
        className="mt-0.5 size-5 shrink-0 accent-brand-deep"
        type="checkbox"
        checked={checked}
        onChange={(e) => change(e.target.checked)}
      />
      {label}
    </label>
  );
}
export function Checklist({ id, items }: { id: string; items: string[] }) {
  const { answer, setAnswer } = usePlaybook();
  return (
    <div>
      {items.map((v, i) => (
        <Tick key={v} label={v} checked={!!answer(id + i)} change={(on) => setAnswer(id + i, on)} />
      ))}
    </div>
  );
}
export type Column = [string, string, (string | Options)?];
export type Editor = { d: Data; id: string; patch: (d: Data) => void; index: number };
export function Fields({ kind, d, patch, fields }: { kind: Kind; d: Data; patch: (d: Data) => void; fields: Column[] }) {
  return (
    <>
      {fields.map(([key, label, type]) => {
        const columns: Record<string, { max?: number; t: string }> = KINDS[kind].columns;
        const col = columns[key];
        if (type === "tick") return <Tick key={key} label={label} checked={!!d[key]} change={(v) => patch({ [key]: v })} />;
        return (
          <Field
            key={key}
            label={label}
            type={typeof type === "string" ? type : "text"}
            options={typeof type === "object" ? type : undefined}
            max={col.t === "text" ? col.max : undefined}
            value={String(d[key] ?? "")}
            change={(v) => patch({ [key]: v ? (col.t === "int" ? Number(v) : v) : null })}
          />
        );
      })}
    </>
  );
}
export function Collection({
  kind,
  name,
  fields,
  initial = {},
  filter,
  children,
  order = false,
}: {
  kind: Kind;
  name: string;
  fields: Column[];
  initial?: Data;
  filter?: (d: Data) => boolean;
  children?: (e: Editor) => ReactNode;
  order?: boolean;
}) {
  const { state, updateRow, removeRow } = usePlaybook();
  const rows = (state.lists[kind] ?? []).filter((r) => !filter || filter(r.data));
  if (order) rows.sort((a, b) => Number(a.data.position) - Number(b.data.position));
  const [active, set] = useState<string>();
  function move(i: number, j: number) {
    const item = rows.splice(i, 1)[0];
    rows.splice(j, 0, item);
    rows.forEach((r, position) => updateRow(kind, r.id, { position }));
  }
  return (
    <div className="space-y-3">
      {rows.map(({ id, data: d }, index) => {
        const patch = (v: Data) => updateRow(kind, id, v);
        return (
          <details
            className="rounded-2xl border border-line bg-canvas p-4"
            key={id}
            open={active === id || (!active && rows.length === 1) || (!d[fields[0][0]] && kind === "proof_items" && !active)}
            onToggle={(e) => {
              if (e.currentTarget.open) set(id);
              else if (active === id) set("-");
            }}
          >
            <summary className="cursor-pointer font-semibold text-navy">
              {index + 1}. {String(d[fields[0][0]] || name).slice(0, 75)}
            </summary>
            <div className="mt-4 space-y-3">
              <Fields kind={kind} d={d} patch={patch} fields={fields} />
              {children?.({ id, d, patch, index })}
              <div className="flex flex-wrap gap-2">
                {order && index > 0 && (
                  <button className={secondary} onClick={() => move(index, index - 1)}>
                    Move up
                  </button>
                )}
                {order && index < rows.length - 1 && (
                  <button className={secondary} onClick={() => move(index, index + 1)}>
                    Move down
                  </button>
                )}
                <button
                  className={secondary}
                  onClick={() => {
                    if (confirm("Remove this " + name + "?")) removeRow(kind, id);
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          </details>
        );
      })}
      {(state.lists[kind]?.length ?? 0) < KINDS[kind].limit && (
        <button
          className={secondary}
          onClick={() => {
            const id = crypto.randomUUID();
            updateRow(kind, id, order ? { ...initial, position: rows.length } : initial);
            set(id);
          }}
        >
          + Add {name}
        </button>
      )}
    </div>
  );
}
export const options = (items: string[]) => Object.fromEntries(items.map((v) => [v, v]));
export function dateKey(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function plus(day: string, n: number) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
export function monday(day = dateKey()) {
  return plus(day, -((new Date(day + "T12:00:00").getDay() + 6) % 7));
}
