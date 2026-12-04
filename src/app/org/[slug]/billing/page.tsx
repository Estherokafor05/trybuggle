import type { Metadata } from "next";
import { buyPlacesAction, checkoutAction, givePlaceAction, portalAction, refundPlacesAction, seatsAction } from "@/app/org/actions";
import { CopyCode } from "@/components/gifts/CopyCode";
import { FormMessage } from "@/components/auth/fields";
import { OrgShell, orgButton, orgCard, orgInput, orgNotices, orgOutline } from "@/components/org/OrgShell";
import { isActive, listPlans, money, planIncludes } from "@/server/organisations";
import { loadOrg } from "@/server/org-page";
import { canTestPurchase, catalogue } from "@/server/deep-dive";
import { MAX_TEAM_PLACES, teamCourses, teamMembers } from "@/server/gifts";
import { canSimulate, MAX_SEATS, stripeConfigured, testMode } from "@/server/payments";
import { learnerPrices, quote } from "@/server/pricing";

export const metadata: Metadata = { title: "Plan and billing | Buggle Learn" };
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ notice?: string; error?: string; checkout?: string; part?: string }> };

const statusText = {
  none: "No plan yet",
  active: "Active",
  past_due: "Payment due: please update your card",
  cancelled: "Cancelled",
  test: "Test plan (no payment taken)",
};

