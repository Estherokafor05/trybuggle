import type { Metadata } from "next";
import Link from "next/link";
import { currentSession } from "@/auth";
import { Buggle } from "@/components/Buggle";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Sparkles } from "@/components/Sparkles";
import type { ModuleSummary } from "@/server/dashboard";
import { welcomeFor, type NextStep, type Welcome } from "@/server/welcome";
import { WelcomeIntro } from "@course/ui";
import { welcome } from "@course";

export const metadata: Metadata = {
  title: "Welcome | Buggle Learn",
  description:
    "A short narrated welcome to Buggle Learn: AI in plain language, with no technical experience needed. See the whole journey, from the free Essentials to the Deep Dive courses.",
};
export const dynamic = "force-dynamic";

const primary = "inline-flex min-h-12 items-center gap-2 rounded-full bg-navy px-6 py-3 text-base font-semibold text-white hover:bg-brand-deep";
const outline = "inline-flex min-h-12 items-center gap-2 rounded-full border border-line bg-white px-6 text-base font-semibold text-navy hover:bg-lavender";
const first = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] ?? "";

function NextCard({ next, name }: { next: NextStep; name: string }) {
  const hi = name ? `, ${name}` : "";
  const content: { mood: "wave" | "cheer" | "happy"; title: string; text: string; cta: string; secondary?: { label: string; href: string } } =
    next.kind === "visitor"
      ? {
          mood: "wave",
          title: "Ready when you are",
          text: "Starting is free. Make an account to save your progress, earn certificates and join the forum.",
          cta: "Start free",
          secondary: { label: "Look around first", href: "/curriculum" },
        }
      : next.kind === "start"
        ? { mood: "wave", title: `Hi${hi}! Your first lesson is ready`, text: `Lesson 1: ${next.title}. Go at your own pace: your progress is saved.`, cta: "Start Lesson 1" }
        : next.kind === "continue"
          ? { mood: "happy", title: `Welcome back${hi}`, text: `Up next: ${next.label}, ${next.title}.`, cta: `Continue ${next.label}` }
          : next.kind === "waiting"
            ? {
                mood: "cheer",
                title: `You're all caught up${hi}!`,
                text: "You've done every lesson that's ready. The next Essentials modules are on their way, and your certificate comes when they're done. Meanwhile, say hello in the forum.",
                cta: "Go to the forum",
                secondary: { label: "See what's coming", href: "/curriculum" },
              }
          : next.kind === "certificate"
            ? { mood: "cheer", title: `You finished the Essentials${hi}!`, text: "Get your Essentials certificate. It also opens the Deep Dive.", cta: "Get your certificate" }
            : next.kind === "foundation"
              ? { mood: "cheer", title: `On to the Deep Dive${hi}`, text: `"${next.title}" comes next. Its first chapter is free.`, cta: `Open ${next.title}` }
              : { mood: "cheer", title: `Look how far you've come${hi}`, text: "Pick your next AI course in the Deep Dive.", cta: "Explore the Deep Dive" };
  return (
    <section aria-labelledby="next-title" className="relative overflow-hidden rounded-[2rem] bg-mint p-6 sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Buggle mood={content.mood} size="md" />
        <div className="min-w-0 flex-1">
          <h2 id="next-title" className="text-[clamp(1.4rem,3vw,1.9rem)] font-bold leading-tight">
            {content.title}
          </h2>
          <p className="mt-1 leading-relaxed text-ink">{content.text}</p>
          {next.kind === "continue" && (
            <div className="mt-3 max-w-md">
              <div
                role="progressbar"
                aria-label="Your progress through the Essentials"
                aria-valuemin={0}
                aria-valuemax={next.total}
                aria-valuenow={next.done}
                aria-valuetext={`${next.done} of ${next.total} steps done`}
                className="h-2.5 overflow-hidden rounded-full bg-white"
              >
                <span className="block h-full rounded-full bg-navy" style={{ width: `${Math.round((next.done / Math.max(next.total, 1)) * 100)}%` }} />
              </div>
              <p className="mt-1 text-sm text-muted">
                {next.done} of {next.total} steps done
              </p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={next.href} className={primary}>
              {content.cta} <span aria-hidden="true">→</span>
            </Link>
            {content.secondary && (
              <Link href={content.secondary.href} className={outline}>
                {content.secondary.label}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

const MODULE_MARK: Record<ModuleSummary["state"], { mark: string; text: string; tone: string }> = {
  done: { mark: "✓", text: "Done", tone: "bg-navy text-white" },
  inProgress: { mark: "●", text: "In progress", tone: "bg-brand text-white" },
  notStarted: { mark: "○", text: "To do", tone: "bg-white text-navy ring-1 ring-line" },
  locked: { mark: "🔒", text: "Opens after the one before", tone: "bg-white text-navy ring-1 ring-line" },
  comingSoon: { mark: "…", text: "Coming soon", tone: "bg-white/70 text-navy ring-1 ring-line" },
};

function Stage({
  step,
  title,
  tag,
  tone,
  children,
  certificate,
}: {
  step: number;
  title: string;
  tag: string;
  tone: string;
  children: React.ReactNode;
  certificate: React.ReactNode;
}) {
  return (
    <li className={`relative flex flex-col rounded-3xl p-5 sm:p-6 ${tone}`}>
      <div className="flex items-center justify-between gap-2">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-navy font-display text-lg font-bold text-white">
          {step}
        </span>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-navy">{tag}</span>
      </div>
      <h3 className="mt-3 text-xl font-bold">
        <span className="sr-only">Step {step}: </span>
        {title}
      </h3>
      <div className="mt-2 flex-1 text-sm leading-relaxed text-ink">{children}</div>
      <p className="mt-4 flex items-center gap-2 border-t border-navy/10 pt-3 text-sm font-semibold text-navy">
        <span aria-hidden="true">🎓</span> {certificate}
      </p>
    </li>
  );
}

function Journey({ data, signedIn }: { data: Welcome; signedIn: boolean }) {
  const { essentials, foundation, courses } = data;
  return (
    <section aria-labelledby="journey-title" className="mt-10">
      <h2 id="journey-title" className="text-[clamp(1.6rem,3.5vw,2.25rem)] font-bold">
        {signedIn ? "Your journey" : "The journey"}
      </h2>
      <p className="mt-1 max-w-[60ch] leading-relaxed text-ink">Three steps, one at a time. Each one opens the next, so you always know what comes after.</p>
      <ol className="mt-5 grid gap-4 lg:grid-cols-3">
        <Stage
          step={1}
          title="The Essentials"
          tag="Free"
          tone="bg-hero-lavender"
          certificate={
            essentials.certificate ? (
              <Link href="/certificate" className="underline underline-offset-4">
                Your Essentials certificate ✓
              </Link>
            ) : (
              "The Essentials certificate"
            )
          }
        >
          <p>What AI is, how to talk to it, and how to stay safe with it. Short stories, real situations and quick checks.</p>
          <ul className="mt-3 grid gap-2">
            {essentials.modules.map((m) => {
              const mark = MODULE_MARK[m.state];
              return (
                <li key={m.slug} className="flex items-center gap-2.5">
                  <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${mark.tone}`}>
                    {mark.mark}
                  </span>
                  <span className="min-w-0">
                    {m.state === "comingSoon" ? (
                      <span className="text-ink">
                        Module {m.order}: {m.title}
                      </span>
                    ) : (
                      <Link href={m.href} className="font-semibold text-navy underline-offset-4 hover:underline">
                        Module {m.order}: {m.title}
                      </Link>
                    )}
                    <span className="block text-xs text-ink">
                      {m.state === "inProgress" ? `${m.done} of ${m.total} done` : mark.text}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Stage>
        <Stage
          step={2}
          title={foundation?.title ?? "What is AI"}
          tag="First chapter free"
          tone="bg-peach"
          certificate={foundation?.finished ? "Certificate earned ✓" : "Its own certificate"}
        >
          <p>{foundation?.summary || "The bedrock of the Deep Dive: what AI really is, how it works and where it's going."}</p>
          <p className="mt-3 font-semibold text-navy">
            {!foundation
              ? "Coming soon"
              : foundation.finished
                ? "✓ Finished"
                : foundation.open
                  ? (
                    <Link href={`/learn/${foundation.slug}`} className="underline underline-offset-4">
                      Open now →
                    </Link>
                  )
                  : "🔒 Opens after the Essentials"}
          </p>
        </Stage>
        <Stage step={3} title="More AI courses" tag="Paid" tone="bg-blush" certificate="A certificate for each course">
          <p>Go further with AI for your work: courses such as AI for developers, AI for frontend and AI for cloud computing.</p>
          {courses.length ? (
            <ul className="mt-3 grid gap-1.5">
              {courses.map((c) => (
                <li key={c.slug} className="flex items-center gap-2">
                  <span aria-hidden="true">{c.finished ? "✓" : c.open ? "→" : "🔒"}</span>
                  <Link href={`/learn/${c.slug}`} className="font-semibold text-navy underline-offset-4 hover:underline">
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 font-semibold text-navy">Coming soon</p>
          )}
          {!courses.some((c) => c.open) && courses.length > 0 && <p className="mt-3 font-semibold text-navy">🔒 Open after &quot;What is AI&quot;</p>}
        </Stage>
      </ol>
      <p className="mt-3 text-sm text-muted">
        See everything in{" "}
        <Link href="/curriculum" className="font-semibold text-navy underline underline-offset-4">
          all modules
        </Link>{" "}
        and the{" "}
        <Link href="/deep-dive" className="font-semibold text-navy underline underline-offset-4">
          Deep Dive
        </Link>
        .
      </p>
    </section>
  );
}

const WAYS = [
  { icon: "📖", title: "Stories", text: "Each lesson follows real people working things out, so ideas stick." },
  { icon: "🌍", title: "Real-life situations", text: "Emails, job ads, scams, homework: the places you'll actually meet AI." },
  { icon: "✅", title: "Short checks", text: "A few questions after each lesson. Try again as often as you like." },
];

export default async function WelcomePage() {
  const session = await currentSession();
  const user = session?.user ?? null;
  const data = await welcomeFor(user ? { id: user.id } : null);
  const name = first(user?.name);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1232px] px-4 pb-12 pt-6 sm:px-7 sm:pb-16 sm:pt-8">
        <WelcomeIntro />

        <div className="mt-6">
          <NextCard next={data.next} name={name} />
        </div>

        <Journey data={data} signedIn={Boolean(user)} />

        <section aria-labelledby="how-title" className="mt-10">
          <h2 id="how-title" className="text-[clamp(1.6rem,3.5vw,2.25rem)] font-bold">
            How you&apos;ll learn
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WAYS.map((w) => (
              <li key={w.title} className="rounded-3xl bg-white p-5 ring-1 ring-line/70">
                <span aria-hidden="true" className="grid size-12 place-items-center rounded-2xl bg-lavender text-2xl">
                  {w.icon}
                </span>
                <h3 className="mt-3 font-bold">{w.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink">{w.text}</p>
              </li>
            ))}
            <li className="relative overflow-hidden rounded-3xl bg-hero-lavender p-5">
              <Sparkles />
              <Buggle mood="thinking" size="sm" />
              <h3 className="mt-1 font-bold">Ask Buggle</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink">Stuck on an answer? Buggle explains it in plain words, any time.</p>
            </li>
          </ul>
        </section>

        <section aria-labelledby="free-title" className="mt-10 flex flex-col gap-4 rounded-3xl border-2 border-brand/30 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 id="free-title" className="text-xl font-bold">
              <span aria-hidden="true">🎁</span> What&apos;s free
            </h2>
            <p className="mt-1 max-w-[65ch] leading-relaxed text-ink">
              The Essentials and their certificate, the first chapter of &quot;What is AI&quot;, the forum and Ask Buggle. The other Deep Dive courses are paid: buy one to keep, or get
              all-access.
            </p>
          </div>
          <Link href="/pricing" className={`${outline} shrink-0 self-start sm:self-auto`}>
            See prices
          </Link>
        </section>

        <section aria-labelledby="together-title" className="mt-10">
          <h2 id="together-title" className="text-[clamp(1.6rem,3.5vw,2.25rem)] font-bold">
            You&apos;re not learning alone
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-3">
            {[
              { icon: "💬", title: "The forum", text: "Ask questions and help others. Good answers earn points.", href: "/forum" },
              { icon: "🏅", title: "Points and badges", text: "Earn them as you learn. They're for fun: they never change your results.", href: user ? "/dashboard" : "/leaderboard" },
              { icon: "🏆", title: "The leaderboard", text: "See who's learning most this week. You can hide yourself any time.", href: "/leaderboard" },
            ].map((c) => (
              <li key={c.title}>
                <Link href={c.href} className="flex h-full flex-col rounded-3xl bg-white p-5 ring-1 ring-line/70 hover:ring-brand/50">
                  <span aria-hidden="true" className="text-3xl">
                    {c.icon}
                  </span>
                  <span className="mt-2 font-bold text-navy">{c.title}</span>
                  <span className="mt-1 text-sm leading-relaxed text-ink">{c.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <details className="mt-10 rounded-2xl border border-line bg-white p-5">
          <summary className="cursor-pointer py-2 font-semibold">Read the whole welcome</summary>
          <div className="mt-3 space-y-3 leading-relaxed">
            {welcome.scenes.map((scene) => (
              <p key={scene.id}>
                {welcome.cues
                  .filter((c) => c.start >= scene.start && c.start < scene.end)
                  .map((c) => c.text)
                  .join(" ")}
              </p>
            ))}
          </div>
        </details>
      </main>
      <SiteFooter />
    </>
  );
}
