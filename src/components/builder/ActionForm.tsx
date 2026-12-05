"use client";
// A builder form: sends its fields to the builder action and shows any problem
// right above it, keeping whatever was typed. With `autosave`, it also saves a
// moment after typing stops (without leaving the page), and says so.
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { builderAction, type BuilderState } from "@/app/actions/builder";

const AUTOSAVE_DELAY = 1200;

export function ActionForm({
  fields,
  children,
  className,
  label,
  autosave,
}: {
  /** Hidden values: actor, op and the ids the change is about. */
  fields: Record<string, string>;
  children: ReactNode;
  className?: string;
  /** Names the form for screen readers when it has no heading of its own. */
  label?: string;
  /** The op to use when saving while typing, e.g. "block.autosave". */
  autosave?: string;
}) {
  const [state, dispatch, pending] = useActionState<BuilderState, FormData>(builderAction, {});
  const form = useRef<HTMLFormElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [dirty, setDirty] = useState(false);

  const saveNow = () => {
    window.clearTimeout(timer.current);
    if (!form.current || !autosave) return;
    const data = new FormData(form.current);
    data.set("op", autosave);
    // Files are uploaded on their own; an image picked in an old-style file box waits for "Save block".
    for (const [k, v] of [...data.entries()]) if (v instanceof File) data.delete(k);
    setDirty(false);
    startTransition(() => dispatch(data));
  };

  // Save before the page is hidden or closed.
  useEffect(() => {
    if (!autosave || !dirty) return;
    const flush = () => document.visibilityState === "hidden" && saveNow();
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, autosave]);

  return (
    <form
      ref={form}
      aria-label={label}
      aria-busy={pending || undefined}
      className={className}
      onInput={
        autosave
          ? (e) => {
              if ((e.target as HTMLInputElement).type === "file") return;
              setDirty(true);
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(saveNow, AUTOSAVE_DELAY);
            }
          : undefined
      }
      onSubmit={(e) => {
        e.preventDefault();
        window.clearTimeout(timer.current);
        setDirty(false);
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const data = new FormData(e.currentTarget, submitter);
        startTransition(() => dispatch(data));
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {state.error && (
        <p role="alert" className="basis-full rounded-2xl bg-peach p-3 text-sm leading-relaxed text-ink">
          {state.error}
        </p>
      )}
      <fieldset disabled={pending && !autosave} className="contents">
        {children}
      </fieldset>
      {autosave && (
        <p aria-live="polite" className="basis-full text-sm text-muted">
          {pending ? "Saving…" : dirty ? "Changes not saved yet" : state.saved && !state.error ? "All changes saved" : ""}
        </p>
      )}
    </form>
  );
}
