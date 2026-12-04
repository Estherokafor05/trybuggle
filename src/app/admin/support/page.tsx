import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { card, dateTime } from "@/components/admin/format";
import { StatusPill } from "@/components/support/parts";
import { requireAdmin } from "@/server/admin";
import { CATEGORIES, inbox, supportCounts, supportInbox, type View } from "@/server/support";

export const metadata: Metadata = { title: "Support" };

const VIEWS: { id: View; label: string }[] = [
  { id: "open", label: "Needs a reply" },
  { id: "mine", label: "Mine" },
  { id: "waiting", label: "Waiting on them" },
  { id: "closed", label: "Solved" },
  { id: "all", label: "All" },
];
const TEAM_STATUS = { open: "Needs a reply", waiting: "Waiting on them", closed: "Solved" } as const;

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ view?: string; q?: string }> }) {
  const admin = await requireAdmin();
  const { view: rawView, q } = await searchParams;
  const view = (VIEWS.find((v) => v.id === rawView)?.id ?? "open") as View;
  const [tickets, counts] = await Promise.all([inbox(view, admin.user.id, q ?? ""), supportCounts(admin.user.id)]);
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
      <section aria-label="Counts" className="mb-6 grid gap-3 sm:grid-cols-4">
        {[
          { label: "Need a reply", value: counts.open, tone: "bg-peach" },
          { label: "Urgent", value: counts.urgent, tone: "bg-blush" },
          { label: "Not assigned", value: counts.unassigned, tone: "bg-hero-lavender" },
          { label: "Waiting on them", value: counts.waiting, tone: "bg-mint" },
        ].map((s) => (
          <div key={s.label} className={`rounded-3xl p-5 ${s.tone}`}>
            <p className="text-sm font-semibold text-navy">{s.label}</p>
            <p className="mt-2 font-display text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </section>
      <div className={card}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <nav aria-label="Support views" className="flex flex-wrap gap-2">
            {VIEWS.map((v) => (
              <Link
                key={v.id}
                href={`/admin/support?view=${v.id}`}
                aria-current={v.id === view ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-full px-4 text-sm font-semibold ${v.id === view ? "bg-navy text-white" : "bg-canvas text-navy hover:bg-lavender"}`}
              >
                {v.label}
                {countFor[v.id] ? ` (${countFor[v.id]})` : ""}
              </Link>
            ))}
          </nav>
          <form method="get" className="flex gap-2">
            <input type="hidden" name="view" value="all" />
            <label className="sr-only" htmlFor="support-search">
              Search requests
            </label>
            <input id="support-search" name="q" defaultValue={q ?? ""} placeholder="Email, name, subject or #number" className="min-h-10 w-56 rounded-full border-2 border-navy/30 bg-white px-4 text-sm" />
            <button type="submit" className="inline-flex min-h-10 items-center rounded-full bg-navy px-4 text-sm font-semibold text-white hover:bg-brand-deep">
              Search
            </button>
          </form>
        </div>
        {tickets.length ? (
          <ul className="mt-4 divide-y divide-line/70">
            {tickets.map((t) => (
              <li key={t.number}>
                <Link href={`/admin/support/${t.number}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-canvas/60">
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {t.priority === "high" && <span className="mr-1.5 rounded-full bg-blush px-2 py-0.5 text-xs">Urgent</span>}#{t.number} · {t.subject}
                    </span>
                    <span className="ph-mask block break-all text-sm text-muted">
                      {t.name ? `${t.name} · ` : ""}
                      {t.email}
                      {t.guest ? " · not logged in" : ""}
                      {t.org ? ` · ${t.org}` : ""} · {CATEGORIES[t.category]} · {t.messages} {t.messages === 1 ? "message" : "messages"} · updated {dateTime(t.updated)}
                      {t.assignee ? ` · ${t.assignee}` : " · not assigned"}
                    </span>
                  </span>
                  <StatusPill status={t.status} text={TEAM_STATUS[t.status]} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-muted">{q ? "No requests match." : "Nothing here. 🎉"}</p>
        )}
      </div>
    </AdminShell>
  );
}
