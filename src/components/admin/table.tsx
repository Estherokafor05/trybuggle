// Shared pieces for admin lists: a filter bar, a table that turns into
// stacked cards on phones, coloured status pills, avatars and paging.
import Link from "next/link";
import type { ReactNode } from "react";
import { initials, toneFor } from "@/lib/people";
import { Icon } from "./icons";

export type Tone = "green" | "blue" | "amber" | "pink" | "grey" | "purple";
const TONES: Record<Tone, { pill: string; dot: string }> = {
  green: { pill: "bg-mint text-mint-ink", dot: "bg-teal" },
  blue: { pill: "bg-sky text-sky-ink", dot: "bg-[#3b8ed8]" },
  amber: { pill: "bg-peach text-amber-ink", dot: "bg-[#e09445]" },
  pink: { pill: "bg-blush text-pink-ink", dot: "bg-[#e0659f]" },
  grey: { pill: "bg-canvas text-muted ring-1 ring-line/80", dot: "bg-muted" },
  purple: { pill: "bg-lavender text-brand-deep", dot: "bg-brand" },
};

/** A small coloured label with a dot, like "● Completed". */
export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone].pill}`}>
      <span aria-hidden="true" className={`size-1.5 rounded-full ${TONES[tone].dot}`} />
      {children}
    </span>
  );
}

/** A round picture of someone's initials, in a soft colour that stays the same for them. */
export function Initials({ name, size = "size-9" }: { name: string; size?: string }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full text-xs font-bold text-navy ${size} ${toneFor(name)}`}>
      {initials(name)}
    </span>
  );
}

/** A person's name and email, with their initials. */
export function Person({ name, email, href }: { name: string; email?: string | null; href?: string }) {
  const body = (
    <span className="flex min-w-0 items-center gap-3">
      <Initials name={name || email || "?"} />
      <span className="ph-mask min-w-0">
        <span className="block truncate font-semibold text-ink">{name || "No name"}</span>
        {email && <span className="block truncate text-sm text-muted">{email}</span>}
      </span>
    </span>
  );
  return href ? (
    <Link href={href} className="block min-w-0 rounded-xl hover:underline hover:underline-offset-4">
      {body}
    </Link>
  ) : (
    body
  );
}

/**
 * The bar above a list: quick filters as chips (links), a search box, and an
 * optional view switch. Everything is a link or a GET form, so it works without
 * JavaScript and the address can be shared.
 */
export function FilterBar({
  action,
  q,
  placeholder,
  chips,
  keep = {},
  aside,
}: {
  action: string;
  q?: string;
  placeholder: string;
  chips?: { label: string; href: string; active: boolean; count?: number }[];
  keep?: Record<string, string | undefined>;
  aside?: ReactNode;
}) {
  return (
    <section aria-label="Filters" className="mb-5 rounded-3xl border border-line/70 bg-white p-4 shadow-[0_1px_2px_rgba(23,36,60,0.04)] sm:p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {chips && (
          <nav aria-label="Quick filters" className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <Link
                key={c.label}
                href={c.href}
                aria-current={c.active ? "true" : undefined}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
                  c.active ? "bg-navy text-white" : "bg-canvas text-ink ring-1 ring-line/80 hover:bg-lavender"
                }`}
              >
                {c.label}
                {c.count !== undefined && <span className={`text-xs ${c.active ? "text-white/80" : "text-muted"}`}>{c.count}</span>}
              </Link>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <form action={action} role="search" aria-label="Search this list" className="relative min-w-0 flex-1 lg:w-72 lg:flex-none">
            {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
            <label htmlFor="list-search" className="sr-only">
              {placeholder}
            </label>
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              id="list-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder={placeholder}
              className="min-h-10 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm text-ink placeholder:text-muted"
            />
          </form>
          {aside}
        </div>
      </div>
    </section>
  );
}

/** A two-way switch such as List / Board. */
export function ViewSwitch({ options }: { options: { label: string; href: string; active: boolean; icon: "list" | "board" }[] }) {
  return (
    <nav aria-label="View" className="inline-flex rounded-full bg-canvas p-1 ring-1 ring-line/80">
      {options.map((o) => (
        <Link
          key={o.label}
          href={o.href}
          aria-current={o.active ? "page" : undefined}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${o.active ? "bg-white text-navy shadow-sm" : "text-muted hover:text-navy"}`}
        >
          <Icon name={o.icon} className="size-4" />
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * A table on wide screens; on phones each row becomes a card and each cell
 * shows its column name (from `label`) beside the value.
 */
