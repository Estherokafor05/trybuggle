import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Terms of use | Buggle Learn",
  description: "The rules for using Buggle Learn: your account, courses and certificates, payments and refunds, the forum, and our responsibilities.",
};

const CONTACT = "support@bugglelearn.com";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-9 scroll-mt-24">
      <h2 id={id} className="text-2xl font-bold text-ink">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-ink">{children}</div>
    </section>
  );
}
function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1 pl-5">{children}</ul>;
}
const link = "font-semibold text-navy underline underline-offset-4";
const email = <a href={`mailto:${CONTACT}`} className={link}>{CONTACT}</a>;

const CONTENTS = [
  ["about", "About these terms"],
  ["account", "Your account"],
  ["learning", "Courses and certificates"],
  ["paying", "Payments and refunds"],
  ["organisations", "Organisations and gifts"],
  ["community", "The forum and what you post"],
  ["ai", "AI features"],
  ["rules", "Things you must not do"],
  ["ours", "Our content"],
  ["service", "The service and changes"],
  ["liability", "Our responsibility to you"],
  ["ending", "Closing your account"],
  ["law", "Law and contact"],
] as const;

export default function TermsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[760px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <header className="rounded-[2rem] bg-hero-lavender p-6 sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">Beta version</p>
          <h1 className="mt-3 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-[1.08]">Terms of use</h1>
          <p className="mt-3 leading-relaxed text-ink sm:text-lg">
            These are the rules for using Buggle Learn. We&apos;ve kept them as short and plain as we
            can. By creating an account or buying anything, you agree to them.
          </p>
          <p className="mt-3 text-sm text-navy">Last updated: 5 December 2026</p>
        </header>

        <nav aria-labelledby="contents-title" className="mt-8 rounded-[1.5rem] border border-line bg-white p-5 sm:p-6">
          <h2 id="contents-title" className="font-bold text-ink">On this page</h2>
          <ol className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
            {CONTENTS.map(([id, title], i) => (
              <li key={id}>
                <a href={`#${id}`} className="inline-flex min-h-8 items-center text-navy underline-offset-4 hover:underline">
                  {i + 1}. {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <Section id="about" title="1. About these terms">
          <p>
            Buggle Learn is run by Bugle Solutions, Inc., a Delaware corporation, 2261 Market Street,
            San Francisco, CA 94104, United States (&ldquo;we&rdquo;, &ldquo;us&rdquo;). These terms are an
            agreement between you and us.
          </p>
          <p>
            Our <Link href="/privacy" className={link}>privacy policy</Link> explains what we do
            with your information, and the <Link href="/forum/guidelines" className={link}>community guidelines</Link>{" "}
            explain how to take part in the forum. Both form part of these terms.
          </p>
          <p>
            Buggle Learn is in beta. That means we are still testing and improving it, and some
            things may change or not work perfectly.
          </p>
        </Section>

        <Section id="account" title="2. Your account">
          <List>
            <li>You must be 15 or over to create an account.</li>
            <li>Give your real name and an email address you use. Your name appears on your certificates.</li>
            <li>One account is for one person. Don&apos;t share your login or let someone else take your checks for you.</li>
            <li>Keep your password safe. Tell us straight away at {email} if you think someone else has used your account.</li>
            <li>You are responsible for what happens on your account.</li>
          </List>
        </Section>

        <Section id="learning" title="3. Courses and certificates">
          <p>
            The essentials of Buggle Learn are free. Some courses, such as Deep Dive courses, are
            paid. Each course page and the <Link href="/pricing" className={link}>prices page</Link>{" "}
            show what is free and what is paid.
          </p>
          <p>
            A Buggle Learn certificate shows that you completed a course and passed its checks. It
            is a certificate of completion. It is <strong>not</strong> an accredited qualification
            and not proof of professional competence.
          </p>
          <p>
            Each certificate has a public check page, so anyone you share the link with can see it
            is real. We may withdraw a certificate if it was earned by breaking these terms, for
            example by someone else taking the checks.
          </p>
          <p>
            Our lessons are general education. They are not legal, financial, medical or
            professional advice for your situation.
          </p>
        </Section>

        <Section id="paying" title="4. Payments and refunds">
          <List>
            <li>Prices are shown before you pay, in US dollars. Your bank may add its own fees or convert the currency.</li>
            <li>Payments are taken by Stripe. We never see your full card details.</li>
            <li><strong>One course:</strong> you pay once and keep it. You can get a full refund until you start its paid chapters. Ask in Settings, under Purchases.</li>
            <li><strong>All-access:</strong> renews every month or year until you cancel. You can cancel any time and keep access until the end of the period you paid for. We don&apos;t refund part-used periods.</li>
            <li>If a price changes, the new price applies to your next payment, not one you&apos;ve already made. We will tell subscribers before a new price applies to them.</li>
            <li>If something you paid for doesn&apos;t work and we can&apos;t fix it, contact us and we&apos;ll put it right or refund you.</li>
          </List>
          <p>
            Nothing in these terms takes away rights you have under the consumer law where you live.
          </p>
        </Section>

        <Section id="organisations" title="5. Organisations and gifts">
          <List>
            <li>
              <strong>Gifts:</strong> a gift code gives one course to whoever redeems it. It can be
              used once. The buyer can get a refund until the code is used. Codes are not exchangeable for cash.
            </li>
            <li>
              <strong>Organisations:</strong> the person who sets up an organisation is responsible for it, for
              who they invite and for its payments. Course places bought for a team can be refunded
              until any of them is given to someone.
            </li>
            <li>
              Organisation owners and admins can see their members&apos; progress and results in that
              organisation, as our <Link href="/privacy" className={link}>privacy policy</Link> explains.
            </li>
          </List>
        </Section>

        <Section id="community" title="6. The forum and what you post">
          <p>
            What you post in the forum, or send us, stays yours. You give us permission to show it on
            Buggle Learn and to keep it there, so that discussions still make sense, until you or we remove it.
          </p>
          <p>
            Follow the <Link href="/forum/guidelines" className={link}>community guidelines</Link>. We
            may hide or remove posts, or stop someone posting, if they break the guidelines or these terms.
          </p>
        </Section>

        <Section id="ai" title="7. AI features">
          <p>
            Some features, such as Ask AI, use AI to answer questions. AI can be wrong. Check
            anything important before you rely on it, and don&apos;t put private or sensitive
            information into it. Daily limits may apply.
          </p>
        </Section>

        <Section id="rules" title="8. Things you must not do">
          <List>
            <li>Break the law, or use Buggle Learn to harm, harass or deceive anyone.</li>
            <li>Copy, resell or republish our lessons, checks or answers.</li>
            <li>Cheat on checks, or create accounts to get around limits, prices or a ban.</li>
            <li>Try to break into, overload or scrape the site, or get around its security.</li>
            <li>Pretend to be someone else, or pretend to be part of Buggle Learn.</li>
          </List>
        </Section>

        <Section id="ours" title="9. Our content">
          <p>
            The lessons, stories, checks, pictures, the Buggle Learn name and the site itself belong
            to us or to the people who licensed them to us. You may use them for your own learning,
            and share your certificate. Please ask us before using them for anything else.
          </p>
        </Section>

        <Section id="service" title="10. The service and changes">
          <p>
            We work hard to keep Buggle Learn running, but we can&apos;t promise it will always be
            available or free of mistakes. We may update, add or remove lessons and features.
            If we stop offering a paid course you bought, we will give you a refund or a fair replacement.
          </p>
          <p>
            We may update these terms. We&apos;ll change the date at the top and, for important
            changes, tell you on the site or by email before they apply.
          </p>
        </Section>

        <Section id="liability" title="11. Our responsibility to you">
          <p>
            We are responsible for loss or damage you suffer that is a foreseeable result of us
            breaking these terms or not taking reasonable care. We are not responsible for loss
            that wasn&apos;t foreseeable, for business losses, or for decisions you make based on
            what you learn here or on AI answers.
          </p>
          <p>
            As far as the law allows, our total responsibility to you is limited to the amount you
            paid us in the 12 months before the problem. Nothing in these terms limits our
            responsibility where the law doesn&apos;t allow it to be limited.
          </p>
        </Section>

        <Section id="ending" title="12. Closing your account">
          <p>
            You can delete your account at any time from{" "}
            <Link href="/account" className={link}>your account page</Link>. Deleting it removes your
            progress and certificates, and ends any subscription.
          </p>
          <p>
            We may suspend or close an account that seriously or repeatedly breaks these terms. Where
            we can, we&apos;ll tell you why first and give you a chance to put it right.
          </p>
        </Section>

        <Section id="law" title="13. Law and contact">
          <p>
            These terms are governed by the law of the State of Delaware, United States. If you live
            somewhere else, you keep the protections of your local consumer law, and you can bring a
            claim in your local courts.
          </p>
          <p>
            Questions about these terms? Email {email} or use the{" "}
            <Link href="/support" className={link}>help page</Link>. We&apos;d always rather sort
            out a problem with you directly first.
          </p>
        </Section>

        <p className="mt-10">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline underline-offset-4">
            Back to home
          </Link>
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
