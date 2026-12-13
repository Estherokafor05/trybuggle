import type { Metadata } from "next";
import Link from "next/link";
import { currentSession } from "@/auth";
import { Buggle } from "@/components/Buggle";
import { MilestoneBar } from "@/components/playbook/MilestoneBar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BASE, meta, ui, welcome } from "@/content/career-playbook";
import { completedSteps } from "@/server/playbook";

export const metadata: Metadata = {
  title: `${meta.title} | Buggle Learn`,
  description: welcome.promise.split(". ")[0] + ".",
};

const primary =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy px-6 py-3 font-semibold text-white hover:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export default async function CareerPlaybookWelcome() {
  const session = await currentSession();
  const completed = session ? await completedSteps(session.user.id).catch(() => []) : [];
  const step1 = `${BASE}/step/1`;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[860px] space-y-8 px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <header className="rounded-3xl bg-hero-lavender p-6 sm:p-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-sm font-semibold text-navy">{meta.from}</p>
              <h1 className="mt-2 font-display text-[clamp(2rem,5vw,3.25rem)] font-bold leading-tight text-ink">{meta.title}</h1>
            </div>
            <Buggle mood="wave" size="md" className="shrink-0 max-sm:hidden" />
          </div>
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-ink">{welcome.promise}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {session ? (
              <Link href={completed.includes(1) ? `${BASE}/dashboard` : step1} className={primary}>
                {completed.length ? ui.continue : ui.start}&nbsp;→
              </Link>
            ) : (
              <>
                <Link href={`/sign-up?callbackUrl=${encodeURIComponent(step1)}`} className={primary}>
                  {ui.signUp}&nbsp;→
                </Link>
                <Link href={`/sign-in?callbackUrl=${encodeURIComponent(step1)}`} className="font-semibold text-navy underline underline-offset-4 hover:text-brand-deep">
                  {ui.logIn}
                </Link>
              </>
            )}
          </div>
        </header>

        <MilestoneBar completed={completed} />

        <section aria-labelledby="why-heading" className="rounded-3xl border border-line bg-white p-5 sm:p-6">
          <h2 id="why-heading" className="font-display text-2xl font-bold text-ink">
            {ui.whyHeading}
          </h2>
          <div className="mt-3 space-y-3 leading-relaxed text-ink">
            {welcome.why.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p>
              <b>{welcome.whoFor.label}</b> {welcome.whoFor.text}
            </p>
          </div>
        </section>

        <section aria-labelledby="how-heading" className="rounded-3xl border border-line bg-white p-5 sm:p-6">
          <h2 id="how-heading" className="font-display text-2xl font-bold text-ink">
            {ui.howHeading}
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink">
            <li>{ui.howMilestones}</li>
            {welcome.how.map((p) => (
              <li key={p}>{p}</li>
            ))}
            <li>{ui.howSaving}</li>
          </ul>
          <p className="mt-4 rounded-2xl bg-mint/60 p-4 leading-relaxed text-ink">
            <b>{welcome.coreIdea.label}</b> {welcome.coreIdea.text}
          </p>
        </section>

        <p className="text-sm text-muted">{meta.credit}</p>
      </main>
      <SiteFooter />
    </>
  );
}
