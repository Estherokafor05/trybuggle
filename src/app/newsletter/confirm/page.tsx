// The link in a visitor's confirmation email lands here. Confirming takes a
// button press (not just opening the link), because email security scanners
// open links on their own and would otherwise subscribe people who never asked.
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { confirmVisitor } from "@/server/newsletter";
import { track } from "@/server/activity";

export const metadata: Metadata = { title: "Newsletter | Buggle Learn", robots: { index: false, follow: false } };

async function confirmAction(formData: FormData) {
  "use server";
  const token = String(formData.get("t") ?? "");
  const result = await confirmVisitor(token);
  if (result === "subscribed") {
    await track("newsletter.subscribed", { details: { source: "visitor" } });
    redirect("/newsletter/confirm?done=1");
  }
  redirect(`/newsletter/confirm?${result === "expired" ? "expired" : "bad"}=1`);
}

export default async function NewsletterConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string; done?: string; bad?: string; expired?: string }>;
}) {
  const { t, done, bad, expired } = await searchParams;
  const link = "font-semibold text-navy underline underline-offset-4";
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-[640px] px-4 py-10 sm:px-6 sm:py-14">
        <section className="rounded-[2rem] bg-hero-lavender p-6 sm:p-9">
          {done ? (
            <>
              <h1 className="text-3xl font-bold">You&apos;re subscribed</h1>
              <p className="mt-3 leading-relaxed text-ink">
                The next edition comes to your inbox: one real AI story and one habit to stay safe, every two weeks. Every email has a link to
                stop.
              </p>
              <p className="mt-5">
                <Link href="/curriculum" className={link}>
                  Start a free lesson while you wait
                </Link>
              </p>
            </>
          ) : expired ? (
            <>
              <h1 className="text-3xl font-bold">This link has expired</h1>
              <p className="mt-3 leading-relaxed text-ink">
                Confirmation links work for 7 days. Enter your email again in the newsletter box at the bottom of any page, and we&apos;ll send a
                new one.
              </p>
            </>
          ) : t && !bad ? (
            <>
              <h1 className="text-3xl font-bold">Confirm your newsletter</h1>
              <p className="mt-3 leading-relaxed text-ink">
                One short email every two weeks: a real AI story, what would have caught it, and one habit to try. You can stop any time.
              </p>
              <form action={confirmAction} className="mt-6">
                <input type="hidden" name="t" value={t} />
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center rounded-full bg-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
                >
                  Yes, send me the newsletter
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold">This link isn&apos;t working</h1>
              <p className="mt-3 leading-relaxed text-ink">
                It may have been copied only partly, or already used. Enter your email in the newsletter box at the bottom of any page to get a
                new one.
              </p>
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
