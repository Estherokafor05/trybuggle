"use client";
// A gift code with a button to copy it.
import { useState } from "react";

export function CopyCode({ code, label = "Gift code" }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-2">
      <code aria-label={label} className="min-w-0 max-w-full select-all rounded-lg [overflow-wrap:anywhere] bg-white px-2.5 py-1 font-mono text-sm font-semibold tracking-wide text-navy ring-1 ring-line">
        {/* A long link may wrap: let it break after its last "/" first. */}
        {code.includes("/") ? (
          <>
            {code.slice(0, code.lastIndexOf("/") + 1)}
            <wbr />
            {code.slice(code.lastIndexOf("/") + 1)}
          </>
        ) : (
          code
        )}
      </code>
      <button
        type="button"
        onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true), () => setCopied(false))}
        className="inline-flex min-h-9 items-center rounded-full border border-line bg-white px-3 text-xs font-semibold text-navy hover:bg-lavender"
      >
        {copied ? "Copied ✓" : "Copy"}
        <span className="sr-only"> {code}</span>
      </button>
    </span>
  );
}
