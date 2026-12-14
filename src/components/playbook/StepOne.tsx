"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { BASE, fill, stepOne, steps, ui } from "@/content/career-playbook";
import { inputs, parseDraft } from "@/lib/playbook/assistant";
import { AUDIT_LIMIT } from "@/lib/playbook/schema";
import { auditText, keys } from "@/lib/playbook/rules";
import { AnswerField, card, inputClass, primary, secondary } from "./parts";
import { usePlaybook } from "./PlaybookProvider";

const copy = ui.audit;

function SearchHelp() {
  const { answer } = usePlaybook();
  const name = String(answer(keys.name) ?? "").trim();
  const question = fill(stepOne.searchTest.question, {
    "your name": name || "[your name]",
    "your role": String(answer(keys.role) || "[your role]"),
    "your city": String(answer(keys.city) || "[your city]"),
  });
  return (
    <details className="my-2 text-sm">
      <summary className="cursor-pointer py-3 font-semibold text-brand-deep">{copy.help}</summary>
      <div className="space-y-3 rounded-2xl bg-canvas p-4">
        <p>{copy.guide}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <AnswerField answerKey={keys.name} label={ui.name} autoComplete="name" />
          <AnswerField answerKey={keys.role} label={ui.role} />
          <AnswerField answerKey={keys.city} label={ui.city} />
        </div>
        <p className="font-semibold wrap-anywhere">{question}</p>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={question} label={ui.copyQuestion} copiedLabel={ui.copied} className={secondary} />
          {stepOne.tools.map((tool) => (
            <a
              key={tool.id}
              className={secondary}
              target="_blank"
              rel="noopener noreferrer"
              href={
                "search" in tool
                  ? tool.search + encodeURIComponent(tool.id === "linkedin" && name ? name : question)
                  : tool.open
              }
            >
              {fill("search" in tool ? ui.searchTool : ui.openTool, { tool: tool.name })} ↗
            </a>
          ))}
        </div>
      </div>
    </details>
  );
}

