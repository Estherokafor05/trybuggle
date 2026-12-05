import { ImageResponse } from "next/og";
import { headers } from "next/headers";
import { artFonts, CertificateArt } from "@/server/certificate-image";
import { colour } from "@/server/certificate-design";
import { verifyCertificate } from "@/server/certificates";
import { originFor } from "@/lib/site-hosts";
import { verifyPath } from "@/server/site";

// The picture shown when someone shares a certificate link on LinkedIn,
// WhatsApp, X or Facebook: the certificate itself, on a soft background.
export const alt = "A Buggle Learn certificate of completion";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cert = await verifyCertificate(decodeURIComponent(code)).catch(() => null);
  const fonts = await artFonts();
  if (cert?.status === "valid") {
    const origin = originFor((await headers()).get("host"));
    const s = 0.7;
    const art = await CertificateArt({
      d: { learnerName: cert.learnerName, title: cert.title, kind: cert.kind, completedOn: new Date(cert.completedOn), code: cert.code, verifyUrl: `${origin}${verifyPath(cert.code)}` },
      s,
    });
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#efeafc" }}>
          <div style={{ display: "flex", boxShadow: "0 18px 50px rgba(23,36,60,0.22)" }}>{art}</div>
        </div>
      ),
      { ...size, fonts },
    );
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: colour.navy, padding: 36, fontFamily: "Brand" }}>
        <div style={{ flex: 1, height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: colour.paper, borderRadius: 32 }}>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 6, color: colour.violet }}>BUGGLE LEARN</div>
          <div style={{ marginTop: 24, fontFamily: "Serif", fontSize: 72, color: colour.navy }}>Certificate check</div>
          <div style={{ marginTop: 14, fontSize: 30, color: colour.muted }}>Check that a Buggle Learn certificate is real.</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
