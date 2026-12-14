import { sendNotification } from "web-push";
import { BASE } from "@/content/career-playbook";
import { nextDue, reminders, type Reminder } from "@/lib/playbook/plan";
import { sendNotice } from "./email";
import { db } from "./database";
import { unsubscribeToken } from "./reminders";

// Only send to known browser push services, never arbitrary subscription URLs.
export function validPushUrl(endpoint: string) {
  try {
    const u = new URL(endpoint);
    return (
      endpoint.length <= 2048 &&
      u.href === endpoint &&
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      !u.hash &&
      ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com"].includes(u.hostname)
    );
  } catch {
    return false;
  }
}
async function notify(user: string, message: string) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    privateKey = process.env.VAPID_PRIVATE_KEY,
    subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return false;
  const sql = db();
  const subscriptions =
    await sql`SELECT endpoint,p256dh,auth FROM push_subscriptions WHERE learner_id=${user} ORDER BY created_at DESC LIMIT 3`;
  for (const { endpoint, p256dh, auth } of subscriptions) {
    if (!validPushUrl(endpoint)) continue;
    try {
      await sendNotification({ endpoint, keys: { p256dh, auth } }, message, {
        timeout: 3000,
        TTL: 86400,
        vapidDetails: { subject, publicKey, privateKey },
      });
      return true;
    } catch (error) {
      if ([404, 410].includes((error as { statusCode: number }).statusCode))
        await sql`DELETE FROM push_subscriptions WHERE endpoint=${endpoint} AND learner_id=${user}`;
    }
  }
  return false;
}

export async function sendPlaybookReminders(origin: string, now = new Date()) {
  const sql = db();
  const rows = await sql`SELECT r.learner_id,r.id,u.email,coalesce(p.reminder_emails,true) AS allowed,
 a.value #>> '{}' AS start_date, z.value #>> '{}' AS zone, d.value #>> '{}' AS second_day
FROM playbook_reminder_prefs r
JOIN auth_user u ON u.id=r.learner_id AND u."emailVerified"
JOIN playbook_cycles c ON c.learner_id=r.learner_id AND c.completed_at IS NULL
JOIN playbook_answers a ON a.learner_id=r.learner_id AND a.id='start.'||c.number::text AND a.deleted_at IS NULL
LEFT JOIN learner_preferences p ON p.learner_id=r.learner_id
LEFT JOIN playbook_answers z ON z.learner_id=r.learner_id AND z.id='profile.timezone'
LEFT JOIN playbook_answers d ON d.learner_id=r.learner_id AND d.id='secondDay'
WHERE r.enabled AND r.deleted_at IS NULL`;
  let sent = 0;
  for (const r of rows) {
    const user = r.learner_id as string;
    const kind = r.id as Reminder;
    if (!Object.hasOwn(reminders, kind)) continue;
    let today = now.toISOString().slice(0, 10);
    try {
      today = new Intl.DateTimeFormat("sv-SE", { timeZone: r.zone || "UTC" }).format(now);
    } catch {
      /* Invalid zone uses UTC. */
    }
    if (nextDue(kind, today, r.start_date, r.second_day) !== today) continue;
    const claimed =
      await sql`INSERT INTO playbook_reminder_log(learner_id,kind,due_key,channel) VALUES(${user},${kind},${today},'push') ON CONFLICT DO NOTHING RETURNING kind`;
    if (!claimed.length) continue;
    const heading = reminders[kind];
    let delivered = false;
    try {
      delivered = await notify(user, heading);
      if (!delivered && r.allowed && process.env.RESEND_API_KEY) {
        const token = encodeURIComponent(unsubscribeToken(user));
        delivered = await sendNotice({
          to: r.email,
          heading,
          subject: "My playbook · " + heading,
          message: "Your Career Visibility Playbook is ready. You can change your reminders on the dashboard.",
          action: { label: "Open my playbook", url: origin + BASE + "/dashboard" },
          footer: {
            text: "You chose this reminder in your playbook.",
            link: { label: "Stop reminder emails", url: origin + "/email/unsubscribe?t=" + token },
          },
          headers: {
            "List-Unsubscribe": "<" + origin + "/api/email/unsubscribe?t=" + token + ">",
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        });
        if (delivered)
          await sql`UPDATE playbook_reminder_log SET channel='email' WHERE learner_id=${user} AND kind=${kind} AND due_key=${today}`;
      }
      if (delivered) sent++;
    } finally {
      if (!delivered)
        await sql`DELETE FROM playbook_reminder_log WHERE learner_id=${user} AND kind=${kind} AND due_key=${today}`;
    }
  }
  return { sent };
}
