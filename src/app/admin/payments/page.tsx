import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { card, shortDate } from "@/components/admin/format";
import { requireAdmin } from "@/server/admin";
import { allPayments } from "@/server/admin-insight";
import { lookUpGift } from "@/server/gifts";
import { stripeConfigured, testMode } from "@/server/payments";
import { money } from "@/server/pricing";

export const metadata: Metadata = { title: "Payments" };

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ gift?: string }> }) {
  const admin = await requireAdmin();
  const { gift: giftCode } = await searchParams;
  const [{ totals, payments }, gift] = await Promise.all([allPayments(), giftCode ? lookUpGift(giftCode) : Promise.resolve(null)]);
  return (
    <AdminShell current="/admin/payments" email={admin.user.email}>
      <AdminHeading
        title="Payments"
        intro={`Every course, all-access, gift and organisation payment. Amounts are what was charged in US dollars. ${
          stripeConfigured() ? (testMode() ? "Stripe test mode: no real money." : "Stripe live mode.") : "Stripe isn't set up yet."
        }`}
      />
      <section aria-label="Totals" className="mb-6 grid gap-3 sm:grid-cols-4">
        {[
          { label: "Paid, all time", value: money(totals.paid), tone: "bg-hero-lavender" },
          { label: "Paid, last 30 days", value: money(totals.month), tone: "bg-mint" },
          { label: "All-access subscribers now", value: String(totals.subscribers), tone: "bg-peach" },
          { label: "Refunds", value: String(totals.refunds), tone: "bg-blush" },
        ].map((s) => (
          <div key={s.label} className={`rounded-3xl p-5 ${s.tone}`}>
            <p className="text-sm font-semibold text-navy">{s.label}</p>
            <p className="mt-2 font-display text-2xl font-bold">{s.value}</p>
          </div>
        ))}
      </section>
      <section aria-labelledby="gift-title" className={`${card} mb-6`}>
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
      <section aria-labelledby="list-title" className={card}>
        <h2 id="list-title" className="text-lg font-bold">
          Latest 200
        </h2>
        {payments.length ? (
          <ul className="mt-3 divide-y divide-line/70">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="block font-semibold">{p.what}</span>
                  <span className="ph-mask block break-all text-muted">
                    {p.learner ? (
                      <Link href={`/admin/learners/${encodeURIComponent(p.learner.id)}`} className="underline underline-offset-4">
                        {p.learner.email || "A learner"}
                      </Link>
                    ) : p.org ? (
                      <Link href={`/admin/organisations/${p.org.id}`} className="underline underline-offset-4">
                        {p.org.name}
                      </Link>
                    ) : (
                      "Deleted account"
                    )}{" "}
                    · {shortDate(p.at)}
                    {p.discount ? ` · discount: ${p.discount}` : ""}
                  </span>
                </span>
                <span className="font-semibold">
                  {money(p.amount, p.currency)}
                  {p.status === "refunded" ? " · refunded" : ""}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted">No payments yet.</p>
        )}
      </section>
    </AdminShell>
  );
}
