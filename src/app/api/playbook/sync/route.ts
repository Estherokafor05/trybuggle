// Saves a batch of playbook changes from the signed-in learner's device.
import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";
import { parseRecord, type PlaybookRecord } from "@/lib/playbook/schema";
import { MAX_BATCH, syncPlaybook } from "@/server/playbook";
import { learnerId, privateHeaders, sameOrigin, smallJSON } from "@/server/request";

/** Room for a full batch of long answers. */
const LIMIT = 512_000;

export async function POST(request: Request) {
  if (!CAREER_PLAYBOOK_OPEN) return Response.json({ error: "Not found" }, { status: 404 });
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await learnerId();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401, headers: privateHeaders });
  let changes: PlaybookRecord[];
  try {
    const body = await smallJSON(request, LIMIT);
    if (!body || Object.keys(body).some((k) => k !== "changes") || !Array.isArray(body.changes) || body.changes.length > MAX_BATCH)
      throw new Error();
    changes = body.changes.map(parseRecord);
    if (changes.some((c) => !c)) throw new Error();
  } catch {
    return Response.json({ error: "Invalid changes" }, { status: 400, headers: privateHeaders });
  }
  try {
    const result = await syncPlaybook(user, changes);
    if ("error" in result)
      return Response.json({ error: "You've reached the limit for this list.", kind: result.kind }, { status: 422, headers: privateHeaders });
    return Response.json(result, { headers: privateHeaders });
  } catch {
    return Response.json({ error: "Your changes couldn't be saved right now." }, { status: 503, headers: privateHeaders });
  }
}
