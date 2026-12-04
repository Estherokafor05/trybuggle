import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentSession } from "@/auth";
import { closeTicketAction, replyTicketAction } from "@/app/actions/support";
import { FormMessage } from "@/components/auth/fields";
import { Avatar } from "@/components/Avatar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StatusPill, when } from "@/components/support/parts";
import { CATEGORIES, myTicket } from "@/server/support";

export const metadata: Metadata = { title: "Support request | Buggle Learn" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ notice?: string; error?: string }> };

const NOTICES: Record<string, string> = {
  sent: "Thanks! We've got your request and emailed you a copy. We'll reply as soon as we can.",
  replied: "Reply sent.",
  closed: "Marked as solved. Reply any time if you need more help.",
};

export default async function RequestPage({ params, searchParams }: Props) {
  const [{ number }, q] = await Promise.all([params, searchParams]);
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(`/support/requests/${number}`)}`);
  const ticket = await myTicket(session.user.id, number);
  if (!ticket) notFound();
  const notice = q.notice ? NOTICES[q.notice] : null;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[880px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <Link href="/support/requests" className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-navy hover:bg-lavender">
          <span aria-hidden="true">←</span> Your requests
        </Link>
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-muted">
              Request #{ticket.number} · {CATEGORIES[ticket.category]}
            </p>
            <h1 className="mt-1 break-words text-[clamp(1.6rem,4vw,2.25rem)] font-bold leading-tight">{ticket.subject}</h1>
          </div>
          <StatusPill status={ticket.status} />
        </header>
        {notice && q.notice !== "replied" && <FormMessage tone="success">{notice}</FormMessage>}

        <ol aria-label="Messages" className="mt-6 grid gap-4">
          {ticket.messages.map((m) => (
            <li key={m.id} className={`flex gap-3 ${m.fromTeam ? "" : "flex-row-reverse"}`}>
              {m.fromTeam ? <Avatar name="Buggle Learn" size="md" /> : <Avatar name={session.user.name} image={session.user.image ?? null} size="md" />}
              <div className={`min-w-0 max-w-[85%] rounded-3xl p-4 ${m.fromTeam ? "rounded-tl-md bg-lavender" : "rounded-tr-md bg-white ring-1 ring-line/70"}`}>
                <p className="text-xs font-semibold text-navy">
                  {m.who} · <time dateTime={m.at}>{when(m.at)}</time>
                </p>
                <p className="mt-1 whitespace-pre-wrap break-words leading-relaxed text-ink">{m.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <section id="reply" aria-labelledby="reply-title" className="mt-8 scroll-mt-24 rounded-3xl bg-white p-5 ring-1 ring-line/70 sm:p-6">
          <h2 id="reply-title" className="text-lg font-bold">
            {ticket.status === "closed" ? "Need more help?" : "Reply"}
          </h2>
          {ticket.status === "closed" && <p className="mt-1 text-sm text-muted">Replying reopens this request.</p>}
          {q.error && <FormMessage tone="error">{q.error}</FormMessage>}
          {q.notice === "replied" && <FormMessage tone="success">{NOTICES.replied}</FormMessage>}
          <form action={replyTicketAction} className="mt-3 grid gap-3">
            <input type="hidden" name="number" value={ticket.number} />
            <label className="grid gap-1 text-sm font-semibold">
              Your message
              <textarea name="body" required maxLength={5000} rows={4} className="w-full rounded-xl border-2 border-navy/30 bg-white px-3 py-2 text-base text-ink" />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="inline-flex min-h-11 items-center rounded-full bg-navy px-5 text-sm font-semibold text-white hover:bg-brand-deep">
                Send reply
              </button>
            </div>
          </form>
          {ticket.status !== "closed" && (
            <form action={closeTicketAction} className="mt-4 border-t border-line/70 pt-4">
              <input type="hidden" name="number" value={ticket.number} />
              <button type="submit" className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-5 text-sm font-semibold text-navy hover:bg-mint">
                ✓ My problem is solved
              </button>
            </form>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
