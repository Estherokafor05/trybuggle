import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { Panel, Stat } from "@/components/admin/charts";
import { ago, dateTime } from "@/components/admin/format";
import { Cell, DataTable, Empty, FilterBar, listHref, MainCell, Pager, Pill, Row } from "@/components/admin/table";
import { actionLabel, FAILED_ACTIONS, peopleLabel, place, summary } from "@/components/admin/activity-labels";
import { What, When, Where, Who } from "@/components/admin/ActivityParts";
import { ACTIVITY_KINDS, activity, recentFailures, requireAdmin, type ActivityKind } from "@/server/admin";
import {
  ADMIN_AREAS,
  adminAreasLastUsed,
  latestActivity,
  listActivity,
  ORG_KINDS,
  PEOPLE_KINDS,
  type ActivityItem,
  type OrgKind,
  type PeopleKind,
} from "@/server/activity";

export const metadata: Metadata = { title: "Activity" };

const SCOPES = { overview: "Overview", admin: "Admin team", people: "Learners", orgs: "Organisations" } as const;
type Scope = keyof typeof SCOPES;
const has = <T extends object>(o: T, v: unknown): v is keyof T => typeof v === "string" && Object.hasOwn(o, v);

type Params = { scope?: string; kind?: string; q?: string; page?: string; user?: string; org?: string };

// Everything that happens on the site: the admin team, learners and
// organisations. Who, what, when, where and on which device, newest first.
// Nothing here can be changed or deleted.
export default async function AdminActivityPage({ searchParams }: { searchParams: Promise<Params> }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  // Older links (?kind=…, ?q=…) without a scope are for the admin team.
  const scope: Scope = has(SCOPES, params.scope) ? params.scope : params.kind || params.q ? "admin" : "overview";
  const q = (params.q ?? "").slice(0, 100);
  const page = Math.max(1, Number(params.page) || 1);

  return (
    <AdminShell current="/admin/activity" email={admin.user.email}>
      <AdminHeading
        title="Activity"
        intro="Everything that happens on Buggle Learn: what the admin team, learners and organisations did, when, where and on which device. Nothing here can be changed or deleted, not even by an admin."
      />
      <nav aria-label="Whose activity" className="mb-5 flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-line/80 sm:w-fit">
        {(Object.keys(SCOPES) as Scope[]).map((s) => (
          <Link
            key={s}
            href={s === "overview" ? "/admin/activity" : listHref("/admin/activity", { scope: s })}
            aria-current={scope === s ? "page" : undefined}
            className={`inline-flex min-h-10 flex-1 items-center justify-center rounded-full px-4 text-sm font-semibold sm:flex-none ${
              scope === s ? "bg-navy text-white" : "text-ink hover:bg-lavender"
            }`}
          >
            {SCOPES[s]}
          </Link>
        ))}
      </nav>
      {scope === "overview" && <Overview />}
      {scope === "admin" && <AdminLog kind={has(ACTIVITY_KINDS, params.kind) ? params.kind : "all"} q={q} page={page} />}
      {scope === "people" && (
        <PeopleLog scope="people" kind={has(PEOPLE_KINDS, params.kind) ? params.kind : "all"} q={q} page={page} user={params.user} org={params.org} />
      )}
      {scope === "orgs" && <PeopleLog scope="orgs" kind={has(ORG_KINDS, params.kind) ? params.kind : "all"} q={q} page={page} org={params.org} />}
    </AdminShell>
  );
}

// ---------------------------------------------------------------------------

function LatestCard({ title, href, item, children }: { title: string; href: string; item: { at: string; city: string | null; country: string | null; device: string | null } | null; children?: ReactNode }) {
  return (
    <Link href={href} className="block min-w-0 rounded-3xl border border-line/70 bg-white p-5 shadow-[0_1px_2px_rgba(23,36,60,0.04)] transition-colors hover:border-brand/50">
      <p className="text-sm font-semibold text-muted">{title}</p>
      {item ? (
        <>
          <div className="mt-2 min-w-0">{children}</div>
          <p className="mt-3 text-sm">
            <b>{ago(item.at)}</b> <span className="text-muted">· {dateTime(item.at)}</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            {place(item) ?? "Unknown place"}
            {item.device ? ` · ${item.device}` : ""}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">Nothing yet.</p>
      )}
    </Link>
  );
}

const personLine = (e: ActivityItem) => (
  <>
    <span className="block font-semibold text-ink">{peopleLabel(e.action)}</span>
    <span className="ph-mask block truncate text-sm text-muted">
      {e.orgName ? `${e.orgName} · ` : ""}
      {e.email ?? "Deleted account"}
    </span>
  </>
);

