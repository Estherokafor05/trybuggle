// Starts the next review after the learner confirms on the dashboard.
import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";
import { nextCycle } from "@/server/playbook";
import { learnerId, privateHeaders, sameOrigin, smallJSON } from "@/server/request";

export async function POST(request: Request) {
  if (!CAREER_PLAYBOOK_OPEN) return Response.json({ error: "Not found" }, { status: 404 });
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await learnerId();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401, headers: privateHeaders });
  const body = await smallJSON(request, 100).catch(() => null);
  if (!body || typeof body.cycle !== "number" || !Number.isInteger(body.cycle))
    return Response.json({ error: "Invalid cycle" }, { status: 400 });
  const ok = await nextCycle(user, body.cycle);
  return Response.json({ ok }, { status: ok ? 200 : 409, headers: privateHeaders });
}
