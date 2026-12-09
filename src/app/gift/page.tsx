import type { Metadata } from "next";
import Link from "next/link";
import { currentSession } from "@/auth";
import { buyGiftAction, redeemGiftAction, refundGiftAction } from "@/app/actions/gifts";
import { FormMessage } from "@/components/auth/fields";
import { BuggleSays } from "@/components/Buggle";
import { CopyCode } from "@/components/gifts/CopyCode";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Sparkles } from "@/components/Sparkles";
import { canTestPurchase, catalogue } from "@/server/deep-dive";
import { giftBatches, MAX_GIFT_CODES, myGifts } from "@/server/gifts";
import { buyOptions } from "@/server/learner-payments";
import { stripeConfigured, testMode } from "@/server/payments";
import { money, type Quote } from "@/server/pricing";
import { siteOrigin } from "@/server/site";

export const metadata: Metadata = {
  title: "Gifts | Buggle Learn",
  description: "Give a Deep Dive course, or a month or a year of all-access, as a gift, or buy codes for a whole team or class. Or use a gift code someone sent you.",
};
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ notice?: string; error?: string; part?: string; until?: string; course?: string; checkout?: string }> };

const NOTICES: Record<string, string> = {
  "gift-ready": "Your gift is ready. Copy its code below and send it to your friend.",
  "gifts-ready": "Your gift codes are ready. Copy them below, or download them all as a spreadsheet, and send one to each person.",
  "gift-refunded": "Refunded. The refunded gift codes no longer work.",
};

const primary = "inline-flex min-h-11 items-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep";
const outline = "inline-flex min-h-11 items-center rounded-full border border-line bg-white px-5 text-sm font-semibold text-navy hover:bg-lavender";
const input = "min-h-11 w-full rounded-xl border-2 border-navy/30 bg-white px-3 py-2 text-base text-ink";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function Amount({ q }: { q: Quote }) {
  return (
    <span className="text-sm">
      {q.percent > 0 && <span className="mr-1.5 text-ink line-through">{money(q.base, q.currency)}</span>}
      <span className="font-bold text-navy">{money(q.total, q.currency)}</span>
      {q.percent > 0 && <span className="ml-1.5 rounded-full bg-mint px-2 py-0.5 text-xs font-semibold text-navy">{q.percent}% off</span>}
    </span>
  );
}