async function Overview() {
  const [latest, areas, adminLatest, adminFailures] = await Promise.all([latestActivity(), adminAreasLastUsed(), activity({ limit: 1 }), recentFailures()]);
  const lastAdmin = adminLatest.entries[0] ?? null;
  return (
    <>
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Learners on the site now" value={latest.online} detail="Seen in the last 15 minutes" />
        <Stat label="Learners active today" value={latest.day.people} detail="Last 24 hours" href={listHref("/admin/activity", { scope: "people" })} />
        <Stat label="Learner sign-ins today" value={latest.day.signins} detail="Last 24 hours" href={listHref("/admin/activity", { scope: "people", kind: "signins" })} />
        <Stat
          label="Failed attempts today"
          value={latest.day.failed + adminFailures}
          detail={`${adminFailures} admin · ${latest.day.failed} learner`}
          tone={adminFailures >= 5 || latest.day.failed >= 20 ? "bg-peach" : "bg-white"}
          href={listHref("/admin/activity", { scope: adminFailures ? "admin" : "people", kind: "failed" })}
        />
      </div>

      <h2 className="mb-3 text-lg font-bold">Latest</h2>
      <div className="mb-6 grid gap-3 lg:grid-cols-3">
        <LatestCard title="Last admin action" href={listHref("/admin/activity", { scope: "admin" })} item={lastAdmin}>
          {lastAdmin && (
            <>
              <span className="block font-semibold text-ink">{actionLabel(lastAdmin.action)}</span>
              <span className="ph-mask block truncate text-sm text-muted">{lastAdmin.admin}</span>
            </>
          )}
        </LatestCard>
        <LatestCard title="Last learner activity" href={listHref("/admin/activity", { scope: "people" })} item={latest.learner}>
          {latest.learner && personLine(latest.learner)}
        </LatestCard>
        <LatestCard title="Last organisation activity" href={listHref("/admin/activity", { scope: "orgs" })} item={latest.organisation}>
          {latest.organisation && personLine(latest.organisation)}
        </LatestCard>
      </div>

      <Panel title="Who last used each part of the admin">
        <div className="-mx-1 overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead>
              <tr className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">
                <th scope="col" className="px-1 pb-2">Area</th>
                <th scope="col" className="px-1 pb-2">Last used by</th>
                <th scope="col" className="px-1 pb-2">What they did</th>
                <th scope="col" className="px-1 pb-2">When</th>
                <th scope="col" className="px-1 pb-2">Where</th>
                <th scope="col" className="px-1 pb-2">Device</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {ADMIN_AREAS.map((a) => {
                const u = areas[a.key];
                return (
                  <tr key={a.key} className="align-top">
                    <th scope="row" className="px-1 py-3 font-semibold">
                      <Link href={a.href} className="text-navy underline-offset-4 hover:underline">
                        {a.label}
                      </Link>
                    </th>
                    {u ? (
                      <>
                        <td className="ph-mask px-1 py-3 break-all">{u.admin}</td>
                        <td className="px-1 py-3">{actionLabel(u.action)}</td>
                        <td className="px-1 py-3">
                          <When at={u.at} />
                        </td>
                        <td className="px-1 py-3">
                          <Where city={u.city} country={u.country} ip={u.ip} />
                        </td>
                        <td className="px-1 py-3">{u.device ?? <span className="text-muted">Unknown</span>}</td>
                      </>
                    ) : (
                      <td colSpan={5} className="px-1 py-3 text-muted">
                        Not used yet
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}

// ---------------------------------------------------------------------------

function Download({ params }: { params: Record<string, string | undefined> }) {
  return (
    <Stat
      label="Download"
      value={
        <a href={`/admin/activity/download${listHref("", params)}`} className="text-lg underline underline-offset-4">
          Spreadsheet (CSV)
        </a>
      }
      detail="This view, up to 10,000 rows"
    />
  );
}

async function AdminLog({ kind, q, page }: { kind: ActivityKind; q: string; page: number }) {
  const [{ entries, hasMore }, failures] = await Promise.all([activity({ kind, q, page }), recentFailures()]);
  const keep = { scope: "admin", kind: kind === "all" ? undefined : kind, q: q || undefined };
  return (
    <>
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Stat
          label="Failed sign-in attempts, last 24 hours"
          value={failures}
          tone={failures >= 5 ? "bg-peach" : "bg-white"}
          href={listHref("/admin/activity", { scope: "admin", kind: "failed" })}
        />
        <Download params={keep} />
      </div>
      <FilterBar
        action="/admin/activity"
        q={q}
        placeholder="Search email, IP, city or action"
        keep={{ scope: "admin", kind: keep.kind }}
        chips={(Object.keys(ACTIVITY_KINDS) as ActivityKind[]).map((k) => ({
          label: ACTIVITY_KINDS[k],
          href: listHref("/admin/activity", { scope: "admin", kind: k === "all" ? undefined : k, q: q || undefined }),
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
                  <span className="ph-mask block break-words text-xs text-muted">{[e.target, summary(e.details)].filter(Boolean).join(" · ")}</span>
                )}
              </span>
            </MainCell>
            <Cell label="Who">
              <span className="ph-mask break-all">{e.admin}</span>
            </Cell>
            <Cell label="When">
              <When at={e.at} />
            </Cell>
            <Cell label="Where">
              <Where city={e.city} country={e.country} ip={e.ip} />
            </Cell>
            <Cell label="Device">{e.device ?? <span className="text-muted">Unknown</span>}</Cell>
          </Row>
        ))}
      </DataTable>
    </>
  );
}

async function PeopleLog({ scope, kind, q, page, user, org }: { scope: "people" | "orgs"; kind: PeopleKind | OrgKind; q: string; page: number; user?: string; org?: string }) {
  const kinds: Record<string, string> = scope === "orgs" ? ORG_KINDS : PEOPLE_KINDS;
  const { entries, hasMore } = await listActivity({ scope, kind, q, page, user, org });
  const keep = { scope, kind: kind === "all" ? undefined : kind, q: q || undefined, user, org };
  const focus = user ? entries[0]?.email : org ? entries[0]?.orgName : null;
  return (
    <>
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <Stat
          label={user ? "Showing one learner" : org ? "Showing one organisation" : scope === "orgs" ? "Organisation activity" : "Learner activity"}
          value={<span className="ph-mask text-lg">{focus ?? (user || org ? "Nothing yet" : "Everyone")}</span>}
          detail={
            user || org ? (
              <Link href={listHref("/admin/activity", { scope, kind: keep.kind })} className="underline underline-offset-4">
                Show everyone
              </Link>
            ) : scope === "orgs" ? (
              "Members, invites, settings, plans and payments"
            ) : (
              "Sign-ins, lessons, checks, certificates, settings, forum, support and payments"
            )
          }
        />
        <Download params={keep} />
      </div>
      <FilterBar
        action="/admin/activity"
        q={q}
        placeholder={scope === "orgs" ? "Search organisation, email, IP or city" : "Search email, IP, city or action"}
        keep={{ scope, kind: keep.kind, user, org }}
        chips={Object.keys(kinds).map((k) => ({
          label: kinds[k],
          href: listHref("/admin/activity", { scope, kind: k === "all" ? undefined : k, q: q || undefined, user, org }),
          active: kind === k,
        }))}
      />
      <DataTable
        title={kinds[kind]}
        count={q ? `Matching "${q}"` : "Newest first"}
        columns={scope === "orgs" ? ["What", "Organisation", "Who", "When", "Where", "Device"] : ["What", "Who", "When", "Where", "Device"]}
        empty={entries.length ? undefined : <Empty>Nothing here yet.</Empty>}
        footer={<Pager page={page} hasMore={hasMore} href={(p) => listHref("/admin/activity", { ...keep, page: p > 1 ? String(p) : undefined })} />}
      >
        {entries.map((e) => (
          <Row key={e.id}>
            <MainCell label="What">
              <What item={e} />
            </MainCell>
            {scope === "orgs" && (
              <Cell label="Organisation">
                {e.org ? (
                  <Link href={`/admin/organisations/${e.org}`} className="font-semibold text-navy underline-offset-4 hover:underline">
                    {e.orgName ?? "Deleted organisation"}
                  </Link>
                ) : (
                  <span className="text-muted">None</span>
                )}
              </Cell>
            )}
            <Cell label="Who">
              <Who item={e} />
            </Cell>
            <Cell label="When">
              <When at={e.at} />
            </Cell>
            <Cell label="Where">
              <Where city={e.city} country={e.country} ip={e.ip} />
            </Cell>
            <Cell label="Device">{e.device ?? <span className="text-muted">{e.details.by ? `By ${String(e.details.by)}` : "Unknown"}</span>}</Cell>
          </Row>
        ))}
      </DataTable>
    </>
  );
}
