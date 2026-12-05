// The activity log as a spreadsheet (CSV), with the same filters as the page:
// the admin team, learners or organisations.
import { actionLabel, peopleLabel, peopleSummary, place, summary } from "@/components/admin/activity-labels";
import { listActivity, ORG_KINDS, PEOPLE_KINDS } from "@/server/activity";
import { ACTIVITY_KINDS, activity, audit, requireAdmin, type ActivityKind } from "@/server/admin";

const cell = (v: string | null | undefined) => {
  const s = (v ?? "").replace(/\r?\n/g, " ");
  // Quote every cell; a leading = + - @ is made harmless for spreadsheet apps.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(request: Request) {
  const admin = await requireAdmin();
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") === "people" ? "people" : url.searchParams.get("scope") === "orgs" ? "orgs" : "admin";
  const k = url.searchParams.get("kind") ?? "all";
  const q = (url.searchParams.get("q") ?? "").slice(0, 100);
  let lines: string[];
  if (scope === "admin") {
    const kind: ActivityKind = Object.hasOwn(ACTIVITY_KINDS, k) ? (k as ActivityKind) : "all";
    const { entries } = await activity({ kind, q, limit: 10_000 });
    await audit(admin, "activity.downloaded", null, { scope, kind, q, rows: entries.length });
    lines = [
      ["When (UTC)", "Who", "What", "Target", "Details", "Where", "IP address", "Device"].map(cell).join(","),
      ...entries.map((e) => [e.at, e.admin, actionLabel(e.action), e.target, summary(e.details), place(e), e.ip, e.device].map(cell).join(",")),
    ];
  } else {
    const kind = Object.hasOwn(scope === "orgs" ? ORG_KINDS : PEOPLE_KINDS, k) ? k : "all";
    const user = url.searchParams.get("user") ?? undefined;
    const org = url.searchParams.get("org") ?? undefined;
    const { entries } = await listActivity({ scope, kind, q, user, org, limit: 10_000 });
    await audit(admin, "activity.downloaded", null, { scope, kind, q, user, org, rows: entries.length });
    lines = [
      ["When (UTC)", "Who", "Account ID", "Organisation", "What", "Target", "Details", "Where", "IP address", "Device"].map(cell).join(","),
      ...entries.map((e) =>
        [e.at, e.email ?? (e.user ? "Deleted account" : ""), e.user, e.orgName, peopleLabel(e.action), e.target, peopleSummary(e.details), place(e), e.ip, e.device]
          .map(cell)
          .join(","),
      ),
    ];
  }
  const day = new Date().toISOString().slice(0, 10);
  const name = scope === "admin" ? "admin" : scope === "orgs" ? "organisation" : "learner";
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buggle-${name}-activity-${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
