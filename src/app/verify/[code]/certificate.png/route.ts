// The certificate as a picture, for the certificate page preview and the
// public check page. Only valid certificates; it shows exactly what the
// public check page already shows.
import { certificatePng } from "@/server/certificate-image";
import { verifyCertificate } from "@/server/certificates";
import { originFor } from "@/lib/site-hosts";
import { verifyPath } from "@/server/site";

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cert = await verifyCertificate(decodeURIComponent(code)).catch(() => null);
  if (!cert || cert.status !== "valid") return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const origin = originFor(request.headers.get("host"));
  return certificatePng(
    { learnerName: cert.learnerName, title: cert.title, kind: cert.kind, completedOn: new Date(cert.completedOn), code: cert.code, verifyUrl: `${origin}${verifyPath(cert.code)}` },
    1.5,
    // Short, so an edited name or a withdrawn certificate shows soon.
    { "Cache-Control": "public, max-age=300, s-maxage=300" },
  );
}
