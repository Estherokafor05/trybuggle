import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supportReplyAction, supportUpdateAction } from "@/app/admin/actions";
import { AdminNotice, AdminShell } from "@/components/admin/AdminShell";
import { button, card, dateTime, input, outline } from "@/components/admin/format";
import { StatusPill } from "@/components/support/parts";
import { adminMessage, adminNotices } from "@/lib/admin-messages";
import { requireAdmin } from "@/server/admin";
import { CATEGORIES, ticketForTeam } from "@/server/support";

export const metadata: Metadata = { title: "Support request" };

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ notice?: string; message?: string }> };
const TEAM_STATUS = { open: "Needs a reply", waiting: "Waiting on them", closed: "Solved" } as const;

export default async function AdminTicketPage({ params, searchParams }: Props) {
  const admin = await requireAdmin();
  const [{ number }, { notice, message }] = await Promise.all([params, searchParams]);
  const t = await ticketForTeam(number);
  if (!t) notFound();
  return (
    <AdminShell current="/admin/support" email={admin.user.email}>
      <Link href="/admin/support" className={`${outline} mb-4`}>
        <span aria-hidden="true">←</span> Support
      </Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-muted">
            #{t.number} · {CATEGORIES[t.category]} · sent {dateTime(t.at)}
          </p>
          <h1 className="mt-1 break-words text-[clamp(1.6rem,3vw,2.25rem)] font-bold leading-tight">{t.subject}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {t.priority === "high" && <span className="rounded-full bg-blush px-3 py-1 text-xs font-semibold">Urgent</span>}
          <StatusPill status={t.status} text={TEAM_STATUS[t.status]} />
        </div>
      </div>
      <AdminNotice notice={adminMessage(adminNotices, notice)} error={message} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="grid content-start gap-6">
          <ol aria-label="Messages" className="grid gap-3">
            {t.messages.map((m) => (
              <li
                key={m.id}
                className={`rounded-3xl p-4 ${m.internal ? "border-2 border-dashed border-peach bg-peach/30" : m.fromTeam ? "bg-lavender" : "border border-line bg-white"}`}
              >
                <p className="text-xs font-semibold text-navy">
                  {m.internal ? "🔒 Internal note · " : ""}
                  <span className="ph-mask">{m.who}</span> · <time dateTime={m.at}>{dateTime(m.at)}</time>
                </p>
                <p className="ph-mask mt-1 whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
              </li>
            ))}
          </ol>

          <section id="reply" aria-labelledby="reply-title" className={`${card} scroll-mt-24`}>
            <h2 id="reply-title" className="text-lg font-bold">
              Reply
            </h2>
            <p className="mt-1 text-sm text-muted">
              Replies are emailed to <span className="ph-mask break-all font-semibold text-ink">{t.email}</span>
              {t.learnerId
                ? " and shown in their account."
                : t.accountDeleted
                  ? ". They've deleted their account, so they'll only see it by email."
                  : ". They didn't log in, so they'll only see it by email."}{" "}
              Never ask for passwords or card numbers.
            </p>
            <form action={supportReplyAction} className="mt-3 grid gap-3">
              <input type="hidden" name="number" value={t.number} />
              <label className="grid gap-1 text-sm font-semibold">
                Your reply
                <textarea name="body" required maxLength={5000} rows={6} className={`${input} py-2`} />
              </label>
              <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                <input type="checkbox" name="internal" className="size-5 accent-brand" /> Internal note (only the team sees it; not emailed)
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={button}>
                  Send
                </button>
                <button type="submit" name="close" value="yes" className={outline}>
                  Send and mark solved
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="grid content-start gap-4">
          <section aria-labelledby="who-title" className={card}>
            <h2 id="who-title" className="font-bold">
              Who
            </h2>
            <p className="ph-mask mt-2 break-all text-sm">
              {t.name && <span className="block font-semibold">{t.name}</span>}
              {t.email}
            </p>
            <p className="mt-2 text-sm">
              {t.learnerId ? (
                <Link href={`/admin/learners/${encodeURIComponent(t.learnerId)}`} className="font-semibold text-navy underline underline-offset-4">
                  Open their learner page
                </Link>
              ) : t.accountDeleted ? (
                <span className="text-muted">Sent while logged in. They&apos;ve since deleted their account.</span>
              ) : (
                <span className="text-muted">Sent without logging in. The email address isn&apos;t confirmed.</span>
              )}
            </p>
            {t.org && (
              <p className="mt-2 text-sm">
                About{" "}
                <Link href={`/admin/organisations/${t.org.id}`} className="font-semibold text-navy underline underline-offset-4">
                  {t.org.name}
                </Link>
              </p>
            )}
            {t.others.length > 0 && (
              <>
                <h3 className="mt-4 text-sm font-bold">Their other requests</h3>
                <ul className="mt-1 grid gap-1 text-sm">
                  {t.others.map((o) => (
                    <li key={o.number}>
                      <Link href={`/admin/support/${o.number}`} className="underline underline-offset-4">
                        #{o.number} {o.subject}
                      </Link>{" "}
                      <span className="text-muted">({TEAM_STATUS[o.status].toLowerCase()})</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section aria-labelledby="manage-title" className={card}>
            <h2 id="manage-title" className="font-bold">
              Manage
            </h2>
            <form action={supportUpdateAction} className="mt-3 grid gap-2">
              <input type="hidden" name="number" value={t.number} />
              <label className="grid gap-1 text-sm font-semibold">
                Looked after by
                <select name="assignTo" defaultValue={t.assignedTo ?? ""} className={input}>
                  <option value="">No one yet</option>
                  {t.admins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                      {a.id === admin.user.id ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Status
                <select name="status" defaultValue={t.status} className={input}>
                  <option value="open">Needs a reply</option>
                  <option value="waiting">Waiting on them</option>
                  <option value="closed">Solved</option>
                </select>
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Priority
                <select name="priority" defaultValue={t.priority} className={input}>
                  <option value="normal">Normal</option>
                  <option value="high">Urgent</option>
                </select>
              </label>
              <button type="submit" className={`${outline} justify-self-start`}>
                Save
              </button>
            </form>
          </section>
        </aside>
      </div>
    </AdminShell>
  );
}
