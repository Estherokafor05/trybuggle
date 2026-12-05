// Starts an upload from the lesson builder: checks who is building and the
// file, then says where to send it (R2, or here for small files).
import { actorFrom } from "@/server/builder-actor";
import { canEditCourse } from "@/server/builder";
import { startUpload } from "@/server/builder-media";
import { privateHeaders, sameOrigin, smallJSON } from "@/server/request";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Reload the page and try again." }, { status: 403 });
  let body: Record<string, unknown>;
  try {
    body = (await smallJSON(request)) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Reload the page and try again." }, { status: 400 });
  }
  const actor = await actorFrom({ get: (k) => body[k] });
  if ("error" in actor) return Response.json(actor, { status: 403, headers: privateHeaders });
  const course = typeof body.course === "string" ? body.course : "";
  if (!(await canEditCourse(actor.builder, course))) return Response.json({ error: "That course no longer exists." }, { status: 404, headers: privateHeaders });
  const out = await startUpload(course, { name: body.name, type: body.type, size: body.size, want: body.want });
  if ("error" in out) return Response.json(out, { status: 400, headers: privateHeaders });
  await actor.log("builder.file_upload_started", course, { file: out.id, name: String(body.name ?? "").slice(0, 120), size: Number(body.size) || 0 });
  return Response.json(out, { headers: privateHeaders });
}
