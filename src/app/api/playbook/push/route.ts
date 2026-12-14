import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";
import { db } from "@/server/database";
import { validPushUrl } from "@/server/playbook-reminders";
import { learnerId, privateHeaders, sameOrigin, smallJSON } from "@/server/request";

export async function POST(request: Request) {
  if (!CAREER_PLAYBOOK_OPEN) return Response.json({ error: "Not found" }, { status: 404 });
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await learnerId();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401, headers: privateHeaders });
  const body = await smallJSON(request, 4096).catch(() => null);
  const { endpoint, keys } = body?.subscription ?? {};
  if (
    typeof body?.enabled !== "boolean" ||
    typeof endpoint !== "string" ||
    !validPushUrl(endpoint) ||
    !/^B[\w-]{86}$/.test(keys?.p256dh) ||
    !/^[-\w]{22}$/.test(keys?.auth)
  )
    return Response.json({ error: "Invalid subscription" }, { status: 400 });
  const sql = db();
  if (body.enabled) {
    if (!process.env.VAPID_PRIVATE_KEY || !process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !process.env.VAPID_SUBJECT)
      return Response.json({ error: "Unavailable" }, { status: 503 });
    await sql`INSERT INTO push_subscriptions(learner_id,endpoint,p256dh,auth) VALUES(${user},${endpoint},${keys.p256dh},${keys.auth}) ON CONFLICT(endpoint) DO UPDATE SET learner_id=excluded.learner_id,p256dh=excluded.p256dh,auth=excluded.auth WHERE push_subscriptions.auth=excluded.auth`;
  } else await sql`DELETE FROM push_subscriptions WHERE learner_id=${user} AND endpoint=${endpoint}`;
  return Response.json({ ok: true }, { headers: privateHeaders });
}
