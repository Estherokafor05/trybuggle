import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { Stat } from "@/components/admin/charts";
import { dateTime, shortDate } from "@/components/admin/format";
import { Cell, DataTable, Empty, FilterBar, Initials, listHref, MainCell, Pill, Row, ViewSwitch, type Tone } from "@/components/admin/table";
import { requireAdmin } from "@/server/admin";
import { CATEGORIES, inbox, supportCounts, supportInbox, type Status, type View } from "@/server/support";

export const metadata: Metadata = { title: "Support" };

const VIEWS: { id: View; label: string }[] = [
  { id: "open", label: "Needs a reply" },
  { id: "mine", label: "Mine" },
  { id: "waiting", label: "Waiting on them" },
  { id: "closed", label: "Solved" },
  { id: "all", label: "All" },
];
const STATUS: Record<Status, { text: string; tone: Tone }> = {
  open: { text: "Needs a reply", tone: "amber" },
  waiting: { text: "Waiting on them", tone: "blue" },
  closed: { text: "Solved", tone: "green" },
};
const COLUMNS: { status: Status; tone: string }[] = [
  { status: "open", tone: "bg-peach/60" },
  { status: "waiting", tone: "bg-sky/60" },
  { status: "closed", tone: "bg-mint/60" },
];
/** How many solved requests the board shows. */
const SOLVED_ON_BOARD = 20;

type Ticket = Awaited<ReturnType<typeof inbox>>[number];

