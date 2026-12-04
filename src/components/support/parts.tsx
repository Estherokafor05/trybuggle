// Small shared parts for support pages.
import type { Status } from "@/server/support";

export const STATUS_TEXT: Record<Status, string> = { open: "Waiting for us", waiting: "We replied", closed: "Solved" };
export const STATUS_TONE: Record<Status, string> = { open: "bg-peach text-ink", waiting: "bg-lavender text-navy", closed: "bg-mint text-navy" };

export function StatusPill({ status, text }: { status: Status; text?: string }) {
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${STATUS_TONE[status]}`}>{text ?? STATUS_TEXT[status]}</span>;
}

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
