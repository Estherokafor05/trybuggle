import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { Stat } from "@/components/admin/charts";
import { card, shortDate } from "@/components/admin/format";
import { Cell, DataTable, Empty, FilterBar, Initials, listHref, MainCell, Pager, Person, Pill, Row } from "@/components/admin/table";
import { requireAdmin } from "@/server/admin";
import { allPayments } from "@/server/admin-insight";
import { listPayments, PAYMENT_FILTERS, type PaymentFilter } from "@/server/admin-lists";
import { lookUpGift } from "@/server/gifts";
import { stripeConfigured, testMode } from "@/server/payments";
import { money } from "@/server/pricing";

export const metadata: Metadata = { title: "Payments" };

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ gift?: string; q?: string; filter?: string; page?: string }> }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const giftCode = params.gift;
  const [{ totals }, list, gift] = await Promise.all([allPayments(), listPayments(params), giftCode ? lookUpGift(giftCode) : Promise.resolve(null)]);
  return (
    <AdminShell current="/admin/payments" email={admin.user.email}>
      <AdminHeading
        title="Payments"
        intro={`Every course, all-access, gift and organisation payment. Amounts are what was charged in US dollars. ${
          stripeConfigured() ? (testMode() ? "Stripe test mode: no real money." : "Stripe live mode.") : "Stripe isn't set up yet."
        }`}
      />
      <section aria-label="Totals" className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Paid, all time" value={money(totals.paid)} />
        <Stat label="Paid, last 30 days" value={money(totals.month)} />
        <Stat label="All-access subscribers now" value={totals.subscribers} />
        <Stat label="Refunds" value={totals.refunds} />
      </section>
      <FilterBar
        action="/admin/payments"
        q={list.q}
        placeholder="Search by email, organisation, course or code"
        keep={{ filter: list.filter === "all" ? undefined : list.filter }}
        chips={(Object.keys(PAYMENT_FILTERS) as PaymentFilter[]).map((f) => ({
          label: PAYMENT_FILTERS[f],
          href: listHref("/admin/payments", { q: list.q, filter: f === "all" ? undefined : f }),
          active: list.filter === f,
          count: list.counts[f],
        }))}
      />
      <DataTable
        title={list.filter === "all" ? "All payments" : PAYMENT_FILTERS[list.filter]}
        count={list.q ? `matching "${list.q}"` : `${list.counts[list.filter]} in total`}
        columns={["Paid by", "What", "Date", "Amount", "Discount", "Status"]}
        empty={list.payments.length ? undefined : <Empty>{list.q || list.filter !== "all" ? "No payments match." : "No payments yet. They show here once Stripe is set up."}</Empty>}
        footer={<Pager page={list.page} hasMore={list.hasMore} href={(page) => listHref("/admin/payments", { q: list.q, filter: list.filter === "all" ? undefined : list.filter, page })} />}
      >
        {list.payments.map((p) => (
          <Row key={p.id}>
            <MainCell label="Paid by">
              {p.learner ? (
                <Person name={p.learner.name} email={p.learner.email} href={`/admin/learners/${encodeURIComponent(p.learner.id)}`} />
              ) : p.org ? (
                <Link href={`/admin/organisations/${p.org.id}`} className="flex items-center gap-3 font-semibold text-ink hover:underline hover:underline-offset-4">
                  <Initials name={p.org.name} />
                  <span className="truncate">{p.org.name}</span>
                </Link>
              ) : (
                <span className="text-muted">Deleted account</span>
              )}
            </MainCell>
            <Cell label="What">{p.what}</Cell>
            <Cell label="Date">{shortDate(p.at)}</Cell>
            <Cell label="Amount">
              <span className="font-semibold tabular-nums">{money(p.amount, p.currency)}</span>
            </Cell>
            <Cell label="Discount">{p.discount ? <span className="font-mono text-xs">{p.discount === "launch" ? "Launch offer" : p.discount === "test" ? "Test" : p.discount}</span> : <span className="text-muted">None</span>}</Cell>
            <Cell label="Status">{p.status === "refunded" ? <Pill tone="pink">Refunded</Pill> : p.discount === "test" ? <Pill tone="grey">Test</Pill> : <Pill tone="green">Paid</Pill>}</Cell>
          </Row>
        ))}
      </DataTable>
      <section aria-labelledby="gift-title" className={`${card} mt-6`}>
        <h2 id="gift-title" className="text-lg font-bold">
          Look up a gift code
        </h2>
        <p className="mt-1 text-sm text-muted">For support: who bought it, and whether it has been used.</p>
        <form method="get" className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="grid flex-1 gap-1 text-sm font-semibold sm:max-w-sm">
            Gift code
            <input name="gift" defaultValue={giftCode ?? ""} autoComplete="off" className="min-h-11 rounded-xl border-2 border-navy/30 bg-white px-3 font-mono uppercase" />
          </label>
          <button type="submit" className="inline-flex min-h-11 items-center self-start rounded-full bg-navy px-5 text-sm font-semibold text-white hover:bg-brand-deep sm:self-auto">
            Look up
          </button>
        </form>
        {giftCode && !gift && <p className="mt-3 text-sm">No gift has that code.</p>}
        {gift && (
          <dl className="ph-mask mt-3 grid gap-2 rounded-xl bg-canvas p-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted">Gift</dt>
              <dd className="font-semibold">
                {gift.what} · {gift.status === "ready" ? "not used yet" : gift.status === "claimed" ? `used ${shortDate(gift.claimedAt!)}` : "refunded"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Bought</dt>
              <dd>
                {shortDate(gift.at)}
                {gift.org ? (
                  <>
                    {" "}
                    for{" "}
                    <Link href={`/admin/organisations/${gift.org.id}`} className="underline underline-offset-4">
                      {gift.org.name}
                    </Link>
                  </>
                ) : null}
                {gift.buyer ? (
                  <>
                    {" "}
                    by{" "}
                    <Link href={`/admin/learners/${encodeURIComponent(gift.buyer.id)}`} className="underline underline-offset-4">
                      {gift.buyer.email || "a learner"}
                    </Link>
                  </>
                ) : null}
              </dd>
            </div>
            {gift.claimer && (
              <div>
                <dt className="text-muted">Used by</dt>
                <dd>
                  <Link href={`/admin/learners/${encodeURIComponent(gift.claimer.id)}`} className="underline underline-offset-4">
                    {gift.claimer.email || "a learner"}
                  </Link>
                </dd>
              </div>
            )}
          </dl>
        )}
      </section>
    </AdminShell>
  );
}
