// The certificate design ("Classic"), shared by the PDF and the certificate
// picture: colours, wording, the seal (with its curved lettering) and the QR
// code. Everything is measured on a 1123 x 794 canvas (A4 landscape at 96 dpi).
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";

export const CANVAS = { width: 1123, height: 794 } as const;

export const colour = {
  paper: "#fcfaf5",
  navy: "#17243c",
  violet: "#7155d9",
  pink: "#e0559f",
  softPink: "#f6a0d6",
  lilac: "#d5c9f7",
  line: "#c9bff0",
  teal: "#087f72",
  muted: "#526174",
  faint: "#7a8496",
} as const;

export type CertificateKind = "essentials" | "module" | "deep_dive";

export const SIGNATORY = { name: "Esther Okafor", role: "Founder, Buggle Learn" } as const;

/** The short line under the course name. */
export function certificateLine(kind: CertificateKind) {
  if (kind === "essentials") return "Understanding what AI is, how it works, and how to use it safely and wisely.";
  if (kind === "deep_dive") return "Every unit of this Deep Dive course finished.";
  return "Every lesson finished and the module's final check passed.";
}

export const DISCLAIMER = "A certificate of completion, not an accredited qualification.";

export const longDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const fontDir = path.join(process.cwd(), "src/server/fonts");
export const FONT_FILES = {
  serif: "DMSerifDisplay-Regular.ttf",
  brandBold: "BricolageGrotesque-ExtraBold.ttf",
  brand: "BricolageGrotesque-Regular.ttf",
  script: "GreatVibes-Regular.ttf",
  body: "Inter-Regular.ttf",
  bodyBold: "Inter-Bold.ttf",
} as const;
export type FontName = keyof typeof FONT_FILES;

let cache: Promise<Record<FontName, Uint8Array>> | undefined;
export function certificateFonts() {
  cache ??= Promise.all(
    (Object.keys(FONT_FILES) as FontName[]).map(async (k) => [k, new Uint8Array(await readFile(path.join(fontDir, FONT_FILES[k])))] as const),
  ).then((entries) => Object.fromEntries(entries) as Record<FontName, Uint8Array>);
  return cache;
}

/** Whether the serif font can draw every letter of a name; if not, the name is set in Inter instead. */
export function serifCanDraw(fonts: Record<FontName, Uint8Array>, text: string) {
  const font = fontkit.create(fonts.serif);
  return [...text].every((ch) => !ch.trim() || font.hasGlyphForCodePoint(ch.codePointAt(0)!));
}

/** The biggest size, up to `size`, at which `text` fits in `maxWidth` (never under 20). */
export function fitSize(fontBytes: Uint8Array, text: string, size: number, maxWidth: number) {
  const font = fontkit.create(fontBytes);
  const width = (font.layout(text).advanceWidth / font.unitsPerEm) * size;
  return width <= maxWidth ? size : Math.max(20, Math.floor((size * maxWidth) / width));
}

// ---------------------------------------------------------------------------
// The seal, drawn in a 150 x 150 box.

export const SEAL_TEXT = "BUGGLE LEARN · CERTIFIED · BUGGLELEARN.COM · ";

/** The scalloped edge of the seal, as SVG path data. */
export function sealEdge() {
  const points: string[] = [];
  const n = 28;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? 75 : 69;
    const a = (Math.PI * i) / n;
    points.push(`${(75 + r * Math.cos(a)).toFixed(2)} ${(75 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${points.join("L")}Z`;
}

type Cmd = { command: string; args: number[] };

/** The seal's lettering, curved around a circle, as SVG path data (so it draws the same everywhere). */
export function sealLettering(fontBytes: Uint8Array, text = SEAL_TEXT, size = 9.6, radius = 47) {
  const font = fontkit.create(fontBytes);
  const run = font.layout(text);
  const k = size / font.unitsPerEm;
  const advances = run.positions.map((p) => p.xAdvance * k);
  const natural = advances.reduce((a, b) => a + b, 0);
  const spacing = (2 * Math.PI * radius - natural) / run.glyphs.length;
  let along = 0;
  const parts: string[] = [];
  run.glyphs.forEach((glyph, i) => {
    const adv = advances[i];
    const mid = along + adv / 2;
    along += adv + spacing;
    const commands = (glyph.path as unknown as { commands: Cmd[] }).commands;
    if (!commands.length) return;
    // Start on the left and go clockwise over the top, like an SVG textPath.
    const theta = Math.PI + mid / radius;
    const cx = 75 + radius * Math.cos(theta);
    const cy = 75 + radius * Math.sin(theta);
    const rot = theta + Math.PI / 2;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const place = (x: number, y: number) => {
      const lx = x * k - adv / 2;
      const ly = -y * k;
      return `${(cx + lx * cos - ly * sin).toFixed(2)} ${(cy + lx * sin + ly * cos).toFixed(2)}`;
    };
    for (const { command, args } of commands) {
      if (command === "moveTo") parts.push(`M${place(args[0], args[1])}`);
      else if (command === "lineTo") parts.push(`L${place(args[0], args[1])}`);
      else if (command === "quadraticCurveTo") parts.push(`Q${place(args[0], args[1])} ${place(args[2], args[3])}`);
      else if (command === "bezierCurveTo") parts.push(`C${place(args[0], args[1])} ${place(args[2], args[3])} ${place(args[4], args[5])}`);
      else if (command === "closePath") parts.push("Z");
    }
  });
  return parts.join("");
}

/** The book mark in the middle of the seal and the logo: a 36 x 36 box. */
export const BOOK_LEFT = "M7 10.8c4-1 7.3 0 11 2.3v13.4c-3.7-2.3-7-3.3-11-2.3V10.8Z";
export const BOOK_RIGHT = "M29 10.8c-4-1-7.3 0-11 2.3v13.4c3.7-2.3 7-3.3 11-2.3V10.8Z";
export const roundedSquare = (size: number, r: number) =>
  `M${r} 0H${size - r}Q${size} 0 ${size} ${r}V${size - r}Q${size} ${size} ${size - r} ${size}H${r}Q0 ${size} 0 ${size - r}V${r}Q0 0 ${r} 0Z`;

// ---------------------------------------------------------------------------
// The QR code: opens the public page that shows the certificate is real.

/** The QR code as SVG path data in module units, and its size in modules. */
export function qrPath(url: string) {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = modules.size;
  const parts: string[] = [];
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (!modules.get(y, x)) {
        x++;
        continue;
      }
      let end = x;
      while (end < n && modules.get(y, end)) end++;
      parts.push(`M${x} ${y}h${end - x}v1h-${end - x}Z`);
      x = end;
    }
  }
  return { d: parts.join(""), size: n };
}

/** The decoration in each corner, in a 70 x 70 box, for the top-left corner. Others are mirrored. */
export function cornerParts(flipX: boolean, flipY: boolean) {
  const fx = (x: number) => (flipX ? 70 - x : x);
  const fy = (y: number) => (flipY ? 70 - y : y);
  const p = (x: number, y: number) => `${fx(x)} ${fy(y)}`;
  return {
    outer: `M${p(2, 68)}L${p(2, 2)}L${p(68, 2)}`,
    inner: `M${p(12, 68)}L${p(12, 12)}L${p(68, 12)}`,
    diamond: `M${p(23, 13)}L${p(33, 23)}L${p(23, 33)}L${p(13, 23)}Z`,
    dots: [
      [fx(44), fy(12)],
      [fx(12), fy(44)],
    ] as [number, number][],
  };
}
