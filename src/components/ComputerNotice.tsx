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
