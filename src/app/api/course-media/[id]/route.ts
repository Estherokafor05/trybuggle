import { currentAdmin } from "@/admin-auth";
import { currentSession } from "@/auth";
import { db } from "@/server/database";
import { mediaBytes, mediaFile } from "@/server/builder-media";
import { presign } from "@/server/r2";
import { paidOnlyCourse } from "@/server/builder-media";
import { entitlement } from "@/server/deep-dive";

// A file in a builder lesson: an image, audio or video. Files from a published
// Buggle Learn course are public, except files used only in a Deep Dive
// course's paid chapters, which go only to learners who have that course
// (and admins). Anything else is shown only to people who can see that course. Files in R2 are sent as a link that expires in an hour.
// Audio and video kept in the database answer Range requests, so learners
// can skip forwards and back.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = await mediaFile(id).catch(() => null);
  if (!file) return new Response(null, { status: 404 });
  const paidCourse = file.published && !file.orgId ? await paidOnlyCourse(id) : null;
  const open = file.published && !file.orgId && !paidCourse;
  if (paidCourse) {
    if (!(await mayViewPaid(paidCourse))) return new Response(null, { status: 404 });
  } else if (!open && !(await mayView(file.orgId, file.published))) return new Response(null, { status: 404 });
  const cache = open ? "public, max-age=300" : "private, max-age=300";

  if (file.storage === "r2") {
    if (!file.key) return new Response(null, { status: 404 });
    return new Response(null, { status: 302, headers: { Location: presign("GET", file.key, 3600), "Cache-Control": "private, max-age=600" } });
  }

  const common = {
    "Content-Type": file.type,
    "Cache-Control": cache,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (range && file.size > 0) {
    let start = range[1] ? Number(range[1]) : file.size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : file.size - 1;
    start = Math.max(0, start);
    end = Math.min(file.size - 1, end);
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
    const part = await mediaBytes(id, start, end);
    if (!part) return new Response(null, { status: 404 });
    return new Response(Buffer.from(part), {
      status: 206,
      headers: { ...common, "Content-Range": `bytes ${start}-${end}/${file.size}`, "Content-Length": String(part.byteLength) },
    });
  }
  const bytes = await mediaBytes(id);
  if (!bytes) return new Response(null, { status: 404 });
  return new Response(Buffer.from(bytes), { headers: { ...common, "Content-Length": String(bytes.byteLength) } });
}

async function mayViewPaid(courseId: string) {
  const session = await currentSession();
  if (session?.user?.id && (await entitlement(session.user.id, courseId))) return true;
  return Boolean((await currentAdmin())?.user.twoFactorEnabled);
}

async function mayView(orgId: string | null, published: boolean) {
  // An admin who hasn't set up their authenticator app yet can't see drafts.
  if (!orgId) return Boolean((await currentAdmin())?.user.twoFactorEnabled);
  const session = await currentSession();
  if (!session?.user?.id) return false;
  const [m] = await db()`SELECT role FROM organisation_members WHERE org_id::text = ${orgId} AND user_id = ${session.user.id}`;
  return Boolean(m && (published || m.role !== "member"));
}