export default async function OrgBillingPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const q = await searchParams;
  const { org, role } = await loadOrg(slug, "/billing", { manage: true });
  const plans = await listPlans({ activeOnly: true });
  const current = plans.find((p) => p.code === org.plan) ?? (await listPlans()).find((p) => p.code === org.plan) ?? null;
  const owner = role === "owner";
  const active = isActive(org);
  const notice =
    q.checkout === "done"
      ? active
        ? "Thank you. Your plan is active."
        : "Thank you. Your payment is being confirmed; this page updates in a moment."
      : q.notice;
  const inPlaces = q.part === "places" || q.checkout === "places";
  const placesNotice =
    q.checkout === "places" ? "Thank you. Your places show here once the payment is confirmed; refresh in a moment if they're not there yet." : q.part === "places" && q.notice ? orgNotices[q.notice] : null;
  const simulate = canSimulate();
  const has = planIncludes(org.plan);
  const [packs, members, courses, prices] = await Promise.all([teamCourses(org.id), teamMembers(org.id), catalogue(null).catch(() => []), learnerPrices()]);
  const placeQuote = prices.course.active ? await quote(prices.course, "org", { org: org.id }) : null;
  const perPlace = placeQuote && !("error" in placeQuote) ? placeQuote : null;
  const canBuyPlaces = courses.length > 0 && (canTestPurchase() || (stripeConfigured() && Boolean(perPlace)));
  return (
    <OrgShell
      org={org}
      role={role}
      current="/billing"
      notice={inPlaces ? undefined : notice}
      error={inPlaces ? undefined : q.checkout === "cancelled" ? "Checkout was cancelled. Nothing was charged." : q.error}
    >
      <section aria-labelledby="current-title" className={orgCard}>
        <h2 id="current-title" className="text-lg font-bold">
          Your plan
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-muted">Plan</dt>
            <dd className="font-semibold">{active && current ? current.name : "None"}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Status</dt>
            <dd className="font-semibold">{statusText[org.status]}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Places</dt>
            <dd className="font-semibold">{org.seats ? `${org.members} used of ${org.seats}` : "None yet"}</dd>
          </div>
        </dl>
        {active && org.periodEnd && (
          <p className="mt-3 text-sm text-muted">
            Paid {org.billingInterval === "month" ? "monthly" : "yearly"}. Renews on {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(new Date(org.periodEnd))}.
          </p>
        )}
        {active && (
          <ul className="mt-4 grid gap-1 text-sm">
            <li>✓ Add members and see their progress</li>
            <li>✓ Your name and logo on members&apos; dashboards</li>
            {has.deepDive && <li>✓ The Deep Dive for every member, when it launches</li>}
            {has.ownCourses && <li>✓ Your own courses: coming with the course builder</li>}
          </ul>
        )}
        {active && owner && (
          <div className="mt-5 grid gap-4 border-t border-line/70 pt-5 sm:grid-cols-2">
            <form action={seatsAction} className="grid gap-2">
              <input type="hidden" name="org" value={org.slug} />
              <label className="grid gap-1 text-sm font-semibold">
                Number of places
                <input name="seats" type="number" min={Math.max(1, org.members)} max={MAX_SEATS} defaultValue={org.seats} required className={orgInput} />
              </label>
              <p className="text-xs text-muted">Adding places charges the difference for the rest of the year. Removing them gives a credit.</p>
              <button type="submit" className={`${orgOutline} justify-self-start`}>
                Change places
              </button>
            </form>
            {org.stripeCustomerId && stripeConfigured() && (
              <form action={portalAction} className="grid content-start gap-2">
                <input type="hidden" name="org" value={org.slug} />
                <p className="text-sm font-semibold">Card, invoices and cancelling</p>
                <p className="text-xs text-muted">Opens Stripe&apos;s secure billing page.</p>
                <button type="submit" className={`${orgOutline} justify-self-start`}>
                  Manage billing
                </button>
              </form>
            )}
          </div>
        )}
        {!owner && <p className="mt-4 text-sm text-muted">Only the owner can choose or change the plan.</p>}
      </section>

      {owner && !active && (
        <section aria-labelledby="choose-title" className="mt-6">
          <h2 id="choose-title" className="text-2xl font-bold">
            Choose a plan
          </h2>
          {simulate && (
            <p className="mt-2 rounded-2xl bg-peach p-4 text-sm leading-relaxed">
              <b>Test site:</b> payments aren&apos;t set up here, so choosing a plan switches it on without paying.
            </p>
          )}
          {stripeConfigured() && testMode() && (
            <p className="mt-2 rounded-2xl bg-peach p-4 text-sm leading-relaxed">
              <b>Stripe test mode:</b> use card 4242 4242 4242 4242, any future date and any 3 digits. No real money is taken.
            </p>
          )}
          {plans.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-white p-5 text-muted ring-1 ring-line/70">Plans and prices are being finalised. Please check back soon.</p>
          ) : (
            <form action={checkoutAction} className="mt-4 grid gap-5">
              <input type="hidden" name="org" value={org.slug} />
              <fieldset>
                <legend className="sr-only">Plan</legend>
                <div className="grid gap-3 md:grid-cols-3">
                  {plans.map((p, i) => (
                    <label key={p.code} className="flex cursor-pointer flex-col gap-2 rounded-3xl border-2 border-line bg-white p-5 has-[:checked]:border-brand has-[:checked]:bg-lavender">
                      <span className="flex items-center gap-2 font-bold">
                        <input type="radio" name="plan" value={p.code} required defaultChecked={i === 0} className="size-4 accent-brand" />
                        {p.name}
                      </span>
                      <span className="font-display text-2xl font-bold">
                        {money(p.pricePerSeatYear, p.currency)} <span className="font-sans text-sm font-semibold text-navy">per learner, per year</span>
                      </span>
                      {p.pricePerSeatMonth > 0 && (
                        <span className="text-sm font-semibold text-navy">or {money(p.pricePerSeatMonth, p.currency)} per learner, per month</span>
                      )}
                      <span className="text-sm leading-relaxed text-ink/85">{p.description}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {plans.some((p) => p.pricePerSeatMonth > 0) && (
                <fieldset className="grid gap-2">
                  <legend className="font-semibold">Pay</legend>
                  <label className="flex min-h-11 items-center gap-2">
                    <input type="radio" name="interval" value="year" defaultChecked className="size-5 accent-brand" /> Yearly
                  </label>
                  <label className="flex min-h-11 items-center gap-2">
                    <input type="radio" name="interval" value="month" className="size-5 accent-brand" /> Monthly (plans with a monthly price)
                  </label>
                </fieldset>
              )}
              <label className="grid max-w-xs gap-1 font-semibold">
                Discount code <span className="text-sm font-normal text-muted">(optional)</span>
                <input name="code" maxLength={30} autoComplete="off" className={`${orgInput} uppercase`} />
              </label>
              <label className="grid max-w-xs gap-1 font-semibold">
                Number of places
                <input name="seats" type="number" min={Math.max(1, org.members)} max={MAX_SEATS} defaultValue={Math.max(5, org.members)} required className={orgInput} />
                <span className="text-sm font-normal text-muted">One place per learner, including you if you&apos;ll learn too.</span>
              </label>
              <button type="submit" className={`${orgButton} justify-self-start`}>
                {simulate ? "Switch on test plan" : "Continue to secure payment"}
              </button>
            </form>
          )}
        </section>
      )}

      <section id="team-courses" aria-labelledby="team-title" className={`${orgCard} mt-6 scroll-mt-24`}>
        <h2 id="team-title" className="text-lg font-bold">
          🎁 Courses for your team
        </h2>
        <p className="mt-1 leading-relaxed text-ink">
          Buy places on a Deep Dive course for colleagues, with or without a plan. Each place is theirs to keep for good, with the course certificate. Give a place
          to a member here, or send a colleague a gift code to type in at /gift.
        </p>
        {placesNotice && <FormMessage tone="success">{placesNotice}</FormMessage>}
        {q.part === "places" && (q.error || q.checkout === "cancelled") && (
          <FormMessage tone="error">{q.error ?? "Checkout was cancelled. Nothing was charged."}</FormMessage>
        )}
        {packs.length > 0 && (
          <ul className="mt-4 grid gap-3">
            {packs.map((p) => (
              <li key={p.id} className="grid gap-3 rounded-2xl bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold">
                    {p.title}
                    {p.test && <span className="ml-2 rounded-full bg-peach px-2 py-0.5 text-xs font-semibold">Test</span>}
                  </p>
                  <span className="text-sm font-semibold text-navy">
                    {p.status === "refunded" ? "Refunded" : `${p.given.length} of ${p.places} ${p.places === 1 ? "place" : "places"} given`}
                  </span>
                </div>
                {p.status === "paid" && p.ready.length > 0 && members.every((m) => p.haveIt.includes(m.id)) && (
                  <p className="text-sm text-ink">Everyone in your organisation already has this course. Send a code to a colleague instead.</p>
                )}
                {p.status === "paid" && p.ready.length > 0 && members.some((m) => !p.haveIt.includes(m.id)) && (
                  <form action={givePlaceAction} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <input type="hidden" name="org" value={org.slug} />
                    <input type="hidden" name="pack" value={p.id} />
                    <label className="grid flex-1 gap-1 text-sm font-semibold sm:max-w-sm">
                      Give a place to
                      <select name="member" required className={orgInput}>
                        {members.filter((m) => !p.haveIt.includes(m.id)).map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name === m.email ? m.email : `${m.name} (${m.email})`}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="submit" className={`${orgButton} self-start sm:self-auto`}>
                      Give place<span className="sr-only">: {p.title}</span>
                    </button>
                  </form>
                )}
                {p.status === "paid" && p.ready.length > 0 && (
                  <details className="rounded-xl bg-white p-3 ring-1 ring-line/70">
                    <summary className="cursor-pointer text-sm font-semibold text-navy">
                      Send a code instead ({p.ready.length} not given yet)
                    </summary>
                    <p className="mt-2 text-sm text-muted">Each code works once. Keep them private, like gift cards.</p>
                    <ul className="mt-2 grid gap-2">
                      {p.ready.map((g) => (
                        <li key={g.id}>
                          <CopyCode code={g.code} label={`Code for a place on ${p.title}`} />
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {p.given.length > 0 && (
                  <ul className="grid gap-1 text-sm text-ink">
                    {p.given.map((g) => (
                      <li key={g.id}>
                        ✓ {g.to}, {new Date(g.at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </li>
                    ))}
                  </ul>
                )}
                {owner && p.refundable && (
                  <form action={refundPlacesAction}>
                    <input type="hidden" name="org" value={org.slug} />
                    <input type="hidden" name="pack" value={p.id} />
                    <button type="submit" className={orgOutline}>
                      Refund these places<span className="sr-only">: {p.title}</span>
                    </button>
                    <span className="ml-2 text-xs text-muted">Possible until a place is given or a code is used.</span>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {owner && canBuyPlaces ? (
          <form action={buyPlacesAction} className="mt-5 grid gap-4 border-t border-line/70 pt-5">
            <input type="hidden" name="org" value={org.slug} />
            {canTestPurchase() && (
              <p className="rounded-2xl bg-peach p-4 text-sm leading-relaxed">
                <b>Test site:</b> payments aren&apos;t set up here, so places are made without paying.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="grid content-start gap-1 text-sm font-semibold sm:col-span-2">
                Course
                <select name="course" required className={orgInput}>
                  {courses.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.title}
                      {c.isFoundation ? " (start here)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid content-start gap-1 text-sm font-semibold">
                Number of places
                <input name="places" type="number" min={1} max={MAX_TEAM_PLACES} defaultValue={Math.max(1, Math.min(members.length, MAX_TEAM_PLACES))} required className={orgInput} />
              </label>
            </div>
            <label className="grid max-w-xs gap-1 text-sm font-semibold">
              Discount code <span className="font-normal text-muted">(optional)</span>
              <input name="code" maxLength={30} autoComplete="off" className={`${orgInput} uppercase`} />
            </label>
            {perPlace && (
              <p className="text-sm text-ink">
                {perPlace.percent > 0 && <span className="mr-1.5 line-through">{money(perPlace.base, perPlace.currency)}</span>}
                <b>{money(perPlace.total, perPlace.currency)}</b> per place, paid once
                {perPlace.percent > 0 ? ` (${perPlace.percent}% off: ${perPlace.reason === "launch" ? "launch offer" : perPlace.reason})` : ""}. Shown in your own currency at checkout.
              </p>
            )}
            <button type="submit" className={`${orgButton} justify-self-start`}>
              {canTestPurchase() ? "Make test places (no payment)" : "Continue to secure payment"}
            </button>
            <p className="text-xs text-muted">Courses that come after &quot;What is AI&quot; open once a colleague has finished it, so you may want places on that first.</p>
          </form>
        ) : owner ? (
          <p className="mt-4 rounded-2xl bg-canvas p-4 text-sm text-ink">Buying places opens when the Deep Dive courses are on sale. 🚀</p>
        ) : (
          <p className="mt-4 text-sm text-muted">Only the owner can buy places. You can give places that have been bought.</p>
        )}
      </section>
    </OrgShell>
  );
}