export function DataTable({ title, count, columns, children, empty, footer }: { title: string; count?: ReactNode; columns: string[]; children: ReactNode; empty?: ReactNode; footer?: ReactNode }) {
  return (
    <section aria-labelledby="table-title" className="min-w-0 rounded-3xl border border-line/70 bg-white p-4 shadow-[0_1px_2px_rgba(23,36,60,0.04)] sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 px-1">
        <h2 id="table-title" className="text-lg font-bold text-ink">
          {title}
        </h2>
        {count !== undefined && <span className="text-sm text-muted">{count}</span>}
      </div>
      {empty ?? (
        <table className="w-full border-separate border-spacing-0 text-sm max-md:block">
          <thead className="max-md:sr-only">
            <tr>
              {columns.map((c, i) => (
                <th
                  key={c}
                  scope="col"
                  className={`bg-canvas px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.08em] text-muted ${i === 0 ? "rounded-l-2xl" : ""} ${i === columns.length - 1 ? "rounded-r-2xl" : ""}`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-md:grid max-md:grid-cols-[minmax(0,1fr)] max-md:gap-3">{children}</tbody>
        </table>
      )}
      {footer}
    </section>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return (
    <tr className="align-middle max-md:grid max-md:grid-cols-[minmax(0,1fr)] max-md:gap-2 max-md:rounded-2xl max-md:bg-canvas max-md:p-3 md:[&>td]:border-b md:[&>td]:border-line/60 md:last:[&>td]:border-b-0 md:hover:bg-canvas/60">
      {children}
    </tr>
  );
}

export function Cell({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <td
      data-label={label}
      className={`px-3 py-3 text-ink max-md:flex max-md:min-w-0 max-md:items-center max-md:justify-between max-md:gap-3 max-md:p-0 max-md:before:shrink-0 max-md:before:text-xs max-md:before:font-semibold max-md:before:uppercase max-md:before:tracking-[0.08em] max-md:before:text-muted max-md:before:content-[attr(data-label)] ${className}`}
    >
      {children}
    </td>
  );
}

/** The first cell of a row: no label on phones, since it names the row. */
export function MainCell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <td data-label={label} className="max-w-[20rem] px-3 py-3 max-md:max-w-none max-md:p-0">
      {children}
    </td>
  );
}

/** Previous / next page links. */
export function Pager({ page, hasMore, href }: { page: number; hasMore: boolean; href: (page: number) => string }) {
  if (page <= 1 && !hasMore) return null;
  const btn = "inline-flex min-h-10 items-center gap-1 rounded-full px-4 text-sm font-semibold ring-1 ring-line/80";
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 px-1">
      {page > 1 ? (
        <Link href={href(page - 1)} className={`${btn} bg-white text-navy hover:bg-lavender`}>
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted">Page {page}</span>
      {hasMore ? (
        <Link href={href(page + 1)} className={`${btn} bg-white text-navy hover:bg-lavender`}>
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** A friendly empty state inside a list. */
export function Empty({ children }: { children: ReactNode }) {
  return <p className="grid min-h-40 place-content-center rounded-2xl bg-canvas px-4 text-center text-sm text-muted">{children}</p>;
}

/** Builds a list page address from its current settings, dropping empty ones. */
export function listHref(path: string, params: Record<string, string | number | undefined | null>) {
  const parts = Object.entries(params)
    .filter(([k, v]) => v !== undefined && v !== null && v !== "" && !(k === "page" && Number(v) <= 1))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return parts.length ? `${path}?${parts.join("&")}` : path;
}