export default async function GiftPage({ searchParams }: Props) {
  const q = await searchParams;
  const session = await currentSession();
  const user = session?.user?.id ?? null;
  const [courses, options, gifts] = await Promise.all([
    catalogue(null).catch(() => []),
    buyOptions(user).catch(() => ({ course: null, month: null, year: null })),
    user ? myGifts(user).catch(() => []) : Promise.resolve([]),
  ]);
  const address = `${new URL(await siteOrigin().catch(() => "https://example.com")).host}/gift`;
  const testing = canTestPurchase();
  const live = stripeConfigured();
  const canBuy = testing || (live && Boolean(options.course || options.month || options.year));
  const showCourse = courses.length > 0 && (testing || options.course);
  const error = (part: string) => (q.error && q.part === part ? <FormMessage tone="error">{q.error}</FormMessage> : null);
  const giftsNotice =
    q.checkout === "done"
      ? gifts.length
        ? "Thank you. Your gift is ready below."
        : "Thank you. Your payment is being confirmed; refresh this page in a moment to see your gift code."
      : q.notice && NOTICES[q.notice];
  const batches = giftBatches(gifts);
  const until = q.notice === "all-access-redeemed" && q.until && /^\d{4}-\d{2}-\d{2}$/.test(q.until) ? q.until : null;
  const signIn = (part: string) => `/sign-in?callbackUrl=${encodeURIComponent(`/gift#${part}`)}`;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[1080px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <header className="relative overflow-hidden rounded-[2rem] bg-hero-lavender p-6 sm:p-10">
          <Sparkles />
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">🎁 Gifts</p>
          <h1 className="mt-2 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-tight">Give someone a head start with AI</h1>
          <p className="mt-3 max-w-[60ch] leading-relaxed text-ink">
            Give a Deep Dive course to keep for good, or a month or a year of all-access. You get a gift code to send. They type it in here, and it&apos;s theirs.
            Buying for a team, staff or a class? Get a code for each person in one payment.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="#buy" className={primary}>
              Buy a gift
            </a>
            <a href="#redeem" className={outline}>
              I have a gift code
            </a>
          </div>
        </header>

        <ol className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { n: "1", title: "Choose a gift", text: "A course to keep for good, or all-access for a month or a year. One code, or one for each person." },
            { n: "2", title: "Send the code", text: `You get a gift code. Send it to them with the address ${address}.` },
            { n: "3", title: "They type it in", text: "They log in or sign up for free, type the code here, and start learning." },
          ].map((s) => (
            <li key={s.n} className="flex gap-3 rounded-3xl bg-white p-5 ring-1 ring-line/70">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-lavender font-display font-bold text-navy">
                {s.n}
              </span>
              <span>
                <span className="block font-bold">{s.title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-ink">{s.text}</span>
              </span>
            </li>
          ))}
        </ol>

        <section id="redeem" aria-labelledby="redeem-title" className="mt-8 scroll-mt-24 rounded-3xl bg-mint p-5 sm:p-6">
          <h2 id="redeem-title" className="text-xl font-bold">
            Got a gift code?
          </h2>
          <p className="mt-1 leading-relaxed text-ink">Type it in to open your gift. It works once, for the account you&apos;re logged in with.</p>
          {error("redeem")}
          {until && (
            <div className="mt-4">
              <BuggleSays mood="cheer">
                <b>All-access is yours until {day(until)}.</b> Every Deep Dive course is open.{" "}
                <Link href="/deep-dive" className="font-semibold text-navy underline underline-offset-4">
                  Go to the Deep Dive
                </Link>
              </BuggleSays>
            </div>
          )}
          {user ? (
            <form action={redeemGiftAction} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="grid flex-1 gap-1 text-sm font-semibold sm:max-w-sm">
                Gift code
                <input name="code" required autoComplete="off" spellCheck={false} placeholder="ABCD-EFGH-JKMN-PQRS" maxLength={24} className={`${input} font-mono uppercase`} />
              </label>
              <button type="submit" className={`${primary} self-start sm:self-auto`}>
                Open my gift
              </button>
            </form>
          ) : (
            <Link href={signIn("redeem")} className={`${primary} mt-4`}>
              Log in to use your code
            </Link>
          )}
          <p className="mt-3 text-sm text-muted">New to Buggle Learn? Signing up is free. Some courses open after the Essentials, or after &quot;What is AI&quot;: your gift waits for you.</p>
        </section>

        <section id="buy" aria-labelledby="buy-title" className="mt-8 scroll-mt-24 rounded-3xl border-2 border-brand/40 bg-white p-5 sm:p-6">
          <h2 id="buy-title" className="text-xl font-bold">
            Buy a gift
          </h2>
          {error("buy")}
          {q.checkout === "cancelled" && <FormMessage tone="error">Checkout was cancelled. Nothing was charged.</FormMessage>}
          {!canBuy ? (
            <p className="mt-3 rounded-2xl bg-canvas p-4 text-sm text-ink">Gifts open when buying opens. 🚀</p>
          ) : !user ? (
            <>
              <p className="mt-1 leading-relaxed text-ink">Log in to buy a gift. Your gift codes are kept in your account.</p>
              <Link href={signIn("buy")} className={`${primary} mt-4`}>
                Log in to buy a gift
              </Link>
            </>
          ) : (
            <form action={buyGiftAction} className="mt-4 grid gap-5">
              {testing && (
                <p className="rounded-2xl bg-peach p-4 text-sm leading-relaxed">
                  <b>Test site:</b> payments aren&apos;t set up here, so the gift is made without paying.
                </p>
              )}
              {live && testMode() && (
                <p className="rounded-2xl bg-peach p-4 text-sm leading-relaxed">
                  <b>Stripe test mode:</b> use card 4242 4242 4242 4242, any future date and any 3 digits. No real money is taken.
                </p>
              )}
              <fieldset className="grid gap-3">
                <legend className="mb-2 font-semibold">What would you like to give?</legend>
                {showCourse && (
                  <label className="grid cursor-pointer gap-2 rounded-2xl border-2 border-line p-4 has-[:checked]:border-brand has-[:checked]:bg-lavender">
                    <span className="flex flex-wrap items-center gap-2 font-bold text-navy">
                      <input type="radio" name="what" value="course" required defaultChecked className="size-5 accent-brand" />
                      A course, to keep for good
                      {options.course && <Amount q={options.course} />}
                    </span>
                    <select name="course" aria-label="Which course" defaultValue={q.course ?? courses[0]?.slug} className={`${input} sm:max-w-md`}>
                      {courses.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.title}
                          {c.isFoundation ? " (start here)" : ""}
                        </option>
                      ))}
                    </select>
                    <span className="text-sm text-ink">Every chapter and its certificate.</span>
                  </label>
                )}
                {(testing || options.month) && (
                  <label className="flex cursor-pointer flex-wrap items-center gap-2 rounded-2xl border-2 border-line p-4 font-bold text-navy has-[:checked]:border-brand has-[:checked]:bg-lavender">
                    <input type="radio" name="what" value="all_month" required defaultChecked={!showCourse} className="size-5 accent-brand" />
                    All-access for 1 month
                    {options.month && <Amount q={options.month} />}
                    <span className="w-full text-sm font-normal text-ink">Every Deep Dive course for a month. Paid once: it doesn&apos;t renew.</span>
                  </label>
                )}
                {(testing || options.year) && (
                  <label className="flex cursor-pointer flex-wrap items-center gap-2 rounded-2xl border-2 border-line p-4 font-bold text-navy has-[:checked]:border-brand has-[:checked]:bg-lavender">
                    <input type="radio" name="what" value="all_year" required defaultChecked={!showCourse && !(testing || options.month)} className="size-5 accent-brand" />
                    All-access for 1 year
                    {options.year && <Amount q={options.year} />}
                    <span className="w-full text-sm font-normal text-ink">Every Deep Dive course for a year. Paid once: it doesn&apos;t renew.</span>
                  </label>
                )}
              </fieldset>
              <label className="grid gap-1 text-sm font-semibold">
                How many gift codes?
                <span id="count-hint" className="font-normal text-muted">
                  One for a friend. For a team, staff or a class, choose how many people: you get one code for each, up to {MAX_GIFT_CODES}.
                </span>
                <input
                  name="count"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_GIFT_CODES}
                  step={1}
                  defaultValue={1}
                  required
                  aria-describedby="count-hint"
                  className={`${input} sm:max-w-[10rem]`}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid content-start gap-1 text-sm font-semibold">
                  Who is it for? <span className="font-normal text-muted">(optional, just for you to remember, like a name or &quot;Sales team&quot;)</span>
                  <input name="forName" maxLength={60} autoComplete="off" className={input} />
                </label>
                <label className="grid content-start gap-1 text-sm font-semibold">
                  Discount code <span className="font-normal text-muted">(optional)</span>
                  <input name="code" maxLength={30} autoComplete="off" className={`${input} uppercase`} />
                </label>
              </div>
              <label className="grid gap-1 text-sm font-semibold">
                A short message <span className="font-normal text-muted">(optional, up to 300 characters, kept with the code)</span>
                <textarea name="message" maxLength={300} rows={3} className={`${input} py-2`} />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" className={primary}>
                  {testing ? "Make a test gift (no payment)" : "Continue to secure payment"}
                </button>
                <p className="text-sm text-muted">The price is per code. You&apos;ll see the total in your own currency at checkout.</p>
              </div>
              <p className="text-sm text-muted">A gift can be refunded until its code is used. Codes bought together are refunded together, until one of them is used.</p>
            </form>
          )}
        </section>

        {user && (
          <section id="your-gifts" aria-labelledby="gifts-title" className="mt-8 scroll-mt-24">
            <h2 id="gifts-title" className="text-xl font-bold">
              Your gifts
            </h2>
            {giftsNotice && <FormMessage tone="success">{giftsNotice}</FormMessage>}
            {error("your-gifts")}
            {batches.length ? (
              <ul className="mt-4 grid gap-3">
                {batches.map((b) => {
                  const g = b.codes[0];
                  const allRefunded = b.codes.every((c) => c.status === "refunded");
                  return (
                    <li key={b.key} className="grid gap-2 rounded-3xl bg-white p-5 ring-1 ring-line/70">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold">
                          🎁 {b.batch ? `${b.codes.length} × ${b.title}` : b.title}
                          {b.forName && <span className="font-normal text-muted"> for {b.forName}</span>}
                        </p>
                        {b.batch ? (
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${allRefunded ? "bg-canvas text-muted" : "bg-lavender text-navy"}`}>
                            {allRefunded ? "Refunded" : `${b.used} of ${b.codes.length} used`}
                          </span>
                        ) : (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${g.status === "ready" ? "bg-lavender text-navy" : g.status === "claimed" ? "bg-mint text-navy" : "bg-canvas text-muted"}`}
                          >
                            {g.status === "ready" ? "Not used yet" : g.status === "claimed" ? `Used on ${day(g.claimedAt!)}` : "Refunded"}
                          </span>
                        )}
                      </div>
                      {!b.batch && g.status === "ready" && <CopyCode code={g.code} />}
                      {b.batch && b.purchaseId && !allRefunded && (
                        <>
                          <a href={`/gift/codes/${b.purchaseId}`} download className={`${outline} justify-self-start`}>
                            Download all codes (spreadsheet)
                          </a>
                          <details className="rounded-2xl bg-canvas p-3">
                            <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold text-navy">Show the codes</summary>
                            <ul className="mt-2 grid gap-2">
                              {b.codes.map((c) => (
                                <li key={c.id} className="flex flex-wrap items-center gap-2 text-sm">
                                  {c.status === "ready" ? <CopyCode code={c.code} /> : <span className="font-mono text-muted line-through">{c.code}</span>}
                                  {c.status === "claimed" && <span className="text-muted">Used on {day(c.claimedAt!)}</span>}
                                </li>
                              ))}
                            </ul>
                          </details>
                        </>
                      )}
                      {b.message && <p className="text-sm italic text-ink">&ldquo;{b.message}&rdquo;</p>}
                      <p className="text-xs text-muted">Bought {day(b.at)}</p>
                      {b.refundable && b.purchaseId && (
                        <form action={refundGiftAction}>
                          <input type="hidden" name="purchase" value={b.purchaseId} />
                          <button type="submit" className={outline}>
                            {b.batch ? `Refund all ${b.codes.length} codes` : "Refund this gift"}
                            <span className="sr-only">: {b.title}</span>
                          </button>
                        </form>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted">Gifts you buy show here, with their codes.</p>
            )}
            {gifts.some((g) => g.status === "ready") && (
              <p className="mt-3 text-sm text-muted">
                Keep codes private, like a gift card: anyone with a code can use it. Send it with the address <b>{address}</b>.
              </p>
            )}
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
