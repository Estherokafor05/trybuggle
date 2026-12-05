// The certificate as a picture (PNG), in the same "Classic" design as the PDF.
// Used for the preview on the certificate page, the public check page, and
// the picture shown when a certificate link is shared.
import { ImageResponse } from "next/og";
import {
  BOOK_LEFT,
  BOOK_RIGHT,
  CANVAS,
  certificateFonts,
  certificateLine,
  colour,
  cornerParts,
  DISCLAIMER,
  longDate,
  qrPath,
  roundedSquare,
  sealEdge,
  sealLettering,
  fitSize,
  serifCanDraw,
  SIGNATORY,
  type CertificateKind,
} from "./certificate-design";

export type ArtDetails = { learnerName: string; title: string; kind: CertificateKind; completedOn: Date; code: string; verifyUrl: string };

/** Font settings for ImageResponse. */
export async function artFonts() {
  const f = await certificateFonts();
  const buf = (u: Uint8Array) => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer;
  return [
    { name: "Serif", data: buf(f.serif), weight: 400 as const, style: "normal" as const },
    { name: "Brand", data: buf(f.brand), weight: 400 as const, style: "normal" as const },
    { name: "Brand", data: buf(f.brandBold), weight: 800 as const, style: "normal" as const },
    { name: "Script", data: buf(f.script), weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: buf(f.body), weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: buf(f.bodyBold), weight: 700 as const, style: "normal" as const },
  ];
}

