import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { verifyCertificate } from "@/server/certificates";

// The picture shown when someone shares a certificate link on LinkedIn,
// WhatsApp, X or Facebook. Only what the certificate itself shows.
export const alt = "A Buggle Learn certificate of completion";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontDir = path.join(process.cwd(), "src/server/fonts");

function longDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [regular, bold] = await Promise.all([readFile(path.join(fontDir, "Inter-Regular.ttf")), readFile(path.join(fontDir, "Inter-Bold.ttf"))]);
  let cert: Awaited<ReturnType<typeof verifyCertificate>> = null;
  try {
    cert = await verifyCertificate(decodeURIComponent(code));
  } catch {
    cert = null;
  }
  const valid = cert?.status === "valid" ? cert : null;
  const name = valid ? (valid.learnerName.length > 40 ? `${valid.learnerName.slice(0, 39)}…` : valid.learnerName) : "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#17243c", padding: 36, fontFamily: "Inter" }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#ffffff",
            borderRadius: 32,
            border: "6px solid #7155d9",
            padding: "40px 64px",
            textAlign: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <svg width="44" height="44" viewBox="0 0 36 36">
              <rect width="36" height="36" rx="10" fill="#17243c" />
              <path d="M7 10.8c4-1 7.3 0 11 2.3v13.4c-3.7-2.3-7-3.3-11-2.3V10.8Z" fill="#d5c9f7" />
              <path d="M29 10.8c-4-1-7.3 0-11 2.3v13.4c3.7-2.3 7-3.3 11-2.3V10.8Z" fill="#f6a0d6" />
            </svg>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 4, color: "#5a3fc3" }}>BUGGLE LEARN</div>
          </div>
          {valid ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ marginTop: 26, fontSize: 30, color: "#526174" }}>Certificate of Completion</div>
              <div style={{ marginTop: 18, fontSize: 68, fontWeight: 700, color: "#17243c", lineHeight: 1.1, maxWidth: 1000 }}>{name}</div>
              <div style={{ marginTop: 8, width: 520, height: 4, background: "#7155d9", borderRadius: 2 }} />
              <div style={{ marginTop: 22, fontSize: 28, color: "#526174" }}>has completed</div>
              <div style={{ marginTop: 6, fontSize: 40, fontWeight: 700, color: "#087f72", maxWidth: 1000 }}>{valid.title}</div>
              <div style={{ marginTop: 26, fontSize: 24, color: "#526174" }}>
                {`Completed ${longDate(valid.completedOn)} · ID ${valid.code}`}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ marginTop: 30, fontSize: 64, fontWeight: 700, color: "#17243c" }}>Certificate check</div>
              <div style={{ marginTop: 16, fontSize: 30, color: "#526174" }}>Check that a Buggle Learn certificate is real.</div>
            </div>
          )}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Inter", data: regular, style: "normal", weight: 400 },
        { name: "Inter", data: bold, style: "normal", weight: 700 },
      ],
    },
  );
}
