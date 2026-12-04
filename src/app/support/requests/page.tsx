import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentSession } from "@/auth";
import { BuggleSays } from "@/components/Buggle";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { StatusPill, when } from "@/components/support/parts";
import { CATEGORIES, myTickets } from "@/server/support";

export const metadata: Metadata = { title: "Your support requests | Buggle Learn" };
export const dynamic = "force-dynamic";

export default async function MyRequestsPage() {
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent("/support/requests")}`);
  const tickets = await myTickets(session.user.id);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[880px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <Link href="/support" className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-navy hover:bg-lavender">
          <span aria-hidden="true">←</span> Help and support
        </Link>
        <h1 className="text-[clamp(1.8rem,4vw,2.5rem)] font-bold">Your support requests</h1>
        {tickets.length ? (
          <ul className="mt-6 grid gap-3">
            {tickets.map((t) => (
              <li key={t.number}>
                <Link href={`/support/requests/${t.number}`} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-5 ring-1 ring-line/70 hover:ring-brand/50">
                  <span className="min-w-0">
                    <span className="block font-bold text-ink">
                      #{t.number} · {t.subject}
                    </span>
                    <span className="block text-sm text-muted">
                      {CATEGORIES[t.category]} · last update {when(t.updated)}
                    </span>
                  </span>
                  <StatusPill status={t.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6">
            <BuggleSays mood="wave">
              No requests yet. If you need help,{" "}
              <Link href="/support#contact" className="font-semibold text-navy underline underline-offset-4">
                send us one
              </Link>
              .
            </BuggleSays>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
