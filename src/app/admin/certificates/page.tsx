import type { Metadata } from "next";
import Link from "next/link";
import { AdminHeading, AdminNotice, AdminShell } from "@/components/admin/AdminShell";
import { CertificateActions } from "@/components/admin/CertificateActions";
import { certificateName, shortDate } from "@/components/admin/format";
import { Cell, DataTable, Empty, FilterBar, listHref, MainCell, Person, Pill, Row } from "@/components/admin/table";
import { adminMessage, adminNotices } from "@/lib/admin-messages";
import { CERTIFICATE_FILTERS, type CertificateFilter, listCertificates, requireAdmin } from "@/server/admin";

export const metadata: Metadata = { title: "Certificates" };

export default async function AdminCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string; notice?: string; message?: string }>;
}) {
  const admin = await requireAdmin();
  const { q: raw = "", filter: rawFilter, notice, message } = await searchParams;
  const q = raw.normalize("NFKC").trim().slice(0, 100);
  const filter = (rawFilter && rawFilter in CERTIFICATE_FILTERS ? rawFilter : "all") as CertificateFilter;
  const list = await listCertificates(q, filter);
  const back = listHref("/admin/certificates", { q, filter: filter === "all" ? undefined : filter });
  return (
    <AdminShell current="/admin/certificates" email={admin.user.email}>
      <AdminNotice notice={adminMessage(adminNotices, notice)} error={message} />
      <AdminHeading
        title="Certificates"
        intro="Find a certificate by its ID or the learner's name. Withdrawing one makes its public check page say it no longer counts. You can restore it later."
      />
      <FilterBar
        action="/admin/certificates"
        q={q}
        placeholder="Certificate ID or name"
        keep={{ filter: filter === "all" ? undefined : filter }}
        chips={(Object.keys(CERTIFICATE_FILTERS) as CertificateFilter[]).map((f) => ({
          label: CERTIFICATE_FILTERS[f],
          href: listHref("/admin/certificates", { q, filter: f === "all" ? undefined : f }),
          active: filter === f,
        }))}
      />
      <DataTable
        title={filter === "all" ? "All certificates" : CERTIFICATE_FILTERS[filter]}
        count={list.length === 100 ? "newest 100" : `${list.length} ${list.length === 1 ? "certificate" : "certificates"}${q ? ` matching "${q}"` : ""}`}
        columns={["Learner", "Certificate", "ID", "Issued", "Status", "Actions"]}
        empty={list.length ? undefined : <Empty>No certificates found.</Empty>}
      >
        {list.map((c) => (
          <Row key={c.code}>
            <MainCell label="Learner">
              <Person name={c.name} href={`/admin/learners/${encodeURIComponent(c.learnerId)}`} />
            </MainCell>
            <Cell label="Certificate">{certificateName(c.kind, c.moduleSlug)}</Cell>
            <Cell label="ID">
              <Link href={`/verify/${c.code}`} className="font-mono text-xs text-navy underline underline-offset-4">
                {c.code}
              </Link>
            </Cell>
            <Cell label="Issued">{shortDate(c.issuedAt)}</Cell>
            <Cell label="Status">{c.withdrawn ? <Pill tone="pink">Withdrawn</Pill> : <Pill tone="green">Valid</Pill>}</Cell>
            <Cell label="Actions" className="[&_details]:mt-0 [&_form]:mt-0">
              <CertificateActions code={c.code} withdrawn={c.withdrawn} back={back} />
            </Cell>
          </Row>
        ))}
      </DataTable>
    </AdminShell>
  );
}