/** The certificate, drawn at `s` times its 1123 x 794 size. */
export async function CertificateArt({ d, s = 1 }: { d: ArtDetails; s?: number }) {
  const f = await certificateFonts();
  const W = CANVAS.width * s;
  const H = CANVAS.height * s;
  const px = (n: number) => n * s;
  const qr = qrPath(d.verifyUrl);
  const lettering = sealLettering(f.brandBold);
  const serifName = serifCanDraw(f, d.learnerName);
  const nameSize = fitSize(serifName ? f.serif : f.bodyBold, d.learnerName, 72, 860);
  const titleSize = fitSize(f.brandBold, d.title, 34, 880);
  const abs = (left: number, top: number, extra: Record<string, unknown> = {}) => ({ position: "absolute" as const, left: px(left), top: px(top), display: "flex", ...extra });
  const centred = (top: number, extra: Record<string, unknown> = {}) => ({ position: "absolute" as const, left: 0, top: px(top), width: W, display: "flex", justifyContent: "center", ...extra });

  return (
    <div style={{ width: W, height: H, display: "flex", position: "relative", background: colour.paper, fontFamily: "Brand", color: colour.navy }}>
      <div style={{ position: "absolute", left: px(22), top: px(22), width: W - px(44), height: H - px(44), border: `${px(2)}px solid ${colour.navy}`, display: "flex" }} />
      <div style={{ position: "absolute", left: px(30), top: px(30), width: W - px(60), height: H - px(60), border: `${px(1)}px solid ${colour.line}`, display: "flex" }} />
      {([[false, false], [true, false], [false, true], [true, true]] as const).map(([fx, fy]) => {
        const c = cornerParts(fx, fy);
        return (
          <svg key={`${fx}${fy}`} width={px(70)} height={px(70)} viewBox="0 0 70 70" style={{ position: "absolute", left: fx ? W - px(92) : px(22), top: fy ? H - px(92) : px(22) }}>
            <path d={c.outer} fill="none" stroke={colour.navy} strokeWidth={2} />
            <path d={c.inner} fill="none" stroke={colour.violet} strokeWidth={1} />
            <path d={c.diamond} fill={colour.softPink} />
            {c.dots.map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r={3} fill={colour.violet} />
            ))}
          </svg>
        );
      })}

      <div style={centred(66, { alignItems: "center", gap: px(10) })}>
        <svg width={px(34)} height={px(34)} viewBox="0 0 36 36">
          <path d={roundedSquare(36, 10)} fill={colour.navy} />
          <path d={BOOK_LEFT} fill={colour.lilac} />
          <path d={BOOK_RIGHT} fill={colour.softPink} />
        </svg>
        <span style={{ fontWeight: 800, fontSize: px(18) }}>Buggle Learn</span>
      </div>

      <div style={centred(225, { fontWeight: 800, fontSize: px(15), letterSpacing: px(4.2), color: colour.violet })}>CERTIFICATE OF COMPLETION</div>
      <div style={centred(264, { fontSize: px(16), color: colour.muted })}>This certifies that</div>
      <div style={centred(355 - nameSize * 1.02, { fontFamily: serifName ? "Serif" : "Inter", fontWeight: serifName ? 400 : 700, fontSize: px(nameSize), lineHeight: 1.25 })}>{d.learnerName}</div>
      <div style={{ position: "absolute", left: W / 2 - px(210), top: px(377), width: px(420), height: px(2), display: "flex", backgroundImage: `linear-gradient(90deg, rgba(113,85,217,0), ${colour.violet} 20%, ${colour.pink} 80%, rgba(224,85,159,0))` }} />
      <div style={centred(394, { fontSize: px(16), color: colour.muted })}>has successfully completed</div>
      <div style={centred(451 - titleSize * 1.05, { fontWeight: 800, fontSize: px(titleSize), color: colour.teal, lineHeight: 1.3 })}>{d.title}</div>
      <div style={centred(466, { fontSize: px(14.5), color: colour.muted })}>{certificateLine(d.kind)}</div>

      <div style={abs(96, 636, { flexDirection: "column", width: px(240) })}>
        <span style={{ fontFamily: "Script", fontSize: px(36), lineHeight: 1.1, paddingLeft: px(2) }}>{SIGNATORY.name}</span>
        <div style={{ width: px(230), height: px(1.5), background: colour.navy, marginTop: px(2), display: "flex" }} />
        <span style={{ fontSize: px(12.5), color: colour.muted, marginTop: px(6) }}>{`${SIGNATORY.name}, ${SIGNATORY.role}`}</span>
      </div>

      <svg width={px(160)} height={px(160)} viewBox="0 0 150 150" style={{ position: "absolute", left: W / 2 - px(80), top: px(560) }}>
        <path d={sealEdge()} fill={colour.violet} />
        <circle cx={75} cy={75} r={62} fill={colour.navy} />
        <circle cx={75} cy={75} r={57} fill="none" stroke={colour.softPink} strokeWidth={1} strokeDasharray="2 3" />
        <path d={lettering} fill="#ffffff" />
        <g transform="translate(57 57)">
          <path d={roundedSquare(36, 10)} fill="#ffffff" />
          <path d={BOOK_LEFT} fill={colour.violet} />
          <path d={BOOK_RIGHT} fill={colour.pink} />
        </g>
      </svg>

      <div style={{ position: "absolute", right: px(96 + 84), top: px(600), display: "flex", flexDirection: "column", alignItems: "flex-end", textAlign: "right" }}>
        <span style={{ fontSize: px(12.5), color: colour.muted }}>Completed on</span>
        <span style={{ fontFamily: "Serif", fontSize: px(20), marginTop: px(2) }}>{longDate(d.completedOn)}</span>
        <span style={{ fontSize: px(12.5), color: colour.muted, marginTop: px(8) }}>Certificate ID</span>
        <span style={{ fontFamily: "Inter", fontWeight: 700, fontSize: px(15), marginTop: px(1) }}>{d.code}</span>
        <span style={{ fontSize: px(11.5), color: colour.muted, marginTop: px(6) }}>Scan or visit</span>
        <span style={{ fontFamily: "Inter", fontSize: px(11.5) }}>bugglelearn.com/verify</span>
      </div>
      <svg width={px(74)} height={px(74)} viewBox={`0 0 ${qr.size} ${qr.size}`} style={{ position: "absolute", right: px(96), top: px(648) }} shapeRendering="crispEdges">
        <path d={qr.d} fill={colour.navy} />
      </svg>

      <div style={centred(738, { fontSize: px(10.5), color: colour.faint })}>{DISCLAIMER}</div>
    </div>
  );
}

/** The certificate as a PNG, `s` times 1123 x 794. */
export async function certificatePng(d: ArtDetails, s = 1.5, headers: Record<string, string> = {}) {
  return new ImageResponse(await CertificateArt({ d, s }), { width: Math.round(CANVAS.width * s), height: Math.round(CANVAS.height * s), fonts: await artFonts(), headers });
}
