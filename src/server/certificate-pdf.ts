// The downloadable certificate: one A4 landscape page in the "Classic" design
// (see certificate-design.ts), drawn as vector shapes so it prints sharply.
import { PDFDocument, rgb, type PDFFont, type PDFPage, type Color } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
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
  serifCanDraw,
  SIGNATORY,
  type CertificateKind,
} from "./certificate-design";

/** Characters the certificate font cannot draw, so names never print as empty boxes. */
export async function unprintableCharacters(name: string) {
  const { bodyBold } = await certificateFonts();
  const font = fontkit.create(bodyBold);
  return [...new Set([...name].filter((ch) => ch.trim() && !font.hasGlyphForCodePoint(ch.codePointAt(0)!)))];
}

export type CertificateDetails = {
  learnerName: string;
  moduleTitle: string;
  completedOn: Date;
  code: string;
  /** Which kind of certificate, for the line under the course name. */
  kind?: CertificateKind;
  /** The public page where anyone can check the certificate. */
  verifyUrl?: string;
};

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const mix = (a: string, b: string, t: number) => {
  const c = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return rgb(c(a, 0) + (c(b, 0) - c(a, 0)) * t, c(a, 1) + (c(b, 1) - c(a, 1)) * t, c(a, 2) + (c(b, 2) - c(a, 2)) * t);
};

// The design is measured in CSS pixels on a 1123 x 794 canvas; PDF points are 3/4 of that.
const PT = 0.75;

function painter(page: PDFPage) {
  const H = page.getHeight();
  const Y = (y: number) => H - y * PT;
  return {
    /** Text with its baseline at y; anchored left, centre or right at x. */
    text(text: string, x: number, y: number, font: PDFFont, size: number, color: Color, opts: { align?: "left" | "centre" | "right"; maxWidth?: number; spacing?: number } = {}) {
      let s = size;
      const spacing = opts.spacing ?? 0;
      const widthAt = (sz: number) => font.widthOfTextAtSize(text, sz * PT) + spacing * sz * PT * Math.max(0, [...text].length - 1);
      if (opts.maxWidth) while (widthAt(s) > opts.maxWidth * PT && s > 12) s -= 1;
      const w = widthAt(s);
      let left = x * PT - (opts.align === "centre" ? w / 2 : opts.align === "right" ? w : 0);
      if (!spacing) {
        page.drawText(text, { x: left, y: Y(y), size: s * PT, font, color });
        return;
      }
      for (const ch of text) {
        page.drawText(ch, { x: left, y: Y(y), size: s * PT, font, color });
        left += font.widthOfTextAtSize(ch, s * PT) + spacing * s * PT;
      }
    },
    /** SVG path data placed with its (0,0) at (x, y), one unit = `unit` pixels. */
    path(d: string, x: number, y: number, unit: number, style: { fill?: Color; stroke?: Color; width?: number; opacity?: number }) {
      page.drawSvgPath(d, {
        x: x * PT,
        y: Y(y),
        scale: unit * PT,
        color: style.fill,
        borderColor: style.stroke,
        borderWidth: style.width ? style.width * PT : undefined,
        opacity: style.opacity,
        borderOpacity: style.opacity,
      });
    },
    circle(x: number, y: number, r: number, style: { fill?: Color; stroke?: Color; width?: number; dash?: number[] }) {
      page.drawCircle({
        x: x * PT,
        y: Y(y),
        size: r * PT,
        color: style.fill,
        borderColor: style.stroke,
        borderWidth: style.width ? style.width * PT : undefined,
        borderDashArray: style.dash?.map((d) => d * PT),
      });
    },
    line(x1: number, y1: number, x2: number, y2: number, width: number, color: Color, opacity = 1) {
      page.drawLine({ start: { x: x1 * PT, y: Y(y1) }, end: { x: x2 * PT, y: Y(y2) }, thickness: width * PT, color, opacity });
    },
    rect(x: number, y: number, w: number, h: number, style: { fill?: Color; stroke?: Color; width?: number }) {
      page.drawRectangle({ x: x * PT, y: Y(y + h), width: w * PT, height: h * PT, color: style.fill, borderColor: style.stroke, borderWidth: style.width ? style.width * PT : undefined });
    },
  };
}

