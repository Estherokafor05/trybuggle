// A short note, shown on phones only, for tools that are made for a computer
// (the admin area and the course builder). They still work on a phone.
export function ComputerNotice({ what }: { what: string }) {
  return (
    <p className="mb-5 flex items-start gap-3 rounded-2xl bg-sky p-4 text-sm leading-relaxed text-ink md:hidden">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0 text-sky-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
      <span>
        <strong className="font-semibold">{what} works best on a computer.</strong> It still works on a phone, but it&apos;s easier on a
        bigger screen.
      </span>
    </p>
  );
}

/**
 * For tools that only make sense on a computer (like the lesson builder): on
 * phones, a short "open this on a computer" message instead of the tool.
 */
export function ComputerOnly({
  what,
  message,
  back,
  children,
}: {
  what: string;
  /** Replaces the usual "… is made for a bigger screen" line. */
  message?: string;
  back?: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <>
      <section aria-labelledby="computer-only-title" className="grid justify-items-start gap-3 rounded-3xl bg-sky p-6 text-ink md:hidden">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-10 text-sky-ink" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M8 20h8M12 16v4" />
        </svg>
        <h2 id="computer-only-title" className="text-xl font-bold">
          Move to a computer
        </h2>
        <p className="leading-relaxed">{message ?? `${what} is made for a bigger screen. Open this page on a laptop or desktop computer to use it.`}</p>
        {back && (
          <a href={back.href} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-5 font-semibold text-navy hover:bg-lavender">
            {back.label}
          </a>
        )}
      </section>
      <div className="hidden md:block">{children}</div>
    </>
  );
}
