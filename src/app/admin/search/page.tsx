import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { Panel } from "@/components/admin/charts";
import { certificateName } from "@/components/admin/format";
import { StatusPill } from "@/components/support/parts";
import { initials, toneFor } from "@/lib/people";
import { requireAdmin } from "@/server/admin";
import { adminSearch } from "@/server/admin-search";

export const metadata: Metadata = { title: "Search" };
const TEAM_STATUS = { open: "Needs a reply", waiting: "Waiting on them", closed: "Solved" } as const;
const row = "flex items-center justify-between gap-3 rounded-2xl px-3 py-2.5 hover:bg-lavender";

export default async function AdminSearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const admin = await requireAdmin();
  const { q } = await searchParams;
  const r = await adminSearch(q);
  const total = r.learners.length + r.organisations.length + r.requests.length + r.certificates.length + (r.gift ? 1 : 0);
  return (
    <AdminShell email={admin.user.email}>
      <AdminHeading
        title={r.q ? `Results for "${r.q}"` : "Search"}
        intro={
          r.q.length < 2
            ? "Type at least 2 characters in the search box above: a name, an email, an organisation, a request number like #1001, a certificate code or a gift code."
            : total
              ? `${total} ${total === 1 ? "match" : "matches"}.`
              : "Nothing matches. Try part of a name or email, or a request number like #1001."
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        {r.learners.length > 0 && (
          <Panel title="Learners">
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
              {r.learners.map((l) => (
                <li key={l.id}>
                  <Link href={`/admin/learners/${encodeURIComponent(l.id)}`} className={row}>
                    <span className="flex min-w-0 items-center gap-3">
                      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold text-navy ${toneFor(l.name)}`}>
                        {initials(l.name || l.email)}
                      </span>
                      <span className="ph-mask min-w-0">
                        <span className="block truncate font-semibold text-ink">{l.name || "No name"}</span>
                        <span className="block truncate text-sm text-muted">{l.email}</span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {r.organisations.length > 0 && (
          <Panel title="Organisations">
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
              {r.organisations.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/organisations/${o.id}`} className={row}>
                    <span className="truncate font-semibold text-ink">{o.name}</span>
                    <span className="text-sm text-muted">/{o.slug}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {r.requests.length > 0 && (
          <Panel title="Support requests">
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
              {r.requests.map((t) => (
                <li key={t.number}>
                  <Link href={`/admin/support/${t.number}`} className={row}>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">
                        #{t.number} {t.subject}
                      </span>
                      <span className="ph-mask block truncate text-sm text-muted">{t.email}</span>
                    </span>
                    <StatusPill status={t.status} text={TEAM_STATUS[t.status]} />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {r.certificates.length > 0 && (
          <Panel title="Certificates">
            <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
              {r.certificates.map((c) => (
                <li key={c.code}>
                  <Link href={`/verify/${encodeURIComponent(c.code)}`} className={row}>
                    <span className="min-w-0">
                      <span className="ph-mask block truncate font-semibold text-ink">{c.name}</span>
                      <span className="block truncate text-sm text-muted">
                        {certificateName(c.kind, null)} · <span className="font-mono">{c.code}</span>
                        {c.withdrawn && " · Withdrawn"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {r.gift && (
          <Panel title="Gift code">
            <p className="text-sm text-ink">
              <span className="font-mono font-semibold">{r.gift.code}</span> · {r.gift.what} ·{" "}
              {r.gift.status === "ready" ? "not used yet" : r.gift.status === "claimed" ? "used" : "refunded"}
            </p>
            <Link href={`/admin/payments?gift=${encodeURIComponent(r.gift.code)}`} className="mt-2 inline-block text-sm font-semibold text-brand underline-offset-4 hover:underline">
              Full details
            </Link>
          </Panel>
        )}
      </div>
    </AdminShell>
  );
}
