// The signed-in learner's Career Visibility Playbook: everything, or only what
// changed since their device last synced (?since=<seq>). Never another learner's.
import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";
import { loadPlaybook } from "@/server/playbook";
import { learnerId, privateHeaders } from "@/server/request";

export async function GET(request: Request) {
  if (!CAREER_PLAYBOOK_OPEN) return Response.json({ error: "Not found" }, { status: 404 });
  const user = await learnerId();
  if (!user) return Response.json({ error: "Sign in to open your playbook." }, { status: 401, headers: privateHeaders });
  const raw = new URL(request.url).searchParams.get("since") ?? "0";
  const since = /^\d{1,15}$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(since)) return Response.json({ error: "Invalid request" }, { status: 400, headers: privateHeaders });
  try {
    return Response.json(await loadPlaybook(user, since), { headers: privateHeaders });
  } catch {
    return Response.json({ error: "Your playbook is temporarily unavailable." }, { status: 503, headers: privateHeaders });
  }
}
