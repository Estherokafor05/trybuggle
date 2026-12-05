import type { Metadata } from "next";
import Link from "next/link";
import { savePlanAction } from "@/app/admin/actions";
import { AdminHeading, AdminNotice, AdminShell } from "@/components/admin/AdminShell";
import { button, card, input, shortDate } from "@/components/admin/format";
import { Cell, DataTable, Empty, Initials, MainCell, Pill, Row } from "@/components/admin/table";
import { adminMessage, adminNotices } from "@/lib/admin-messages";
import { requireAdmin } from "@/server/admin";
import { allOrganisations, listPlans, money } from "@/server/organisations";
import { stripeConfigured, testMode } from "@/server/payments";

export const metadata: Metadata = { title: "Organisations" };

const statusText = { none: "No plan", active: "Active", past_due: "Payment due", cancelled: "Cancelled", test: "Test plan" };
const STATUS_TONE = { none: "grey", active: "green", past_due: "amber", cancelled: "pink", test: "blue" } as const;

export default async function AdminOrganisationsPage({ searchParams }: { searchParams: Promise<{ notice?: string; message?: string }> }) {
  const admin = await requireAdmin();
  const { notice, message } = await searchParams;
  const [plans, orgs] = await Promise.all([listPlans(), allOrganisations()]);
  const PLAN_NAMES: Record<string, string> = Object.fromEntries(plans.map((p) => [p.code, p.name]));
  return (
    <AdminShell current="/admin/organisations" email={admin.user.email}>
      <AdminNotice notice={adminMessage(adminNotices, notice)} error={message} />
      <AdminHeading title="Organisations" intro="Every organisation, and their plans. Plan prices per learner are set at the bottom of this page; learner prices, offers and codes are under Pricing." />
      <p className="mb-6 rounded-2xl bg-lavender p-4 text-sm leading-relaxed">
        Payments:{" "}
        <b>{stripeConfigured() ? (testMode() ? "Stripe test mode (no real money)" : "Stripe live mode (real payments)") : "Stripe not set up: test sites can switch plans on without paying"}</b>
      </p>
      <DataTable
        title="All organisations"
        count={`${orgs.length} in total`}
        columns={["Organisation", "Owner", "Plan", "Places used", "Created", "Status"]}
        empty={orgs.length ? undefined : <Empty>No organisations yet.</Empty>}
      >
        {orgs.map((o) => (
          <Row key={o.id}>
            <MainCell label="Organisation">
              <Link href={`/admin/organisations/${o.id}`} className="flex min-w-0 items-center gap-3 hover:underline hover:underline-offset-4">
                <Initials name={o.name} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-ink">{o.name}</span>
                  <span className="block truncate text-sm text-muted">/{o.slug}</span>
                </span>
              </Link>
            </MainCell>
            <Cell label="Owner">
              <span className="ph-mask block max-w-[14rem] truncate">{o.owner ?? <span className="text-muted">None</span>}</span>
            </Cell>
            <Cell label="Plan">{o.plan ? (PLAN_NAMES[o.plan] ?? o.plan) : <span className="text-muted">No plan</span>}</Cell>
            <Cell label="Places used">
              <span className="tabular-nums">
                {o.members} of {o.seats}
              </span>
            </Cell>
            <Cell label="Created">{shortDate(o.created)}</Cell>
            <Cell label="Status">
              <Pill tone={STATUS_TONE[o.status]}>{statusText[o.status]}</Pill>
            </Cell>
          </Row>
        ))}
      </DataTable>

      <section id="prices" aria-labelledby="prices-title" className={`${card} mt-6 scroll-mt-24`}>
        <h2 id="prices-title" className="text-lg font-bold">
          Plans and prices
        </h2>
        <ul className="mt-4 grid gap-4 lg:grid-cols-3">
          {plans.map((p) => (
            <li key={p.code} className="rounded-2xl bg-canvas p-4">
              <h3 className="font-bold">{p.name}</h3>
              <p className="mt-1 text-sm text-muted">{p.description}</p>
              <form action={savePlanAction} className="mt-3 grid gap-3">
                <input type="hidden" name="code" value={p.code} />
                <div className="grid grid-cols-[1fr_6rem] gap-2">
                  <label className="text-sm font-semibold">
                    Price per learner, per year
                    <input name="price" inputMode="decimal" required defaultValue={(p.pricePerSeatYear / 100).toFixed(2)} className={`${input} mt-1`} />
                  </label>
                  <label className="text-sm font-semibold">
                    Currency
                    <input name="currency" required maxLength={3} defaultValue={p.currency.toUpperCase()} className={`${input} mt-1 uppercase`} />
                  </label>
                </div>
                <label className="text-sm font-semibold">
                  Price per learner, per month <span className="font-normal text-muted">(0 for yearly only)</span>
                  <input name="monthly" inputMode="decimal" defaultValue={(p.pricePerSeatMonth / 100).toFixed(2)} className={`${input} mt-1`} />
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                  <input name="active" type="checkbox" defaultChecked={p.active} className="size-5 accent-brand" /> Offer this plan
                </label>
                <p className="text-xs text-muted">
                  Now:{" "}
                  {p.active
                    ? `${money(p.pricePerSeatYear, p.currency)} per learner per year${p.pricePerSeatMonth ? ` or ${money(p.pricePerSeatMonth, p.currency)} per month` : ""}`
                    : "not offered"}
                </p>
                <button type="submit" className={`${button} justify-self-start`}>
                  Save<span className="sr-only"> {p.name}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </AdminShell>
  );
}
