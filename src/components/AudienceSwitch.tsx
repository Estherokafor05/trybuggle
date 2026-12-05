"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

const OPTIONS = [
  { href: "/", label: "For individuals", detail: "Learn about AI for yourself" },
  { href: "/organisations", label: "For organisations", detail: "Train your team, school or company" },
] as const;

/** The thin bar above the header: who Buggle Learn is for, so organisations know they're welcome. */
export function AudienceSwitch() {
  const pathname = usePathname() ?? "/";
  const forOrgs = pathname.startsWith("/organisations") || pathname.startsWith("/org/");
  const current = OPTIONS[forOrgs ? 1 : 0];
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const id = useId();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpenOn(null);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenOn(null);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <nav aria-label="Who Buggle Learn is for" className="border-b border-line/70 bg-lavender">
      <div ref={box} className="relative mx-auto flex max-w-[1232px] items-center px-4 sm:px-7">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          onClick={() => setOpenOn(open ? null : pathname)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-navy hover:underline hover:underline-offset-4"
        >
          <span className="sr-only">Buggle Learn: </span>
          {current.label}
          <svg aria-hidden="true" viewBox="0 0 20 20" className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </button>
        <ul
          id={`${id}-list`}
          hidden={!open}
          className="absolute left-4 top-full z-30 mt-1 grid w-[min(20rem,calc(100vw-2rem))] gap-1 rounded-2xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgba(23,36,60,0.16)] sm:left-7"
        >
          {OPTIONS.map((o) => (
            <li key={o.href}>
              <Link
                href={o.href}
                aria-current={o === current ? "true" : undefined}
                onClick={() => setOpenOn(null)}
                className={`flex min-h-12 flex-col justify-center rounded-xl px-3 py-2 ${o === current ? "bg-lavender" : "hover:bg-canvas"}`}
              >
                <span className="text-sm font-semibold text-navy">{o.label}</span>
                <span className="text-xs text-muted">{o.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
