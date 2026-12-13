import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentSession } from "@/auth";
import { MilestoneBar } from "@/components/playbook/MilestoneBar";
import { PlaybookProvider } from "@/components/playbook/PlaybookProvider";
import { StepScreen } from "@/components/playbook/StepScreen";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BASE, fill, meta, steps, ui } from "@/content/career-playbook";
import { isOpen, nextStep } from "@/lib/playbook/rules";
import { completedSteps } from "@/server/playbook";

type Props = { params: Promise<{ n: string }> };

const stepNumber = (raw: string) => (/^[1-9]$/.test(raw) ? Number(raw) : 0);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = stepNumber((await params).n);
  return { title: n ? `${fill(ui.stepOf, { n })}: ${steps[n - 1].title} | ${meta.title}` : meta.title, robots: { index: false } };
}

export default async function PlaybookStep({ params }: Props) {
  const n = stepNumber((await params).n);
  if (!n) notFound();
  const here = `${BASE}/step/${n}`;
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(here)}`);
  const completed = await completedSteps(session.user.id).catch(() => []);
  return (
    <>
      <SiteHeader />
      {/* ph-mask: analytics recordings never show playbook answers. */}
      <main className="ph-mask mx-auto max-w-[860px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        {isOpen(n, completed) ? (
          <PlaybookProvider user={session.user.id} accountName={session.user.name ?? ""} completed={completed}>
            <StepScreen n={n} />
          </PlaybookProvider>
        ) : (
          <div className="space-y-6">
            <MilestoneBar completed={completed} current={n} />
            <h1 className="font-display text-3xl font-bold text-ink">{steps[n - 1].title}</h1>
            <p className="rounded-3xl border border-line bg-white p-5 text-ink">
              {fill(ui.lockedText, { n: n - 1 })}{" "}
              <Link href={`${BASE}/step/${nextStep(completed) ?? 1}`} className="font-semibold text-navy underline underline-offset-4">
                {fill(ui.goTo, { next: nextStep(completed) ?? 1 })}
              </Link>
            </p>
          </div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
