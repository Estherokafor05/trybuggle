// Marks a playbook step complete. The server checks the step is open and its
// "Done when" rule is met, using the same rules as the app.
import { CAREER_PLAYBOOK_OPEN } from "@/lib/features";
import { completeStep } from "@/server/playbook";
import { learnerId, privateHeaders, sameOrigin } from "@/server/request";

type Context = { params: Promise<{ n: string }> };

export async function POST(request: Request, { params }: Context) {
  if (!CAREER_PLAYBOOK_OPEN) return Response.json({ error: "Not found" }, { status: 404 });
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await learnerId();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401, headers: privateHeaders });
  const { n: raw } = await params;
  const n = /^[1-9]$/.test(raw) ? Number(raw) : 0;
  if (!n) return Response.json({ error: "Not found" }, { status: 404 });
  try {
    const result = await completeStep(user, n);
    if ("error" in result) return Response.json(result, { status: 409, headers: privateHeaders });
    return Response.json(result, { headers: privateHeaders });
  } catch {
    return Response.json({ error: "This step couldn't be saved right now." }, { status: 503, headers: privateHeaders });
  }
}
