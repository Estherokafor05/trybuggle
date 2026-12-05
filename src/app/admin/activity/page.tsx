import type { Metadata } from "next";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { Stat } from "@/components/admin/charts";
import { dateTime } from "@/components/admin/format";
import { Cell, DataTable, Empty, FilterBar, listHref, MainCell, Pager, Pill, Row } from "@/components/admin/table";
import { actionLabel, FAILED_ACTIONS, place, summary } from "@/components/admin/activity-labels";
import { ACTIVITY_KINDS, activity, recentFailures, requireAdmin, type ActivityKind } from "@/server/admin";

export const metadata: Metadata = { title: "Activity" };

const isKind = (v: unknown): v is ActivityKind => typeof v === "string" && Object.hasOwn(ACTIVITY_KINDS, v);

// Everything done in the admin area: who, what, when, where and on what
// device, newest first. Nothing here can be changed or deleted.
export default async function AdminActivityPage({ searchParams }: { searchParams: Promise<{ kind?: string; q?: string; page?: string }> }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const kind: ActivityKind = isKind(params.kind) ? params.kind : "all";
  const q = (params.q ?? "").slice(0, 100);
  const page = Math.max(1, Number(params.page) || 1);
  const [{ entries, hasMore }, failures] = await Promise.all([activity({ kind, q, page }), recentFailures()]);
  const keep = { kind: kind === "all" ? undefined : kind, q: q || undefined };

  return (
    <AdminShell current="/admin/activity" email={admin.user.email}>
      <AdminHeading
        title="Activity"
        intro="Everything done in the admin area: who did it, what, when, where and on which device. Sign-ins and failed attempts are included. Nothing here can be changed or deleted, not even by an admin."
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Stat
          label="Failed sign-in attempts, last 24 hours"
          value={failures}
          tone={failures >= 5 ? "bg-peach" : "bg-white"}
          href={listHref("/admin/activity", { kind: "failed" })}
        />
        <Stat
          label="Download"
          value={
            <a href={`/admin/activity/download${listHref("", keep)}`} className="text-lg underline underline-offset-4">
              Spreadsheet (CSV)
            </a>
          }
          detail="This view, up to 10,000 rows"
        />
      </div>
      <FilterBar
        action="/admin/activity"
        q={q}
        placeholder="Search email, IP, city or action"
        keep={{ kind: keep.kind }}
        chips={(Object.keys(ACTIVITY_KINDS) as ActivityKind[]).map((k) => ({
          label: ACTIVITY_KINDS[k],
          href: listHref("/admin/activity", { kind: k === "all" ? undefined : k, q: q || undefined }),
          active: kind === k,
        }))}
      />
      <DataTable
        title={ACTIVITY_KINDS[kind]}
        count={q ? `Matching "${q}"` : "Newest first"}
        columns={["What", "Who", "When", "Where", "Device"]}
        empty={entries.length ? undefined : <Empty>Nothing here yet.</Empty>}
        footer={<Pager page={page} hasMore={hasMore} href={(p) => listHref("/admin/activity", { ...keep, page: p > 1 ? String(p) : undefined })} />}
      >
        {entries.map((e) => (
          <Row key={e.id}>
            <MainCell label="What">
              <span className="block min-w-0">
                <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  {FAILED_ACTIONS.has(e.action) && <Pill tone="amber">Failed</Pill>}
                  {actionLabel(e.action)}
                </span>
                {(e.target || summary(e.details)) && (
                  <span className="ph-mask block break-words text-xs text-muted">
                    {[e.target, summary(e.details)].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
            </MainCell>
            <Cell label="Who">
              <span className="ph-mask break-all">{e.admin}</span>
            </Cell>
            <Cell label="When">
              <span className="whitespace-nowrap">{dateTime(e.at)}</span>
            </Cell>
            <Cell label="Where">
              <span className="block">{place(e) ?? <span className="text-muted">Unknown place</span>}</span>
              {e.ip && <span className="ph-mask block font-mono text-xs text-muted">{e.ip}</span>}
            </Cell>
            <Cell label="Device">{e.device ?? <span className="text-muted">Unknown</span>}</Cell>
          </Row>
        ))}
      </DataTable>
    </AdminShell>
  );
}
