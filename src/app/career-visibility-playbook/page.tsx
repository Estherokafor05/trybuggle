import type { Metadata } from "next";
import Link from "next/link";
import { currentSession } from "@/auth";
import { Buggle } from "@/components/Buggle";
import { MilestoneBar } from "@/components/playbook/MilestoneBar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BASE, fill, meta, stepOne, steps, ui, welcome } from "@/content/career-playbook";
import { completedSteps } from "@/server/playbook";

export const metadata: Metadata = {
  title: `${meta.title} | Buggle Learn`,
  description: welcome.promise.split(". ")[0] + ".",
};

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2";
const primary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-navy px-6 py-3 font-semibold text-white hover:bg-brand-deep ${focus} focus-visible:outline-brand`;
// On the purple hero. White and brand-deep swap together in dark mode, so these stay readable.
const onHero = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-brand-deep hover:bg-brand-soft ${focus} focus-visible:outline-white`;
const onHeroOutline = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-white/80 px-6 py-3 font-semibold text-white hover:bg-white/10 ${focus} focus-visible:outline-white`;
const section = "mx-auto max-w-[1120px] px-4 sm:px-7";

/** Faint squares behind the hero, like tiles (top and left, in %). Decorative only. */
const TILES = [
  [4, 10], [12, 46], [2, 70], [18, 84], [30, 6], [44, 92], [58, 16], [66, 60], [78, 30], [86, 78], [92, 4], [24, 34],
];

function Tick() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0">
      <circle cx="10" cy="10" r="10" className="fill-brand-deep" />
      <path d="m6 10.5 2.6 2.5L14 7.5" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-white" />
    </svg>
  );
}

export default async function CareerPlaybookWelcome() {
  const session = await currentSession();
  const completed = session ? await completedSteps(session.user.id).catch(() => []) : [];
  const step1 = `${BASE}/step/1`;
  // The main button everywhere on the page: sign up, start, or carry on.
  const cta = session
    ? { href: completed.includes(1) ? `${BASE}/dashboard` : step1, label: completed.length ? ui.continue : ui.start }
    : { href: `/sign-up?callbackUrl=${encodeURIComponent(step1)}`, label: ui.signUp };
  // The closing uses the core idea's first two sentences ("Every step below…" only reads right above the steps).
  const [coreHeadline, coreBody] = welcome.coreIdea.text.split(". ");

  return (
    <>
      <SiteHeader signUpReturnTo={step1} />
      <main>
        {/* Hero */}
        <section aria-labelledby="hero-heading" className="playbook-grid relative overflow-hidden bg-brand-deep text-white">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {TILES.map(([top, left]) => (
              <span key={`${top}-${left}`} className="absolute size-16 bg-white/[0.07] sm:size-20" style={{ top: `${top}%`, left: `${left}%` }} />
            ))}
          </div>
          <div className={`${section} relative pb-12 pt-10 text-center sm:pb-16 sm:pt-14`}>
            <p className="inline-flex rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-brand-deep">{meta.from}</p>
            <h1 id="hero-heading" className="mx-auto mt-5 max-w-[16ch] font-display text-[clamp(2.25rem,6vw,3.75rem)] font-extrabold leading-[1.05]">
              {meta.title}
            </h1>
            <p className="mx-auto mt-5 max-w-[62ch] text-lg leading-relaxed">{welcome.promise.split(". ")[0]}.</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link href={cta.href} className={onHero}>
                {cta.label}&nbsp;→
              </Link>
              {!session && (
                <Link href={`/sign-in?callbackUrl=${encodeURIComponent(step1)}`} className={onHeroOutline}>
                  {ui.logIn}
                </Link>
              )}
            </div>
            {/* The real milestone bar, framed like a preview of the app. */}
            <div className="mx-auto mt-10 max-w-[860px] rounded-[28px] bg-white/15 p-2 text-left sm:p-3">
              <div className="rounded-3xl bg-white p-2 text-ink shadow-[0_24px_60px_-20px_rgba(15,10,60,0.45)]">
                <MilestoneBar completed={completed} />
                <div className="grid gap-3 p-2 pt-4 sm:grid-cols-2 sm:p-4">
                  {[ui.ai.step1, ui.ai.step2].map((title,i) => (
                    <div key={title} className="rounded-2xl bg-canvas p-4">
                      <p className="text-sm font-semibold text-brand-deep"><span aria-hidden="true">✦ </span>{fill(ui.stepOf, { n: i+1 })} · {ui.ai.example}</p>
                      <h2 className="mt-2 font-display text-xl font-bold">{title}</h2>
                      <p className="mt-1 text-sm leading-relaxed text-muted">{i ? ui.ai.sample2 : ui.ai.sample1}</p>
                    </div>
                  ))}
                </div>
                <p className="px-4 pb-4 text-center text-sm font-medium text-muted">{ui.ai.intro}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Why it matters, beside Buggle and who it's for */}
        <section aria-labelledby="why-heading" className={`${section} grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16`}>
          <div>
            <h2 id="why-heading" className="font-display text-[clamp(1.75rem,3.5vw,2.25rem)] font-bold leading-tight text-ink">
              {ui.whyHeading}
            </h2>
            <div className="mt-4 space-y-3 leading-relaxed text-muted">
              <p>{welcome.promise.split(". ").slice(1).join(". ")}</p>
              {welcome.why.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <ul className="mt-6 space-y-3">
              {welcome.how.map((p) => (
                <li key={p} className="flex gap-3 text-ink">
                  <Tick />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
            <Link href={cta.href} className={`${primary} mt-7`}>
              {cta.label}&nbsp;→
            </Link>
          </div>
          <div className="rounded-[28px] bg-hero-lavender px-6 pb-6 pt-10 sm:px-10 lg:pb-0">
            <div className="flex justify-center pb-8">
              <Buggle mood="wave" size="lg" />
            </div>
            <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_40px_-20px_rgba(23,36,60,0.35)] lg:-mx-14 lg:translate-y-10">
              <p className="leading-relaxed text-ink">
                <b>{welcome.whoFor.label}</b> {welcome.whoFor.text}
              </p>
            </div>
          </div>
        </section>

        {/* The 9 steps, laid out like a features grid */}
        <section aria-labelledby="how-heading" className={`${section} py-12 sm:py-16`}>
          <p className="font-semibold text-brand-deep">{ui.milestones}</p>
          <h2 id="how-heading" className="mt-2 font-display text-[clamp(1.75rem,3.5vw,2.25rem)] font-bold leading-tight text-ink">
            {ui.howHeading}
          </h2>
          <p className="mt-3 max-w-[62ch] leading-relaxed text-muted">
            {ui.howMilestones} {ui.howSaving}
          </p>
          <ol className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step) => (
              <li key={step.n}>
                <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-xl bg-brand-soft font-display text-lg font-bold text-brand-deep">
                  {step.n}
                </span>
                <h3 className="mt-4 font-bold text-ink">
                  <span className="sr-only">{fill(ui.stepOf, { n: step.n })}: </span>
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.intro}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Callout: the search test */}
        <section aria-labelledby="search-heading" className={`${section} py-8`}>
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-brand/40 bg-brand-soft/60 p-6 sm:p-8">
            <div>
              <h2 id="search-heading" className="font-display text-xl font-bold text-brand-deep">
                {stepOne.searchTest.label}
              </h2>
              <p className="mt-2 font-mono text-sm text-ink">{stepOne.searchTest.question}</p>
            </div>
            <Link href={cta.href} className={primary}>
              {cta.label}&nbsp;→
            </Link>
          </div>
        </section>

        {/* Closing */}
        <section aria-labelledby="closing-heading" className={`${section} py-20 text-center sm:py-24`}>
          <h2 id="closing-heading" className="mx-auto max-w-[20ch] font-display text-[clamp(1.9rem,4vw,2.75rem)] font-bold leading-tight text-ink">
            {coreHeadline}.
          </h2>
          <p className="mx-auto mt-4 max-w-[56ch] leading-relaxed text-muted">{coreBody}.</p>
          <Link href={cta.href} className={`${primary} mt-7`}>
            {cta.label}&nbsp;→
          </Link>
          <p className="mt-12 text-sm text-muted">{meta.credit}</p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