export async function certificatePdf(details: CertificateDetails) {
  const files = await certificateFonts();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`${details.moduleTitle}, Certificate of Completion`);
  pdf.setAuthor("Buggle Learn");
  pdf.setSubject(`Certificate ${details.code}`);
  pdf.setCreator("Buggle Learn");
  const [serif, brandBold, brand, script, body, bodyBold] = await Promise.all(
    [files.serif, files.brandBold, files.brand, files.script, files.body, files.bodyBold].map((f) => pdf.embedFont(f, { subset: true })),
  );

  const page = pdf.addPage([CANVAS.width * PT, CANVAS.height * PT]); // A4 landscape
  const draw = painter(page);
  const W = CANVAS.width;
  const mid = W / 2;
  const navy = hex(colour.navy);
  const muted = hex(colour.muted);

  // Paper, frame and corners.
  draw.rect(0, 0, W, CANVAS.height, { fill: hex(colour.paper) });
  draw.rect(22, 22, W - 44, CANVAS.height - 44, { stroke: navy, width: 2 });
  draw.rect(30, 30, W - 60, CANVAS.height - 60, { stroke: hex(colour.line), width: 1 });
  for (const [fx, fy] of [[false, false], [true, false], [false, true], [true, true]] as const) {
    const c = cornerParts(fx, fy);
    const ox = fx ? W - 22 - 70 : 22;
    const oy = fy ? CANVAS.height - 22 - 70 : 22;
    draw.path(c.outer, ox, oy, 1, { stroke: navy, width: 2 });
    draw.path(c.inner, ox, oy, 1, { stroke: hex(colour.violet), width: 1 });
    draw.path(c.diamond, ox, oy, 1, { fill: hex(colour.softPink) });
    for (const [dx, dy] of c.dots) draw.circle(ox + dx, oy + dy, 3, { fill: hex(colour.violet) });
  }

  // Brand.
  const brandText = "Buggle Learn";
  const brandW = brandBold.widthOfTextAtSize(brandText, 18 * PT) / PT;
  const logoX = mid - (34 + 10 + brandW) / 2;
  draw.path(roundedSquare(36, 10), logoX, 66, 34 / 36, { fill: navy });
  draw.path(BOOK_LEFT, logoX, 66, 34 / 36, { fill: hex(colour.lilac) });
  draw.path(BOOK_RIGHT, logoX, 66, 34 / 36, { fill: hex(colour.softPink) });
  draw.text(brandText, logoX + 44, 89.5, brandBold, 18, navy);

  // The main words.
  draw.text("CERTIFICATE OF COMPLETION", mid, 240, brandBold, 15, hex(colour.violet), { align: "centre", spacing: 0.28 });
  draw.text("This certifies that", mid, 281, brand, 16, muted, { align: "centre" });
  const nameFont = serifCanDraw(files, details.learnerName) ? serif : bodyBold;
  draw.text(details.learnerName, mid, 355, nameFont, 72, navy, { align: "centre", maxWidth: 860 });
  // A hairline that fades in, runs violet to pink, and fades out.
  const steps = 84;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const fade = Math.min(1, t / 0.2, (1 - t) / 0.2);
    const x = mid - 210 + 420 * t;
    draw.line(x, 378, x + 420 / steps + 0.3, 378, 2, mix(colour.violet, colour.pink, t), fade);
  }
  draw.text("has successfully completed", mid, 411, brand, 16, muted, { align: "centre" });
  draw.text(details.moduleTitle, mid, 451, brandBold, 34, hex(colour.teal), { align: "centre", maxWidth: 880 });
  draw.text(certificateLine(details.kind ?? "module"), mid, 482, brand, 14.5, muted, { align: "centre", maxWidth: 880 });

  // Signature, bottom left.
  draw.text(SIGNATORY.name, 98, 676, script, 36, navy);
  draw.line(96, 688, 326, 688, 1.5, navy);
  draw.text(`${SIGNATORY.name}, ${SIGNATORY.role}`, 96, 706, brand, 12.5, muted);

  // The seal, bottom centre.
  const seal = 160;
  const sx = mid - seal / 2;
  const sy = 640 - seal / 2;
  const u = seal / 150;
  draw.path(sealEdge(), sx, sy, u, { fill: hex(colour.violet) });
  draw.circle(mid, 640, 62 * u, { fill: navy });
  draw.circle(mid, 640, 57 * u, { stroke: hex(colour.softPink), width: 1 * u, dash: [2 * u, 3 * u] });
  draw.path(sealLettering(files.brandBold), sx, sy, u, { fill: rgb(1, 1, 1) });
  draw.path(roundedSquare(36, 10), sx + 57 * u, sy + 57 * u, u, { fill: rgb(1, 1, 1) });
  draw.path(BOOK_LEFT, sx + 57 * u, sy + 57 * u, u, { fill: hex(colour.violet) });
  draw.path(BOOK_RIGHT, sx + 57 * u, sy + 57 * u, u, { fill: hex(colour.pink) });

  // Date, ID and QR code, bottom right.
  const right = W - 96;
  const textRight = details.verifyUrl ? right - 84 : right;
  draw.text("Completed on", textRight, 614, brand, 12.5, muted, { align: "right" });
  draw.text(longDate(details.completedOn), textRight, 637, serif, 20, navy, { align: "right" });
  draw.text("Certificate ID", textRight, 663, brand, 12.5, muted, { align: "right" });
  draw.text(details.code, textRight, 682, bodyBold, 15, navy, { align: "right" });
  if (details.verifyUrl) {
    draw.text("Scan or visit", textRight, 704, brand, 11.5, muted, { align: "right" });
    draw.text(details.verifyUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/verify\/.*/, "/verify"), textRight, 719, body, 11.5, navy, { align: "right" });
    const qr = qrPath(details.verifyUrl);
    const size = 74;
    draw.path(qr.d, right - size, 722 - size, size / qr.size, { fill: navy });
  }

  draw.text(DISCLAIMER, mid, 750, brand, 10.5, hex(colour.faint), { align: "centre" });
  return pdf.save();
}
