// Daily emails: reminders to learners who've stopped, and the weekly summary
// for the team (sent by the first run of each week, normally Monday).
// Called by Vercel Cron, which sends "Authorization: Bearer <CRON_SECRET>".
import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";
import { sendPlaybookReminders } from "@/server/playbook-reminders";
import { originFor } from "@/lib/site-hosts";
import { sendReminders, sendWeeklySummary } from "@/server/reminders";
import { cronAuthorised, privateHeaders } from "@/server/request";

export const maxDuration = 60;

export async function GET(request: Request) {
  if (!cronAuthorised(request)) return Response.json({ error: "Not allowed" }, { status: 401, headers: privateHeaders });
  const origin = originFor(null);
  const result: Record<string, unknown> = {};
  try {
    result.reminders = await sendReminders(origin);
  } catch (error) {
    console.error("Reminder emails failed", error);
    result.reminders = { error: "failed" };
  }
  try {
    result.summary = await sendWeeklySummary(origin);
  } catch (error) {
    console.error("Weekly summary failed", error);
    result.summary = { error: "failed" };
  }
  if (CAREER_PLAYBOOK_OPEN) result.playbook = await sendPlaybookReminders(origin).catch(() => ({ error: "failed" }));
  return Response.json(result, { headers: privateHeaders });
}
