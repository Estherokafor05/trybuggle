// The certificate PDF and picture: they draw for every kind of certificate,
// long names and titles, and names the serif font can't draw.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { certificatePdf, unprintableCharacters } from "../../src/server/certificate-pdf";
import { certificatePng } from "../../src/server/certificate-image";
import { certificateFonts, certificateLine, fitSize, qrPath, sealLettering, serifCanDraw } from "../../src/server/certificate-design";

const base = { completedOn: new Date("2026-12-05"), code: "BL-E-SH7T-K2QW", verifyUrl: "https://www.bugglelearn.com/verify/BL-E-SH7T-K2QW" };

test("the PDF is one A4 landscape page for every kind and awkward names", async () => {
  for (const [learnerName, moduleTitle, kind] of [
    ["Amara Obi", "AI Literacy Essentials", "essentials"],
    ["Oluwaseun Adebayo-Williams Chukwuemeka Nwachukwu", "Responsible AI for Small Business Owners: A Practical Deep Dive", "deep_dive"],
    ["Nguyễn Thị Minh Khai", "AI Foundations", "module"],
    ["Zoë O'Brien-Ångström", "AI Foundations", undefined],
  ] as const) {
    const bytes = await certificatePdf({ ...base, learnerName, moduleTitle, kind });
    const pdf = await PDFDocument.load(bytes);
    assert.equal(pdf.getPageCount(), 1);
    const { width, height } = pdf.getPage(0).getSize();
    assert.deepEqual([Math.round(width), Math.round(height)], [842, 596]);
    assert.equal(pdf.getTitle(), `${moduleTitle}, Certificate of Completion`);
  }
});

test("the picture draws at the size asked for", async () => {
  const png = await certificatePng({ ...base, learnerName: "Nguyễn Thị Minh Khai", title: "AI Literacy Essentials", kind: "essentials" }, 1);
  const bytes = Buffer.from(await png.arrayBuffer());
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1123, 794]);
});

test("design helpers: fitting, fallback font, wording, seal and QR", async () => {
  const fonts = await certificateFonts();
  assert.equal(fitSize(fonts.serif, "Amara Obi", 72, 860), 72);
  assert.ok(fitSize(fonts.serif, "x".repeat(120), 72, 860) < 72);
  assert.equal(fitSize(fonts.serif, "x".repeat(2000), 72, 860), 20);
  assert.equal(serifCanDraw(fonts, "Zoë Ångström"), true);
  assert.equal(serifCanDraw(fonts, "Nguyễn"), false);
  assert.match(certificateLine("essentials"), /safely/);
  assert.notEqual(certificateLine("module"), certificateLine("deep_dive"));
  assert.match(sealLettering(fonts.brandBold), /^M[\d. ]+/);
  const qr = qrPath(base.verifyUrl);
  assert.ok(qr.size >= 25 && qr.d.startsWith("M0 0h7"));
});

test("names in many alphabets print, and letters no font has are flagged", async () => {
  assert.deepEqual(await unprintableCharacters("Chidiebere Okafor-Núñez"), []);
  assert.deepEqual(await unprintableCharacters("Ελένη Иванова"), []);
  assert.deepEqual(await unprintableCharacters("田中"), ["田", "中"]);
  // Greek and Cyrillic aren't in the serif font, so the name is set in Inter.
  const bytes = await certificatePdf({ ...base, learnerName: "Ελένη Иванова", moduleTitle: "AI Foundations", kind: "module" });
  assert.equal(Buffer.from(bytes).subarray(0, 5).toString(), "%PDF-");
});
