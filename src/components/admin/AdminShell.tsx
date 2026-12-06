// The frame for every admin page: the sidebar, top bar and the shared pieces
// (page heading, notices, the sign-in card). "Admin" shows beside the logo so
// it's never mistaken for the learner site.
import type { ReactNode } from "react";
import { adminSignOutAction } from "@/app/admin/actions";
import { currentAdmin } from "@/admin-auth";
import { db } from "@/server/database";
import { AdminFrame, type NavGroup } from "./AdminFrame";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-navy">
      <svg aria-hidden="true" viewBox="0 0 36 36" className="size-8 shrink-0">
        <rect width="36" height="36" rx="12" fill="#17243c" />
        <path d="M8 11.5c3.8-.9 6.8 0 10 2.1v12c-3.2-2.1-6.2-3-10-2.1v-12Z" fill="#d5c9f7" />
        <path d="M28 11.5c-3.8-.9-6.8 0-10 2.1v12c3.2-2.1 6.2-3 10-2.1v-12Z" fill="#f6a0d6" />
        <path d="M18 13.6v12" stroke="#17243c" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      Buggle Learn
      <span className="rounded-full bg-navy px-2.5 py-1 font-sans text-xs font-semibold text-white">Admin</span>
    </span>
  );
}

/** Counts shown beside menu items. Never stops a page from loading. */
async function navCounts() {
  try {
    const [row] = await db()`SELECT
        (SELECT count(*) FROM support_tickets WHERE status = 'open')::int AS support,
        (SELECT count(*) FROM forum_reports WHERE resolved_at IS NULL)::int AS reports`;
    return { support: row.support as number, reports: row.reports as number };
  } catch {
    return { support: 0, reports: 0 };
  }
}

export async function AdminShell({ current, email, children }: { current?: string; email?: string; children: ReactNode }) {
  const [admin, counts] = await Promise.all([currentAdmin().catch(() => null), navCounts()]);
  const groups: NavGroup[] = [
    {
      items: [
        { href: "/admin", label: "Overview", icon: "overview" },
        { href: "/admin/report", label: "How we're doing", icon: "report" },
        { href: "/admin/support", label: "Support", icon: "support", count: counts.support, countLabel: "need a reply" },
        { href: "/admin/activity", label: "Activity", icon: "activity" },
      ],
    },
    {
      title: "People",
      items: [
        { href: "/admin/learners", label: "Learners", icon: "learners" },
        { href: "/admin/organisations", label: "Organisations", icon: "organisations" },
        { href: "/admin/team", label: "Team", icon: "team" },
      ],
    },
    {
      title: "Learning",
      items: [
        { href: "/admin/course", label: "Essentials course", icon: "course" },
        { href: "/admin/builder", label: "Builder", icon: "builder" },
        { href: "/admin/certificates", label: "Certificates", icon: "certificates" },
        { href: "/admin/feedback", label: "Lesson feedback", icon: "feedback" },
        { href: "/admin/forum", label: "Forum", icon: "forum", count: counts.reports, countLabel: "open reports" },
      ],
    },
    {
      title: "Money",
      items: [
        { href: "/admin/pricing", label: "Pricing", icon: "pricing" },
        { href: "/admin/payments", label: "Payments", icon: "payments" },
      ],
    },
  ];
  const user = { name: admin?.user.name || email || "Admin", email: admin?.user.email ?? email ?? "" };
  return (
    <AdminFrame groups={groups} current={current} user={user} supportOpen={counts.support} signOut={adminSignOutAction}>
      {children}
    </AdminFrame>
  );
}

/** Page title block used across admin pages. */
export function AdminHeading({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-full">
        <h1 className="break-words text-[clamp(1.8rem,3.5vw,2.5rem)] font-bold leading-tight">{title}</h1>
        {intro && <p className="mt-2 max-w-[70ch] leading-relaxed text-muted">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

/** A notice or error from the address bar, after an action. */
export function AdminNotice({ notice, error }: { notice?: string | null; error?: string | null }) {
  if (!notice && !error) return null;
  return (
    <p
      role={error ? "alert" : "status"}
      className={`mb-6 rounded-2xl p-4 text-sm leading-relaxed text-ink ${error ? "bg-peach" : "bg-mint"}`}
    >
      {error ?? notice}
    </p>
  );
}

/** A centred card for admin sign-in and set-up pages. */
export function AdminCard({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="border-b border-line/70 bg-canvas/95">
        <div className="mx-auto flex max-w-[1232px] items-center px-4 py-3 sm:px-7">
          <span className="inline-flex min-h-11 items-center">
            <Logo />
          </span>
        </div>
      </header>
      <main className="mx-auto flex min-h-[70vh] max-w-[560px] items-center px-4 py-10 sm:px-6 sm:py-14">
        <section className="w-full rounded-3xl border border-line bg-white p-7 shadow-sm sm:p-10">
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-teal">Admin area</p>
          <h1 className="mt-3 text-3xl font-bold">{title}</h1>
          {intro && <div className="mt-3 leading-relaxed text-muted">{intro}</div>}
          {children}
        </section>
      </main>
    </>
  );
}
