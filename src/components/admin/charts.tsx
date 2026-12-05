// Small charts for the admin area, drawn on the server with no extra library.
// Colours come from the site's colour settings, so they work in light and dark
// mode. Each chart has a hidden table with the same numbers for screen readers.
import Link from "next/link";
import type { ReactNode } from "react";

/** A top for the axis that splits into 4 whole, round steps (4, 8, 12, 20, 40, 100…). */
const niceMax = (n: number) => {
  if (n <= 4) return 4;
  const raw = n / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 3, 5, 10].map((f) => f * mag).find((s) => s >= raw && Number.isInteger(s)) ?? 10 * mag;
  return step * 4;
};

function Hidden({ caption, rows }: { caption: string; rows: [string, string | number][] }) {
  return (
    // Tables won't shrink below their content, so the hiding goes on a wrapper.
    <div className="sr-only">
      <table>
        <caption>{caption}</caption>
        <tbody>
          {rows.map(([k, v]) => (
            <tr key={k}>
              <th scope="row">{k}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A filled line over time. */
export function AreaChart({ points, label, format = String }: { points: { x: string; value: number }[]; label: string; format?: (n: number) => string }) {
  const max = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const w = 600;
  const h = 200;
  const step = points.length > 1 ? w / (points.length - 1) : w;
  const coords = points.map((p, i) => [i * step, h - (p.value / max) * h] as const);
  const line = coords.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;
  const ticks = [max, (max * 3) / 4, max / 2, max / 4, 0];
  const show = [0, Math.floor((points.length - 1) / 2), points.length - 1];
  return (
    <div>
      <div className="flex gap-3">
        <div aria-hidden="true" className="flex h-48 flex-col justify-between py-0 text-right text-[0.7rem] tabular-nums text-muted">
          {ticks.map((t) => (
            <span key={t} className="-my-1.5 leading-3">
              {format(Math.round(t))}
            </span>
          ))}
        </div>
        <div className="relative h-48 flex-1">
          <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">
            {ticks.map((t) => (
              <span key={t} className="border-t border-dashed border-line/80" />
            ))}
          </div>
          <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
            <defs>
              <linearGradient id="admin-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--color-brand)" stopOpacity="0.35" />
                <stop offset="100%" stopColor="var(--color-brand)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill="url(#admin-area)" />
            <path d={line} fill="none" stroke="var(--color-brand)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>
      <div aria-hidden="true" className="mt-2 flex justify-between pl-8 text-[0.7rem] text-muted">
        {show.map((i) => (
          <span key={i}>{points[i]?.x}</span>
        ))}
      </div>
      <Hidden caption={label} rows={points.map((p) => [p.x, format(p.value)])} />
    </div>
  );
}

/** Columns, one per period or item. */
export function BarChart({
  bars,
  label,
  format = String,
  highlightLast = true,
}: {
  bars: { x: string; sub?: string; value: number }[];
  label: string;
  format?: (n: number) => string;
  highlightLast?: boolean;
}) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  return (
    <div>
      <div aria-hidden="true" className="flex h-48 items-end gap-2 border-b border-line/80 sm:gap-3">
        {bars.map((b, i) => {
          const last = highlightLast && i === bars.length - 1;
          return (
            <div key={b.x} className="flex h-full flex-1 flex-col justify-end">
              <span className={`mb-1 text-center text-[0.7rem] font-semibold tabular-nums ${b.value ? "text-ink" : "text-muted"}`}>{format(b.value)}</span>
              <span
                className={`block min-h-1 rounded-t-xl ${last ? "bg-brand" : "bg-hero-lavender"}`}
                style={{ height: `${Math.max(2, (b.value / max) * 85)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div aria-hidden="true" className="mt-2 flex gap-2 text-center text-[0.7rem] leading-tight text-muted sm:gap-3">
        {bars.map((b) => (
          <span key={b.x} className="flex-1">
            {b.x}
            {b.sub !== undefined && <span className="block min-h-[1em] text-[0.65rem]">{b.sub}</span>}
          </span>
        ))}
      </div>
      <Hidden caption={label} rows={bars.map((b) => [b.sub ? `${b.x} ${b.sub}` : b.x, format(b.value)])} />
    </div>
  );
}

/** A ring split into parts, with the headline number in the middle. */
export function Donut({ parts, label, centre, centreLabel }: { parts: { label: string; value: number; color: string }[]; label: string; centre: ReactNode; centreLabel: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  let offset = 25;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
      <div className="relative size-44 shrink-0">
        <svg aria-hidden="true" viewBox="0 0 42 42" className="size-full -rotate-0">
          <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--color-line)" strokeWidth="5" />
          {total > 0 &&
            parts.map((p) => {
              const share = (p.value / total) * 100;
              const seg = (
                <circle
                  key={p.label}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="none"
                  stroke={p.color}
                  strokeWidth="5"
                  strokeDasharray={`${share} ${100 - share}`}
                  strokeDashoffset={offset}
                />
              );
              offset -= share;
              return seg;
            })}
        </svg>
        <div aria-hidden="true" className="absolute inset-0 grid place-content-center text-center">
          <span className="font-display text-2xl font-bold text-ink">{centre}</span>
          <span className="text-xs text-muted">{centreLabel}</span>
        </div>
      </div>
      <ul className="grid gap-2 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-full" style={{ background: p.color }} />
            <span className="text-ink">{p.label}</span>
            <span className="font-semibold tabular-nums text-ink">{p.value}</span>
            <span className="text-muted">({total ? Math.round((p.value / total) * 100) : 0}%)</span>
          </li>
        ))}
      </ul>
      <Hidden caption={label} rows={parts.map((p) => [p.label, p.value])} />
    </div>
  );
}

/** Steps people go through, each bar sized against the first step. */
export function Funnel({ steps, label }: { steps: { label: string; value: number }[]; label: string }) {
  const top = Math.max(1, steps[0]?.value ?? 0);
  return (
    <ol aria-label={label} className="grid gap-3">
      {steps.map((s, i) => {
        const prev = i ? steps[i - 1].value : null;
        const kept = prev ? Math.round((s.value / prev) * 100) : null;
        return (
          <li key={s.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-ink">{s.label}</span>
              <span className="tabular-nums text-ink">
                <b>{s.value}</b>
                {kept !== null && <span className="ml-2 text-xs text-muted">{kept}% of the step before</span>}
              </span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-lavender">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.max(s.value ? 2 : 0, (s.value / top) * 100)}%`, opacity: 1 - i * 0.1 }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A number card with an optional change against the period before. */
export function Stat({ label, value, detail, change, href, tone = "bg-white", compared = "the 30 days before" }: { label: string; value: ReactNode; detail?: ReactNode; change?: number | null; href?: string; tone?: string; compared?: string }) {
  const body = (
    <>
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-2">
        <span className="font-display text-[clamp(1.4rem,4vw,1.9rem)] font-bold leading-none text-ink">{value}</span>
        {change !== undefined && change !== null && (
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${change >= 0 ? "bg-mint text-mint-ink" : "bg-blush text-ink"}`}>
            {change >= 0 ? "↑" : "↓"} {Math.abs(change)}%<span className="sr-only"> compared with {compared}</span>
          </span>
        )}
      </p>
      {detail && <p className="mt-2 text-sm text-muted">{detail}</p>}
    </>
  );
  const cls = `block min-w-0 rounded-3xl border border-line/70 p-4 sm:p-5 shadow-[0_1px_2px_rgba(23,36,60,0.04)] ${tone}`;
  return href ? (
    <Link href={href} className={`${cls} transition-colors hover:border-brand/50`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** A white card with a title row, used for each chart and list. */
export function Panel({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  const id = `panel-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={`min-w-0 rounded-3xl border border-line/70 bg-white p-5 shadow-[0_1px_2px_rgba(23,36,60,0.04)] sm:p-6 ${className}`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="text-lg font-bold text-ink">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