function Card({ t }: { t: Ticket }) {
  return (
    <Link
      href={`/admin/support/${t.number}`}
      className="block rounded-2xl border border-line/70 bg-white p-4 shadow-[0_1px_2px_rgba(23,36,60,0.06)] transition-colors hover:border-brand/50"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-lavender px-2 py-0.5 text-[0.7rem] font-semibold text-brand-deep">{CATEGORIES[t.category]}</span>
        {t.priority === "high" && <Pill tone="pink">Urgent</Pill>}
        {t.guest && <span className="rounded-full bg-canvas px-2 py-0.5 text-[0.7rem] font-semibold text-muted ring-1 ring-line/80">not logged in</span>}
        {t.accountDeleted && <span className="rounded-full bg-canvas px-2 py-0.5 text-[0.7rem] font-semibold text-muted ring-1 ring-line/80">account deleted</span>}
      </div>
      <p className="mt-2 font-semibold leading-snug text-ink">
        <span className="text-muted">#{t.number}</span> {t.subject}
      </p>
      <p className="ph-mask mt-1 truncate text-sm text-muted">{t.name ?? t.email}</p>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          {t.assignee ? <Initials name={t.assignee} size="size-6" /> : <span className="rounded-full bg-canvas px-2 py-0.5 ring-1 ring-line/80">Not assigned</span>}
        </span>
        <span>
          💬 {t.messages} · {shortDate(t.updated)}
        </span>
      </div>
    </Link>
  );
}

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ view?: string; q?: string; layout?: string }> }) {
  const admin = await requireAdmin();
  const { view: rawView, q: rawQ, layout } = await searchParams;
  const q = (rawQ ?? "").slice(0, 100);
  const board = layout === "board";
  // The board always shows every status; the list shows one view at a time.
  const view = (VIEWS.find((v) => v.id === rawView)?.id ?? "open") as View;
  const [tickets, counts] = await Promise.all([inbox(board ? "all" : view, admin.user.id, q), supportCounts(admin.user.id)]);
  const inboxSet = supportInbox().length > 0;
  const chat = Boolean(process.env.CRISP_WEBSITE_ID?.trim());
  const countFor: Partial<Record<View, number>> = { open: counts.open, mine: counts.mine, waiting: counts.waiting };

  return (
    <AdminShell current="/admin/support" email={admin.user.email}>
      <AdminHeading
        title="Support"
        intro={
          <>
            Requests from the support page. Replies are emailed to the person; internal notes never are.{" "}
            {!inboxSet && "Set SUPPORT_INBOX to get an email for each new request. "}
            {chat ? "Live chat runs in Crisp: answer chats in the Crisp app." : "Live chat is off until CRISP_WEBSITE_ID is set."}
          </>
        }
      />
      <section aria-label="Counts" className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Need a reply" value={counts.open} tone={counts.open ? "bg-peach" : "bg-white"} />
        <Stat label="Urgent" value={counts.urgent} tone={counts.urgent ? "bg-blush" : "bg-white"} />
        <Stat label="Not assigned" value={counts.unassigned} />
        <Stat label="Waiting on them" value={counts.waiting} />
      </section>
      <FilterBar
        action="/admin/support"
        q={q}
        placeholder="Email, name, subject or #number"
        keep={{ view: !board && view !== "open" ? view : undefined, layout: board ? "board" : undefined }}
        chips={
          board
            ? undefined
            : VIEWS.map((v) => ({
                label: v.label,
                href: listHref("/admin/support", { q, view: v.id === "open" ? undefined : v.id }),
                active: v.id === view,
                count: countFor[v.id],
              }))
        }
        aside={
          <ViewSwitch
            options={[
              { label: "List", href: listHref("/admin/support", { q }), active: !board, icon: "list" },
              { label: "Board", href: listHref("/admin/support", { q, layout: "board" }), active: board, icon: "board" },
            ]}
          />
        }
      />

      {board ? (
        <section aria-label="Support board" className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const all = tickets.filter((t) => t.status === col.status);
            const shown = col.status === "closed" ? all.slice(0, SOLVED_ON_BOARD) : all;
            return (
              <section key={col.status} aria-labelledby={`col-${col.status}`} className={`min-w-0 rounded-3xl p-3 ${col.tone}`}>
                <h2 id={`col-${col.status}`} className="flex items-center justify-between px-2 pb-3 pt-1 font-bold text-ink">
                  <span className="inline-flex items-center gap-2">
                    <Pill tone={STATUS[col.status].tone}>{STATUS[col.status].text}</Pill>
                  </span>
                  <span className="text-sm font-semibold text-muted">{all.length}</span>
                </h2>
                {shown.length ? (
                  <ul className="grid gap-3">
                    {shown.map((t) => (
                      <li key={t.number}>
                        <Card t={t} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-2xl border border-dashed border-line px-3 py-8 text-center text-sm text-muted">Nothing here.</p>
                )}
                {col.status === "closed" && all.length > SOLVED_ON_BOARD && (
                  <Link href={listHref("/admin/support", { q, view: "closed" })} className="mt-3 block px-2 text-sm font-semibold text-brand underline-offset-4 hover:underline">
                    See all {all.length} solved
                  </Link>
                )}
              </section>
            );
          })}
        </section>
      ) : (
        <DataTable
          title={VIEWS.find((v) => v.id === view)!.label}
          count={q ? `matching "${q}"` : `${tickets.length}${tickets.length === 200 ? "+" : ""}`}
          columns={["Request", "From", "Topic", "Looked after by", "Updated", "Status"]}
          empty={tickets.length ? undefined : <Empty>{q ? "No requests match." : "Nothing here. 🎉"}</Empty>}
        >
          {tickets.map((t) => (
            <Row key={t.number}>
              <MainCell label="Request">
                <Link href={`/admin/support/${t.number}`} className="block min-w-0 hover:underline hover:underline-offset-4">
                  <span className="block truncate font-semibold text-ink">
                    <span className="text-muted">#{t.number}</span> {t.subject}
                  </span>
                  <span className="block text-xs text-muted">
                    💬 {t.messages} {t.messages === 1 ? "message" : "messages"}
                  </span>
                </Link>
              </MainCell>
              <Cell label="From">
                <span className="ph-mask block max-w-[14rem] truncate">
                  {t.name ?? t.email}
                  {t.guest && <span className="ml-1 text-xs text-muted">(not logged in)</span>}
                  {t.accountDeleted && <span className="ml-1 text-xs text-muted">(account deleted)</span>}
                  {t.org && <span className="block truncate text-xs text-muted">{t.org}</span>}
                </span>
              </Cell>
              <Cell label="Topic">{CATEGORIES[t.category]}</Cell>
              <Cell label="Looked after by">{t.assignee ?? <span className="text-muted">Not assigned</span>}</Cell>
              <Cell label="Updated">
                <span title={dateTime(t.updated)}>{shortDate(t.updated)}</span>
              </Cell>
              <Cell label="Status">
                <span className="inline-flex flex-wrap gap-1.5">
                  {t.priority === "high" && t.status !== "closed" && <Pill tone="pink">Urgent</Pill>}
                  <Pill tone={STATUS[t.status].tone}>{STATUS[t.status].text}</Pill>
                </span>
              </Cell>
            </Row>
          ))}
        </DataTable>
      )}
    </AdminShell>
  );
}
