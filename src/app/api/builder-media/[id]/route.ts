// Receives a small uploaded file (when R2 isn't set up) and keeps it in the database.
import { actorFrom } from "@/server/builder-actor";
import { canEditCourse } from "@/server/builder";
import { DB_LIMIT, pendingUpload, storeDirect } from "@/server/builder-media";
import { privateHeaders, sameOrigin } from "@/server/request";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return Response.json({ error: "Reload the page and try again." }, { status: 403 });
  const { id } = await params;
  const url = new URL(request.url);
  const actor = await actorFrom({ get: (k) => url.searchParams.get(k) });
  if ("error" in actor) return Response.json(actor, { status: 403, headers: privateHeaders });
  const pending = await pendingUpload(id);
  if (!pending || !(await canEditCourse(actor.builder, pending.courseId))) return Response.json({ error: "Start the upload again." }, { status: 404, headers: privateHeaders });
  if (Number(request.headers.get("content-length") ?? 0) > DB_LIMIT) return Response.json({ error: "That file is too big." }, { status: 413, headers: privateHeaders });
  const bytes = new Uint8Array(await request.arrayBuffer());
  const out = await storeDirect(id, bytes);
  if ("error" in out) return Response.json(out, { status: 400, headers: privateHeaders });
  return Response.json({ ok: true }, { headers: privateHeaders });
}
