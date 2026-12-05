// One-click "stop reminder emails" from email apps (RFC 8058). The token in the
// link can only turn reminders off.
import { learnerFromToken, setReminders } from "@/server/reminders";
import { privateHeaders } from "@/server/request";

export async function POST(request: Request) {
  const learner = learnerFromToken(new URL(request.url).searchParams.get("t"));
  if (!learner) return Response.json({ error: "That link isn't valid." }, { status: 400, headers: privateHeaders });
  await setReminders(learner, false);
  return Response.json({ ok: true }, { headers: privateHeaders });
}
