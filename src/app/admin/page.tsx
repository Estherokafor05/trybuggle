import type { Metadata } from "next";
import Link from "next/link";
import { AdminNotice, AdminShell } from "@/components/admin/AdminShell";
import { AreaChart, BarChart, Donut, Funnel, Panel, Stat } from "@/components/admin/charts";
import { certificateName, shortDate } from "@/components/admin/format";
import { StatusPill } from "@/components/support/parts";
import { adminMessage, adminNotices } from "@/lib/admin-messages";
import { overview, requireAdmin } from "@/server/admin";
import { change, overviewCharts } from "@/server/admin-stats";
import { money } from "@/server/pricing";
import { inbox, supportCounts } from "@/server/support";

export const metadata: Metadata = { title: "Overview" };

const TEAM_STATUS = { open: "Needs a reply", waiting: "Waiting on them", closed: "Solved" } as const;
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const monthLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
const seeAll = (href: string, label: string) => (
  <Link href={href} className="text-sm font-semibold text-brand underline-offset-4 hover:underline">
    {label}
  </Link>
);

export default async function AdminOverviewPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const admin = await requireAdmin();
  const { notice } = await searchParams;
  const [data, charts, support, requests] = await Promise.all([overview(), overviewCharts(), supportCounts(admin.user.id), inbox("open", admin.user.id)]);
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const passRate = charts.checks.passed + charts.checks.failed ? Math.round((charts.checks.passed / (charts.checks.passed + charts.checks.failed)) * 100) : 0;
  const revenueTotal = charts.revenue.reduce((a, r) => a + r.value, 0);

  return (
    <AdminShell current="/admin" email={admin.user.email}>
      <AdminNotice notice={adminMessage(adminNotices, notice)} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{today}</p>
          <h1 className="mt-1 text-[clamp(1.8rem,3.5vw,2.4rem)] font-bold leading-tight">Welcome back, {admin.user.name.split(" ")[0]}</h1>
        </div>
        <Link href="/admin/builder" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-navy px-5 text-sm font-semibold text-white hover:bg-brand-deep">
          <span aria-hidden="true">+</span> New course
        </Link>
      </div>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Learners" value={data.learners} change={change(charts.signupsTotal, charts.signupsBefore)} detail={`${data.newThisWeek} new this week`} href="/admin/learners" />
        <Stat label="Active this week" value={data.activeThisWeek} detail="Took at least one check" />
        <Stat label="Paid, last 30 days" value={money(data.revenueMonth)} detail={`${data.paidLearners} with Deep Dive access`} href="/admin/payments" />
        <Stat
          label="Support"
          value={support.open}
          detail={`${support.open === 1 ? "needs" : "need"} a reply${support.urgent ? `, ${support.urgent} urgent` : ""}`}
          href="/admin/support"
          tone={support.open ? "bg-hero-lavender" : "bg-white"}
        />
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="New learners" action={<span className="text-sm text-muted">Last 30 days · {charts.signupsTotal} in total</span>} className="xl:col-span-2">
          <AreaChart points={charts.signups.map((p) => ({ x: dayLabel(p.date), value: p.value }))} label="New learners per day, last 30 days" />
        </Panel>
        <Panel title="Check results" action={<span className="text-sm text-muted">Last 30 days</span>}>
          <Donut
            label="Check results in the last 30 days"
            centre={`${passRate}%`}
            centreLabel="passed"
            parts={[
              { label: "Passed", value: charts.checks.passed, color: "var(--color-teal)" },
              { label: "Not yet", value: charts.checks.failed, color: "#e8798a" },
            ]}
          />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Active learners" action={<span className="text-sm text-muted">Per week</span>}>
          <BarChart
            bars={charts.active.map((w, i) => {
              const d = new Date(`${w.week}T00:00:00Z`);
              const firstOfMonth = i === 0 || d.getUTCDate() <= 7;
              return { x: String(d.getUTCDate()), sub: firstOfMonth ? monthLabel(w.week) : "", value: w.value };
            })}
            label="Learners who took a check, per week starting on the date shown, last 8 weeks"
          />
        </Panel>
        <Panel title="How far learners get" action={seeAll("/admin/learners", "Learners")} className="xl:col-span-2">
          <Funnel steps={charts.funnel} label="How far learners get, from signing up to the Deep Dive" />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel title="Revenue" action={<span className="text-sm text-muted">Last 6 months · {money(revenueTotal, charts.revenueCurrency)}</span>}>
          {revenueTotal ? (
            <BarChart bars={charts.revenue.map((m) => ({ x: monthLabel(m.month), value: m.value }))} label="Revenue per month" format={(n) => (n ? money(n, charts.revenueCurrency) : "0")} />
          ) : (
            <p className="grid h-48 place-content-center rounded-2xl bg-canvas text-center text-sm text-muted">No payments yet. Revenue shows here once Stripe is set up.</p>
          )}
          {charts.otherCurrencies.length > 0 && <p className="mt-3 text-xs text-muted">Also paid in {charts.otherCurrencies.map((c) => c.toUpperCase()).join(", ")}: see Payments.</p>}
        </Panel>

        <Panel title="Needs a reply" action={seeAll("/admin/support", "Support")}>
          {requests.length ? (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
              {requests.slice(0, 5).map((t) => (
                <li key={t.number}>
                  <Link href={`/admin/support/${t.number}`} className="flex items-start justify-between gap-3 rounded-2xl bg-canvas px-3 py-2.5 hover:bg-lavender">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">
                        #{t.number} {t.subject}
                      </span>
                      <span className="ph-mask block truncate text-xs text-muted">{t.name ?? t.email}</span>
                    </span>
                    {t.priority === "high" ? (
                      <span className="shrink-0 rounded-full bg-blush px-2 py-0.5 text-xs font-semibold text-ink">Urgent</span>
                    ) : (
                      <StatusPill status={t.status} text={TEAM_STATUS[t.status]} />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="grid h-40 place-content-center rounded-2xl bg-canvas text-center text-sm text-muted">Nothing waiting. 🎉</p>
          )}
        </Panel>

        <Panel title="Latest certificates" action={seeAll("/admin/certificates", "See all")}>
          {data.recentCertificates.length ? (
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
              {data.recentCertificates.map((c) => (
                <li key={c.code} className="rounded-2xl bg-canvas px-3 py-2.5">
                  <p className="ph-mask truncate text-sm font-semibold text-ink">{c.name}</p>
                  <p className="truncate text-xs text-muted">
                    {certificateName(c.kind, c.moduleSlug)} · {shortDate(c.issuedAt)}
                    {c.withdrawn && " · Withdrawn"}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="grid h-40 place-content-center rounded-2xl bg-canvas text-center text-sm text-muted">No certificates yet.</p>
          )}
        </Panel>
      </div>

      <section aria-label="More numbers" className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Organisations" value={data.organisations} href="/admin/organisations" />
        <Stat label="Forum this week" value={data.forumWeek} detail={`${data.openReports} ${data.openReports === 1 ? "report" : "reports"} waiting`} href="/admin/forum" />
        <Stat label="Checks taken" value={data.checksTaken} detail="All time" />
        <Stat label="Essentials certificates" value={data.essentials} detail={`${data.withdrawn} withdrawn`} href="/admin/certificates" />
      </section>
    </AdminShell>
  );
}