export function StepOne() {
  const { state, answer, setAnswer, completeStep, ready } = usePlaybook();
  const text = auditText(state);
  const saved = answer(keys.report);
  const report = Array.isArray(saved) && saved.length === 5 ? saved : null;
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const done = state.completed.includes(1);
  const previous = [keys.searchAnswer, keys.firstAction, keys.secondAction]
    .map((k) => String(answer(k) || ""))
    .filter(Boolean);
  const showReport = report && !editing;
  const valid = !!text.trim() && text.length <= AUDIT_LIMIT;
  const [manual, setManual] = useState(false);
  const [saving, setSaving] = useState(false);
  const hasNote = !!String(answer(keys.searchAnswer) ?? "").trim();

  async function finish() {
    if (done || saving) return;
    setSaving(true);
    setError("");
    const result = await completeStep(1).catch(() => null);
    setSaving(false);
    if (!result || !("ok" in result)) setError(ui.saveFailed);
  }

  async function analyse() {
    if (!ready || busy || !valid) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/playbook/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: "audit", data: inputs("audit", state) }),
        signal: AbortSignal.timeout(32000),
      });
      if (response.status === 429) return setError(ui.ai.limit);
      if (response.status === 401) return setError(copy.signIn);
      if (!response.ok) throw new Error();
      const result = parseDraft("audit", await response.json());
      if (!result) throw new Error();
      setAnswer(keys.report, [result.summary, result.area1, result.action1, result.area2, result.action2]);
      setEditing(false);
      requestAnimationFrame(() => heading.current?.focus());
      await finish();
    } catch {
      setError(copy.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="playbook-grid rounded-3xl bg-brand-deep px-5 py-6 text-center text-white sm:py-8">
        <h1 ref={heading} tabIndex={-1} className="scroll-mt-24 font-display text-3xl font-bold text-balance sm:text-4xl">
          {showReport ? copy.heading : steps[0].title}
        </h1>
        <p className="mx-auto mt-2 max-w-[56ch] leading-relaxed wrap-anywhere">{showReport ? report[0] : steps[0].intro}</p>
      </header>
      <section className={card + " text-ink"} aria-labelledby="audit-heading">
        {showReport ? (
          <>
            <h2 id="audit-heading" className="sr-only">
              {copy.ready}
            </h2>
            <ol className="grid gap-4 sm:grid-cols-2">
              {[1, 3].map((index, i) => (
                <li key={index} className="rounded-2xl bg-canvas p-5">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 items-center justify-center rounded-full bg-brand-deep font-bold text-white"
                  >
                    {i + 1}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-bold">
                    {stepOne.areas.find((a) => a.id === report[index])?.label}
                  </h3>
                  <p className="mt-2 leading-relaxed wrap-anywhere">{report[index + 1]}</p>
                </li>
              ))}
            </ol>
            {!done && !busy && (
              <button type="button" className={secondary + " mt-4"} disabled={saving} onClick={finish}>
                {copy.retry}
              </button>
            )}
          </>
        ) : (
          <>
            <h2 id="audit-heading" className="font-display text-2xl font-bold">
              <label htmlFor="audit-text">{copy.evidence}</label>
            </h2>
            <p id="audit-hint" className="mt-2 text-muted">
              {copy.hint}
            </p>
            <SearchHelp />
            <textarea
              id="audit-text"
              className={inputClass + " min-h-36"}
              rows={5}
              value={text}
              placeholder={copy.example}
              disabled={!ready || busy}
              aria-describedby="audit-hint audit-count audit-privacy"
              maxLength={AUDIT_LIMIT}
              onChange={(e) => {
                setAnswer(keys.evidence, e.target.value);
                setError("");
                if (report) setAnswer(keys.report, []);
              }}
            />
            <p className="mt-1 text-right text-sm text-muted" id="audit-count">
              {text.length.toLocaleString("en-GB")} / {AUDIT_LIMIT.toLocaleString("en-GB")}
            </p>
            {text.length > AUDIT_LIMIT && <p role="alert">{copy.tooLong}</p>}
            <p id="audit-privacy" className="my-3 text-sm leading-relaxed text-muted">
              {copy.privacy}
            </p>
            <button
              type="button"
              className={primary + " w-full disabled:opacity-60 sm:w-auto"}
              onClick={analyse}
              disabled={!ready || !valid || busy || saving}
            >
              <span aria-hidden="true">✦</span>
              {busy ? copy.busy : ui.ai.first}
            </button>
            {report && (
              <button type="button" className={secondary + " mt-2 sm:ml-3"} onClick={() => setEditing(false)}>
                {copy.heading}
              </button>
            )}
            {!done && !busy && (
              <div className="mt-4">
                {!manual && !hasNote && !error && (
                  <button type="button" className={secondary} onClick={() => setManual(true)}>
                    {copy.manual}
                  </button>
                )}
                {(manual || hasNote || error) && (
                  <div className="space-y-3 rounded-2xl bg-canvas p-4">
                    <h3 className="font-semibold">{copy.manual}</h3>
                    <AnswerField answerKey={keys.searchAnswer} multiline label={copy.manualHint} />
                    <button
                      type="button"
                      disabled={!valid || !hasNote || saving}
                      className={secondary + " mt-3"}
                      onClick={finish}
                    >
                      {saving ? ui.saving : ui.markComplete}
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-peach p-3">
            {error}
          </p>
        )}
        {previous.length > 0 && done && (
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold">{copy.prior}</summary>
            {previous.map((value, i) => (
              <p key={i} className="mt-2 whitespace-pre-wrap wrap-anywhere">
                {value}
              </p>
            ))}
          </details>
        )}
        {(done || showReport) && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            {showReport && (
              <button
                type="button"
                className={secondary}
                disabled={busy}
                onClick={() => {
                  setEditing(true);
                  setError("");
                }}
              >
                {copy.edit}
              </button>
            )}
            {done && (
              <Link className={primary} href={BASE + "/step/2"}>
                {fill(ui.goTo, { next: 2 })} →
              </Link>
            )}
          </div>
        )}
      </section>
    </>
  );
}
