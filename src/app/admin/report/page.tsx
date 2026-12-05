import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { Panel, Stat } from "@/components/admin/charts";
import { shortDate } from "@/components/admin/format";
import { listHref, Pill } from "@/components/admin/table";
import { requireAdmin } from "@/server/admin";
import { change } from "@/server/admin-stats";
import { money, weeklyReport } from "@/server/admin-report";

export const metadata: Metadata = { title: "How we're doing" };

const weekLabel = (start: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(start));

export default async function AdminReportPage() {
  const admin = await requireAdmin();
  const report = await weeklyReport();
  const top = Math.max(1, ...report.steps.map((s) => s.learners));
  const worst = report.steps.find((s) => s.biggestDrop);

  return (
    <AdminShell current="/admin/report" email={admin.user.email}>
      <AdminHeading
        title="How we're doing"
        intro="The numbers that matter, week by week: who joins, who learns, where people stop, and what they think of the lessons. The same summary is emailed to the team every Monday."
      />

      <h2 className="mb-3 text-lg font-bold text-ink">The last 7 days</h2>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {report.headline.map((h) => (
          <Stat
            key={h.label}
            label={h.label}
            value={h.money ? money(h.now, report.currency) : h.now}
            change={change(h.now, h.before)}
            compared="the 7 days before"
            detail={`${h.money ? money(h.before, report.currency) : h.before} the 7 days before`}
          />
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Where learners stop">
          <p className="-mt-2 mb-4 text-sm text-muted">
            How many learners passed each lesson&apos;s check, in course order.
            {worst ? ` The biggest drop is at ${worst.label}: only ${worst.kept}% of learners who passed the lesson before passed this one.` : ""}
          </p>
          <ol className="grid gap-2.5">
            {report.steps.map((s) => (
              <li key={s.slug} className={`min-w-0 rounded-2xl p-2.5 ${s.biggestDrop ? "bg-peach/70" : ""}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm">
                  <a href={s.href} className="min-w-0 break-words font-medium text-ink hover:underline">
                    <span className="text-muted">{s.label}:</span> {s.title}
                  </a>
                  <span className="tabular-nums text-ink">
                    <b>{s.learners}</b>
                    {s.kept !== null && <span className="ml-2 text-xs text-muted">{s.kept}% kept</span>}
                    {s.biggestDrop && (
                      <span className="ml-2">
                        <Pill tone="amber">Biggest drop</Pill>
                      </span>
                    )}
                  </span>
                </div>
                <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-lavender">
                  <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.max(s.learners ? 2 : 0, (s.learners / top) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ol>
        </Panel>

        <div className="grid content-start gap-5">
          <Panel title="Lessons to look at" action={<Link href="/admin/feedback" className="text-sm font-semibold text-navy underline underline-offset-4">All feedback</Link>}>
            {report.leastHelpful.length ? (
              <ul className="grid gap-3">
                {report.leastHelpful.map((s) => (
                  <li key={`${s.course}/${s.lesson}`} className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <Link href={listHref("/admin/feedback", { course: s.course, lesson: s.lesson })} className="min-w-0 break-words font-medium text-ink hover:underline">
                      {s.title}
                    </Link>
                    <Pill tone="amber">
                      {s.percent}% helpful · {s.answers} answers
                    </Pill>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">No lesson needs a look right now. Lessons appear here when learners say they weren&apos;t helpful.</p>
            )}
          </Panel>
          <Panel title="Right now">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-muted">Learners in total</dt>
                <dd className="mt-1 font-display text-2xl font-bold text-ink">{report.learnersTotal}</dd>
              </div>
              <div>
                <dt className="text-muted">Support requests waiting</dt>
                <dd className="mt-1 font-display text-2xl font-bold text-ink">
                  <Link href="/admin/support" className="hover:underline">
                    {report.supportOpen}
                  </Link>
                </dd>
              </div>
            </dl>
          </Panel>
        </div>
      </div>

      <section aria-labelledby="weeks-title" className="mt-6 min-w-0 rounded-3xl border border-line/70 bg-white p-4 shadow-[0_1px_2px_rgba(23,36,60,0.04)] sm:p-5">
        <h2 id="weeks-title" className="mb-3 px-1 text-lg font-bold text-ink">
          Week by week
        </h2>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Week by week, scrolls sideways on small screens">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {["Week of", "New learners", "Active", "Lessons finished", "Certificates", "Money in", "Support", "Helpful"].map((c, i, all) => (
                  <th
                    key={c}
                    scope="col"
                    className={`bg-canvas px-3 py-3 text-left text-xs font-semibold uppercase tracking-[0.08em] text-muted ${i === 0 ? "rounded-l-2xl" : ""} ${i === all.length - 1 ? "rounded-r-2xl" : ""}`}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {report.weeks.map((w) => (
                <tr key={w.start} className="[&>td]:border-b [&>td]:border-line/60 last:[&>td]:border-b-0">
                  <th scope="row" className="px-3 py-3 text-left font-semibold text-ink">
                    {weekLabel(w.start)}
                    {w.current && <span className="ml-2 text-xs font-normal text-muted">so far</span>}
                  </th>
                  <td className="px-3 py-3 text-ink">{w.newLearners}</td>
                  <td className="px-3 py-3 text-ink">{w.activeLearners}</td>
                  <td className="px-3 py-3 text-ink">{w.lessonsFinished}</td>
                  <td className="px-3 py-3 text-ink">{w.certificates}</td>
                  <td className="px-3 py-3 text-ink">{money(w.moneyIn, report.currency)}</td>
                  <td className="px-3 py-3 text-ink">{w.support}</td>
                  <td className="px-3 py-3 text-ink">
                    {w.feedbackAnswers ? `${Math.round((w.feedbackHelpful / w.feedbackAnswers) * 100)}%` : <span className="text-muted">–</span>}
                    {w.feedbackAnswers > 0 && <span className="ml-1 text-xs text-muted">of {w.feedbackAnswers}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 px-1 text-xs text-muted">
          Weeks start on Monday (UTC). Active means took at least one check that week. Money in is purchases in US dollars, leaving out anything refunded. Updated {shortDate(new Date().toISOString())}.
        </p>
      </section>
    </AdminShell>
  );
}
