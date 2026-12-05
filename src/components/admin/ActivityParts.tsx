// Pieces shared by the Activity page and the activity sections on learner,
// organisation and team pages.
import Link from "next/link";
import type { ReactNode } from "react";
import { ago, dateTime } from "@/components/admin/format";
import { Pill } from "@/components/admin/table";
import { peopleLabel, PEOPLE_FAILED, peopleSummary, place } from "@/components/admin/activity-labels";
import type { ActivityItem } from "@/server/activity";

/** "5 min ago" with the exact time underneath. */
export function When({ at }: { at: string }) {
  return (
    <span className="block whitespace-nowrap">
      <span className="block font-semibold text-ink">{ago(at)}</span>
      <span className="block text-xs text-muted">{dateTime(at)}</span>
    </span>
  );
}

/** Place, then IP address. */
export function Where({ city, country, ip }: { city: string | null; country: string | null; ip?: string | null }) {
  const p = place({ city, country });
  return (
    <span className="block">
      <span className="block">{p ?? <span className="text-muted">Unknown place</span>}</span>
      {ip && <span className="ph-mask block font-mono text-xs text-muted">{ip}</span>}
    </span>
  );
}

export const learnerHref = (id: string) => `/admin/learners/${encodeURIComponent(id)}`;

/** Who did it: a link to their learner page, or "Deleted account". */
export function Who({ item }: { item: Pick<ActivityItem, "user" | "email"> }) {
  if (!item.user && !item.email) return <span className="text-muted">Unknown</span>;
  if (!item.email) return <span className="text-muted">Deleted account</span>;
  return item.user ? (
    <Link href={learnerHref(item.user)} className="ph-mask break-all font-semibold text-navy underline-offset-4 hover:underline">
      {item.email}
    </Link>
  ) : (
    <span className="ph-mask break-all">
      {item.email} <span className="text-xs text-muted">(no account)</span>
    </span>
  );
}

/** What happened, with the failed pill and one line of detail. */
export function What({ item }: { item: Pick<ActivityItem, "action" | "target" | "details"> }) {
  const extra = peopleSummary(item.details);
  const target = item.action === "lesson.opened" || item.action === "lesson.completed" || item.action.startsWith("check.") ? null : item.target;
  return (
    <span className="block min-w-0">
      <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">
        {PEOPLE_FAILED.has(item.action) && <Pill tone="amber">{item.action === "check.failed" ? "Not passed" : "Failed"}</Pill>}
        {peopleLabel(item.action)}
      </span>
      {(extra || target) && <span className="ph-mask block break-words text-xs text-muted">{[extra, target].filter(Boolean).join(" · ")}</span>}
    </span>
  );
}

/** A compact timeline for a learner or organisation page. */
export function Timeline({ items, showWho = false, empty }: { items: ActivityItem[]; showWho?: boolean; empty: ReactNode }) {
  if (!items.length) return <p className="mt-3 text-sm text-muted">{empty}</p>;
  return (
    <ol className="mt-3 grid gap-0 divide-y divide-line/70">
      {items.map((e) => (
        <li key={e.id} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_10rem_11rem] sm:gap-4">
          <span className="min-w-0">
            <What item={e} />
            {showWho && (
              <span className="mt-0.5 block text-xs">
                <Who item={e} />
              </span>
            )}
          </span>
          <span className="text-sm">
            <When at={e.at} />
          </span>
          <span className="min-w-0 text-sm">
            <Where city={e.city} country={e.country} ip={e.ip} />
            {e.device && <span className="block text-xs text-muted">{e.device}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
