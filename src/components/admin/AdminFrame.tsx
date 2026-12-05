"use client";
// The admin layout: a sidebar of grouped links on the left (a slide-out menu
// on phones), a top bar with search, the light/dark switch and support, and
// the page on the right.
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ThemeButton } from "@/components/theme/ThemeControls";
import { initials, toneFor } from "@/lib/people";
import { ComputerNotice } from "@/components/ComputerNotice";
import { Icon, type IconName } from "./icons";

export type NavGroup = { title?: string; items: { href: string; label: string; icon: IconName; count?: number; countLabel?: string }[] };

function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" className="size-9 shrink-0">
      <rect width="36" height="36" rx="12" fill="#17243c" />
      <path d="M8 11.5c3.8-.9 6.8 0 10 2.1v12c-3.2-2.1-6.2-3-10-2.1v-12Z" fill="#d5c9f7" />
      <path d="M28 11.5c-3.8-.9-6.8 0-10 2.1v12c3.2-2.1 6.2-3 10-2.1v-12Z" fill="#f6a0d6" />
      <path d="M18 13.6v12" stroke="#17243c" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function Sidebar({
  groups,
  current,
  user,
  signOut,
  onNavigate,
}: {
  groups: NavGroup[];
  current?: string;
  user: { name: string; email: string };
  signOut: () => Promise<void>;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <Link href="/admin" onClick={onNavigate} className="flex min-h-16 items-center gap-2.5 px-5">
        <Mark />
        <span className="font-display text-lg font-bold leading-tight text-navy">
          Buggle Learn
          <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-brand">Admin</span>
        </span>
      </Link>
      <nav aria-label="Admin menu" className="mt-2 flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group, gi) => (
          <div key={group.title ?? gi} className={gi ? "mt-5" : ""}>
            {group.title && <p className="px-3 pb-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">{group.title}</p>}
            <ul className="grid gap-0.5">
              {group.items.map((item) => {
                const active = current === item.href;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[0.95rem] font-medium transition-colors ${
                        active ? "bg-navy text-white shadow-sm" : "text-ink hover:bg-lavender"
                      }`}
                    >
                      <Icon name={item.icon} className={`size-5 ${active ? "" : "text-muted"}`} />
                      <span className="flex-1">{item.label}</span>
                      {item.count ? (
                        <span
                          className={`grid min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold ${active ? "bg-white text-navy" : "bg-hero-lavender text-navy"}`}
                        >
                          {item.count}
                          <span className="sr-only"> {item.countLabel}</span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line/70 p-3">
        <a href="/" target="_blank" rel="noreferrer" className="mb-2 flex min-h-10 items-center gap-3 rounded-2xl px-3 text-sm font-medium text-muted hover:bg-lavender hover:text-navy">
          <Icon name="external" className="size-4" /> View the live site
        </a>
        <div className="flex items-center gap-3 rounded-2xl bg-canvas p-3">
          <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold text-navy ${toneFor(user.name)}`}>
            {initials(user.name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ink">{user.name}</span>
            <span className="ph-mask block truncate text-xs text-muted">{user.email}</span>
          </span>
          <form action={signOut}>
            <button type="submit" aria-label="Sign out" title="Sign out" className="grid size-10 place-items-center rounded-full text-muted hover:bg-lavender hover:text-navy">
              <Icon name="signOut" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AdminFrame({
  groups,
  current,
  user,
  supportOpen,
  signOut,
  children,
}: {
  groups: NavGroup[];
  current?: string;
  user: { name: string; email: string };
  supportOpen: number;
  signOut: () => Promise<void>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a href="#admin-main" className="sr-only z-50 rounded-full bg-navy px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-screen border-r border-line/70 bg-white lg:block">
        <Sidebar groups={groups} current={current} user={user} signOut={signOut} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <button type="button" aria-label="Close the menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-navy/40 backdrop-blur-sm" />
          <div className="absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] bg-white shadow-xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close the menu" className="absolute right-3 top-3 grid size-10 place-items-center rounded-full hover:bg-lavender">
              <Icon name="close" />
            </button>
            <Sidebar groups={groups} current={current} user={user} signOut={signOut} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/90 backdrop-blur">
          <div className="mx-auto flex max-w-[1320px] items-center gap-2 px-4 py-3 sm:gap-3 sm:px-8">
            <button type="button" onClick={() => setOpen(true)} aria-label="Open the menu" className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white text-navy lg:hidden">
              <Icon name="menu" />
            </button>
            <form action="/admin/search" role="search" aria-label="Search the admin area" className="relative min-w-0 flex-1 sm:max-w-xl">
              <label htmlFor="admin-search" className="sr-only">
                Search learners, organisations, support requests, certificates and gift codes
              </label>
              <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" />
              <input
                id="admin-search"
                name="q"
                type="search"
                placeholder="Search people, #requests, codes"
                className="min-h-11 w-full rounded-full border border-line bg-white pl-11 pr-4 text-sm text-ink placeholder:text-muted"
              />
            </form>
            <div className="ml-auto flex items-center gap-2">
              <ThemeButton className="border border-line bg-white" />
              <Link
                href="/admin/support?view=open"
                aria-label={supportOpen ? `Support: ${supportOpen} ${supportOpen === 1 ? "request needs" : "requests need"} a reply` : "Support"}
                className="relative grid size-11 place-items-center rounded-full border border-line bg-white text-navy hover:bg-lavender"
              >
                <Icon name="bell" />
                {supportOpen > 0 && (
                  <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[0.7rem] font-bold text-white">
                    {supportOpen > 99 ? "99+" : supportOpen}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </header>
        <main id="admin-main" className="mx-auto max-w-[1320px] px-4 pb-14 pt-6 sm:px-8 sm:pt-8">
          <ComputerNotice what="The admin area" />
          {children}
        </main>
      </div>
    </div>
  );
}
