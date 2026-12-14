"use client";

import { useState } from "react";
import { stepOne, ui } from "@/content/career-playbook";
import {
  fields,
  inputLabels,
  inputs,
  parseDraft,
  reviewLabels,
  validInputs,
  type Answers,
  type Task,
} from "@/lib/playbook/assistant";
import { usePlaybook } from "./PlaybookProvider";
import { inputClass, primary, secondary } from "./parts";

const copy = ui.ai;

export function Assistant({ task }: { task: Task }) {
  const { state, ready, answer, setAnswer } = usePlaybook();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState<Answers | null>(null);
  const [snapshot, setSnapshot] = useState("");
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const audit = task === "audit";
  const targets: Answers = fields[task];
  const data = inputs(task, state);
  const labels = inputLabels(task);
  const names = reviewLabels(task);
  const prior = Object.fromEntries(Object.entries(targets).map(([k, id]) => [k, String(answer(id) ?? "")]));
  const current = JSON.stringify({ data, prior });
  const body = JSON.stringify({ task, data });
  const changed = draft && snapshot !== current;
  const need = !validInputs(task, data)
    ? audit
      ? copy.auditNeed
      : copy.positionNeed
    : new TextEncoder().encode(body).length > 36000
      ? copy.long
      : "";
  const picked = Object.keys(targets).filter((k) => selected[k] && draft?.[k].trim());

  async function generate() {
    if (busy || !ready || need) return;
    setDraft(null);
    setBusy(true);
    setMessage("");
    setSnapshot(current);
    try {
      const response = await fetch("/api/playbook/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(32000),
      });
      if (response.status === 429) return setMessage(copy.limit);
      if (!response.ok) throw new Error();
      const result = parseDraft(task, await response.json());
      if (!result) throw new Error();
      if (audit) {
        for (const n of [1, 2]) {
          const id = result["area" + n];
          const label = stepOne.areas.find((a) => a.id === id)!.label;
          result["action" + n] = label + " (" + data[id] + "/5)\n" + result["action" + n];
        }
      }
      setDraft(result);
      setSelected(Object.fromEntries(Object.keys(targets).map((k) => [k, !prior[k].trim() && !!result[k]])));
    } catch {
      setMessage(copy.failed);
    } finally {
      setBusy(false);
    }
  }

  function apply() {
    if (!draft || changed) return;
    for (const k of picked) setAnswer(targets[k], draft[k].trim());
    setDraft(null);
    setMessage(copy.done);
  }

  return (
    <section
      id="ai-help"
      aria-labelledby="ai-heading"
      className="scroll-mt-24 rounded-3xl border border-brand/30 bg-lavender/50 p-5 sm:p-7"
    >
      <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-sm font-semibold text-brand-deep">
        <span aria-hidden="true">✦</span>
        {copy.label}
      </p>
      <h2 id="ai-heading" className="mt-3 font-display text-2xl font-bold text-ink">
        {copy[task]}
      </h2>
      <p className="mt-2 text-ink">{audit ? copy.auditHint : copy.positionHint}</p>
      {need ? (
        <p className="mt-4 font-medium text-muted">{need}</p>
      ) : (
        <>
          <p className="mt-4 text-sm leading-relaxed text-muted">{copy.privacy}</p>
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer py-2 font-semibold text-brand-deep">{copy.preview}</summary>
            <dl className="space-y-2 rounded-xl bg-white p-4 text-ink">
              {Object.entries(data).map(([k, v]) => (
                <div key={k} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
                  <dt className="font-semibold">{labels[k]}</dt>
                  <dd className="whitespace-pre-wrap wrap-anywhere">{v}</dd>
                </div>
              ))}
            </dl>
          </details>
        </>
      )}
      {(!draft || changed) && !need && (
        <button type="button" disabled={!ready || busy} className={primary + " mt-3 disabled:opacity-70"} onClick={generate}>
          {busy ? copy.busy : changed ? copy.again : audit ? copy.first : copy.second}
        </button>
      )}
      <p role="status" className="mt-2 text-sm font-semibold text-ink">
        {busy ? copy.busy : message || (changed ? copy.changed : draft ? copy.review : "")}
      </p>
      {draft && !changed && (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-muted">{copy.check}</p>
          {Object.keys(targets).map((k) => (
            <div key={k} className="rounded-2xl bg-white p-4 text-ink">
              <label className="block font-semibold" htmlFor={"draft-" + k}>
                {names[k]}
              </label>
              {prior[k] && (
                <p className="mt-2 text-sm wrap-anywhere text-muted">
                  <b>{copy.existing}</b> · {prior[k]}
                </p>
              )}
              <textarea
                id={"draft-" + k}
                rows={k === "story" ? 6 : audit ? 4 : 2}
                className={inputClass}
                maxLength={5000}
                value={draft[k]}
                placeholder={k === "proof" ? copy.proofHint : undefined}
                onChange={(e) => setDraft({ ...draft, [k]: e.target.value })}
              />
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  className="size-5 accent-brand-deep"
                  checked={selected[k]}
                  onChange={(e) => setSelected({ ...selected, [k]: e.target.checked })}
                />
                {copy.use}
                <span className="sr-only">{names[k]}</span>
              </label>
            </div>
          ))}
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primary + " disabled:opacity-60"} disabled={!picked.length} onClick={apply}>
              {copy.apply}
            </button>
            <button type="button" className={secondary} onClick={() => setDraft(null)}>
              {copy.dismiss}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
