import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentSession } from "@/auth";
import { Dashboard } from "@/components/playbook/Dashboard";
import { PlaybookProvider } from "@/components/playbook/PlaybookProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { BASE, meta, ui } from "@/content/career-playbook";
import { completedSteps } from "@/server/playbook";

export const metadata: Metadata = { title: `${ui.dashboard} | ${meta.title}`, robots: { index: false } };

// The dashboard opens after Step 1; until then, Step 1 is the place to be.
export default async function PlaybookDashboard() {
  const session = await currentSession();
  if (!session?.user?.id) redirect(`/sign-in?callbackUrl=${encodeURIComponent(`${BASE}/dashboard`)}`);
  const completed = await completedSteps(session.user.id).catch(() => null);
  if (completed && !completed.includes(1)) redirect(`${BASE}/step/1`);
  return (
    <>
      <SiteHeader />
      <main className="ph-mask mx-auto max-w-[860px] px-4 pb-12 pt-6 sm:px-6 sm:pt-10">
        <PlaybookProvider user={session.user.id} accountName={session.user.name ?? ""} completed={completed ?? []}>
          <Dashboard />
        </PlaybookProvider>
      </main>
      <SiteFooter />
    </>
  );
}
