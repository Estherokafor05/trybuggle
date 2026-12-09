// Finishes an upload to R2: checks the file arrived and marks it ready.
import { actorFrom } from "@/server/builder-actor";
import { canEditCourse } from "@/server/builder";
import { finishUpload, pendingUpload } from "@/server/builder-media";
import { privateHeaders, sameOrigin, smallJSON } from "@/server/request";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return Response.json({ error: "Reload the page and try again." }, { status: 403 });
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = (await smallJSON(request)) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Reload the page and try again." }, { status: 400 });
  }
  const actor = await actorFrom({ get: (k) => body[k] });
  if ("error" in actor) return Response.json(actor, { status: 403, headers: privateHeaders });
  const pending = await pendingUpload(id);
  if (!pending || !(await canEditCourse(actor.builder, pending.courseId))) return Response.json({ error: "Start the upload again." }, { status: 404, headers: privateHeaders });
  const out = await finishUpload(id);
  if ("error" in out) return Response.json(out, { status: 400, headers: privateHeaders });
  return Response.json({ ok: true }, { headers: privateHeaders });
}
