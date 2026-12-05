// The activity log as a spreadsheet (CSV), with the same filters as the page.
import { actionLabel, place, summary } from "@/components/admin/activity-labels";
import { ACTIVITY_KINDS, activity, audit, requireAdmin, type ActivityKind } from "@/server/admin";

const cell = (v: string | null | undefined) => {
  const s = (v ?? "").replace(/\r?\n/g, " ");
  // Quote every cell; a leading = + - @ is made harmless for spreadsheet apps.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

export async function GET(request: Request) {
  const admin = await requireAdmin();
  const url = new URL(request.url);
  const k = url.searchParams.get("kind");
  const kind: ActivityKind = k && Object.hasOwn(ACTIVITY_KINDS, k) ? (k as ActivityKind) : "all";
  const q = (url.searchParams.get("q") ?? "").slice(0, 100);
  const { entries } = await activity({ kind, q, limit: 10_000 });
  await audit(admin, "activity.downloaded", null, { kind, q, rows: entries.length });
  const lines = [
    ["When (UTC)", "Who", "What", "Target", "Details", "Where", "IP address", "Device"].map(cell).join(","),
    ...entries.map((e) =>
      [e.at, e.admin, actionLabel(e.action), e.target, summary(e.details), place(e), e.ip, e.device].map(cell).join(","),
    ),
  ];
  const day = new Date().toISOString().slice(0, 10);
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buggle-admin-activity-${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
