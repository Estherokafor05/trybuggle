import type { Metadata } from "next";
import Link from "next/link";
import { currentSession } from "@/auth";
import { createTicketAction } from "@/app/actions/support";
import { FormMessage } from "@/components/auth/fields";
import { BuggleSays } from "@/components/Buggle";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Sparkles } from "@/components/Sparkles";
import { ChatButton } from "@/components/support/ChatButton";
import { HelpSearch } from "@/components/support/HelpSearch";
import { HELP } from "@/content/help";
import { myOrganisations } from "@/server/organisations";
import { CATEGORIES, myTickets } from "@/server/support";

export const metadata: Metadata = {
  title: "Help and support | Buggle Learn",
  description: "Answers to common questions about Buggle Learn, and how to reach our team.",
};
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ error?: string; sent?: string; about?: string }> };

const primary = "inline-flex min-h-11 items-center gap-2 rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep";
const outline = "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-5 text-sm font-semibold text-navy hover:bg-lavender";
const input = "min-h-11 w-full rounded-xl border-2 border-navy/30 bg-white px-3 py-2 text-base text-ink";

export default async function SupportPage({ searchParams }: Props) {
  const q = await searchParams;
  const session = await currentSession();
  const user = session?.user ?? null;
  const [orgs, tickets] = user ? await Promise.all([myOrganisations(user.id).catch(() => []), myTickets(user.id).catch(() => [])]) : [[], []];
  const chat = process.env.CRISP_WEBSITE_ID?.trim() || null;
  const about = q.about && q.about in CATEGORIES ? q.about : "";
  const sent = q.sent && /^\d{1,9}$/.test(q.sent) ? q.sent : null;
  const active = tickets.filter((t) => t.status !== "closed").length;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1080px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <header className="relative overflow-hidden rounded-[2rem] bg-hero-lavender p-6 sm:p-10">
          <Sparkles />
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">Help and support</p>
          <h1 className="mt-2 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-tight">How can we help?</h1>
          <p className="mt-3 max-w-[60ch] leading-relaxed text-ink">Find a quick answer below. If you can&apos;t, send us a request or chat with us, and a real person will help.</p>
          <div className="mt-5 flex flex-wrap items-start gap-3">
            <a href="#contact" className={primary}>
              <span aria-hidden="true">✉️</span> Send a request
            </a>
            {chat && <ChatButton websiteId={chat} email={user?.email} name={user?.name} className={outline} />}
            {user && (
              <Link href="/support/requests" className={outline}>
                Your requests{active ? ` (${active} open)` : ""}
              </Link>
            )}
          </div>
        </header>

        <div className="mt-8">
          <HelpSearch topics={HELP} />
        </div>

        <section id="contact" aria-labelledby="contact-title" className="mt-10 scroll-mt-24 rounded-3xl border-2 border-brand/40 bg-white p-5 sm:p-7">
          <h2 id="contact-title" className="text-2xl font-bold">
            Still need help?
          </h2>
          <p className="mt-1 leading-relaxed text-ink">Send us a request. We&apos;ll reply by email as soon as we can{user ? ", and you can follow it under Your requests" : ""}.</p>
          {q.error && <FormMessage tone="error">{q.error}</FormMessage>}
          {sent ? (
            <div className="mt-5">
              <BuggleSays mood="cheer">
                <b>Thanks! Your request number is #{sent}.</b> We&apos;ve emailed you a copy, and we&apos;ll reply to the same address. Can&apos;t see it? Check your spam folder.
              </BuggleSays>
            </div>
          ) : (
            <form action={createTicketAction} className="mt-5 grid gap-4">
              {/* A trap for bots: hidden from people and screen readers. */}
              <div aria-hidden="true" className="hidden">
                <label>
                  Website <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              {user ? (
                <p className="rounded-2xl bg-canvas p-4 text-sm text-ink">
                  We&apos;ll reply to <b className="break-all">{user.email}</b>.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid content-start gap-1 text-sm font-semibold">
                    Your name <span className="font-normal text-muted">(optional)</span>
                    <input name="name" maxLength={80} autoComplete="name" className={input} />
                  </label>
                  <label className="grid content-start gap-1 text-sm font-semibold">
                    Your email
                    <input name="email" type="email" required maxLength={254} autoComplete="email" className={input} />
                  </label>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid content-start gap-1 text-sm font-semibold">
                  What is it about?
                  <select name="category" required defaultValue={about} className={input}>
                    <option value="" disabled>
                      Choose one
                    </option>
                    {Object.entries(CATEGORIES).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                {orgs.length > 0 && (
                  <label className="grid content-start gap-1 text-sm font-semibold">
                    About an organisation? <span className="font-normal text-muted">(optional)</span>
                    <select name="org" defaultValue="" className={input}>
                      <option value="">No</option>
                      {orgs.map(({ org }) => (
                        <option key={org.id} value={org.id}>
                          {org.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <label className="grid gap-1 text-sm font-semibold">
                Subject
                <input name="subject" required minLength={3} maxLength={120} placeholder="For example: I can't open Chapter 2" className={input} />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Your message
                <textarea name="body" required minLength={10} maxLength={5000} rows={6} className={`${input} py-2`} />
                <span className="font-normal text-muted">
                  Tell us what happened and what you expected. Please don&apos;t send passwords or card numbers: we&apos;ll never ask for them.
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" className={primary}>
                  Send request
                </button>
                {!user && (
                  <p className="text-sm text-muted">
                    Have an account?{" "}
                    <Link href={`/sign-in?callbackUrl=${encodeURIComponent("/support#contact")}`} className="font-semibold text-navy underline underline-offset-4">
                      Log in
                    </Link>{" "}
                    to follow your request online.
                  </p>
                )}
              </div>
            </form>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
