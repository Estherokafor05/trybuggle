// A batch of gift codes as a spreadsheet (CSV), for the person who bought
// them to share out to their team or class.
import { currentSession } from "@/auth";
import { batchCodes } from "@/server/gifts";

const cell = (v: string | null | undefined) => {
  const s = (v ?? "").replace(/\r?\n/g, " ");
  // Quote every cell; a leading = + - @ is made harmless for spreadsheet apps.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const STATUS = {
  ready: "Not used yet",
  claimed: "Used",
  refunded: "Refunded",
} as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ purchase: string }> },
) {
  const session = await currentSession();
  if (!session?.user?.id)
    return new Response("Log in to download your gift codes.", { status: 401 });
  const { purchase } = await params;
  const codes = await batchCodes(session.user.id, purchase);
  if (!codes) return new Response("Not found", { status: 404 });
  const lines = [
    ["Gift code", "Gift", "Status", "Used on (UTC)", "Where to use it"]
      .map(cell)
      .join(","),
    ...codes.map((c) =>
      [
        c.code,
        c.title,
        STATUS[c.status],
        c.claimedAt?.slice(0, 10) ?? "",
        `${new URL(_request.url).origin}/gift`,
      ]
        .map(cell)
        .join(","),
    ),
  ];
  return new Response(`﻿${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="buggle-learn-gift-codes.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
