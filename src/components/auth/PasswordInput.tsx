"use client";
import { useState } from "react";

/** A password box with an eye button to show or hide what's typed. */
export function PasswordInput({ id, className, ...input }: React.InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative mt-2">
      <input {...input} id={id} name={id} type={shown ? "text" : "password"} className={`${className ?? ""} mt-0 pr-14`} />
      <button
        type="button"
        aria-pressed={shown}
        aria-controls={id}
        onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-1 my-auto flex size-11 items-center justify-center rounded-lg text-muted hover:text-navy focus-visible:outline-2 focus-visible:outline-brand-deep"
      >
        <span className="sr-only">{shown ? "Hide password" : "Show password"}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="3" />
          {shown && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}
