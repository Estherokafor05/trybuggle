"use client";
import { useState } from "react";
import { pagesFor, download } from "@/lib/playbook/download";
import { usePlaybook } from "./PlaybookProvider";
import { Field, Tick } from "./Workshop";
import { secondary } from "./parts";

export function Export({ speaker = false, photo = "" }: { speaker?: boolean; photo?: string }) {
  const { state } = usePlaybook();
  const [dark, setDark] = useState(false),
    [quotes, setQuotes] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const pages = pagesFor(state, speaker, quotes);
  if (!speaker && pages.length === 1)
    return (
      <p>Select a public or anonymised story above to generate your portfolio. Private projects stay out of the PDF.</p>
    );
  if (pages.length > 4) return <p>Choose up to six stories for a four-page portfolio.</p>;
  return (
    <>
      {!speaker && (
        <>
          <Field
            label="Template"
            value={dark ? "classic" : "modern"}
            change={(v) => setDark(v === "classic")}
            options={{ modern: "Violet · Modern", classic: "Navy · Classic" }}
          />
          <Tick label="Include received quotes with permission" checked={quotes} change={setQuotes} />
        </>
      )}
      <p>Check every line before sharing, including names and details from earlier drafts.</p>
      {pages.map((page, i) => (
        <div
          key={i}
          className={"space-y-3 whitespace-pre-wrap rounded-xl border border-line p-5 " + (dark ? "font-serif" : "")}
        >
          <strong className={dark ? "text-navy" : "text-brand-deep"}>
            Page {i + 1} · {speaker ? "Speaker kit" : i ? "Selected work" : "Portfolio"}
          </strong>
          {page.map((s, j) => s && <p key={j}>{s}</p>)}
        </div>
      ))}
      <button
        disabled={busy}
        className={secondary}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await download(pages, speaker, dark, photo);
          } catch (e) {
            setError(
              e instanceof Error && e.message.startsWith("This page")
                ? e.message
                : "Couldn’t create the PDF. Check your image and try again.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Preparing…" : "Download PDF"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
