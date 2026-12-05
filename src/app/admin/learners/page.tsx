import type { Metadata } from "next";
import { AdminHeading, AdminShell } from "@/components/admin/AdminShell";
import { shortDate } from "@/components/admin/format";
import { Cell, DataTable, Empty, FilterBar, listHref, MainCell, Pager, Person, Pill, Row } from "@/components/admin/table";
import { requireAdmin } from "@/server/admin";
import { LEARNER_FILTERS, listLearners, type LearnerFilter } from "@/server/admin-lists";

export const metadata: Metadata = { title: "Learners" };

const ACCESS = { paid: { tone: "purple", text: "Paid" }, org: { tone: "blue", text: "Organisation" }, free: { tone: "grey", text: "Free" } } as const;

export default async function AdminLearnersPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string; page?: string }> }) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const r = await listLearners(params);
  const href = (p: { filter?: LearnerFilter; page?: number }) => listHref("/admin/learners", { q: r.q, filter: p.filter ?? r.filter, page: p.page });
  return (
    <AdminShell current="/admin/learners" email={admin.user.email}>
      <AdminHeading title="Learners" intro="Everyone with a learner account. Open someone to see their progress, results, certificates and access, and to make changes." />
      <FilterBar
        action="/admin/learners"
        q={r.q}
        placeholder="Search by name or email"
        keep={{ filter: r.filter === "all" ? undefined : r.filter }}
        chips={(Object.keys(LEARNER_FILTERS) as LearnerFilter[]).map((f) => ({
          label: LEARNER_FILTERS[f],
          href: listHref("/admin/learners", { q: r.q, filter: f === "all" ? undefined : f }),
          active: r.filter === f,
          count: r.counts[f],
        }))}
      />
      <DataTable
        title={LEARNER_FILTERS[r.filter] === "All" ? "All learners" : LEARNER_FILTERS[r.filter]}
        count={r.q ? `matching "${r.q}"` : `${r.counts[r.filter]} in total`}
        columns={["Learner", "Joined", "Checks passed", "Last active", "Access", "Status"]}
        empty={r.learners.length ? undefined : <Empty>No learners found{r.q ? ` for "${r.q}"` : ""}.</Empty>}
        footer={<Pager page={r.page} hasMore={r.hasMore} href={(page) => href({ page })} />}
      >
        {r.learners.map((l) => (
          <Row key={l.id}>
            <MainCell label="Learner">
              <Person name={l.name} email={l.email} href={`/admin/learners/${encodeURIComponent(l.id)}`} />
            </MainCell>
            <Cell label="Joined">{shortDate(l.joined)}</Cell>
            <Cell label="Checks passed">
              <span className="tabular-nums">{l.checksPassed}</span>
            </Cell>
            <Cell label="Last active">{l.lastActive ? shortDate(l.lastActive) : <span className="text-muted">Not yet</span>}</Cell>
            <Cell label="Access">
              <Pill tone={ACCESS[l.access].tone}>{ACCESS[l.access].text}</Pill>
            </Cell>
            <Cell label="Status">
              {!l.confirmed ? <Pill tone="amber">Email not confirmed</Pill> : l.certified ? <Pill tone="green">Certified</Pill> : <Pill tone="grey">Learning</Pill>}
            </Cell>
          </Row>
        ))}
      </DataTable>
    </AdminShell>
  );
}
