import { keys, positioningStatement, stepTwoKeys, type PlaybookState } from "./rules";

export function pagesFor(state: PlaybookState, speaker: boolean, quotes: boolean) {
  const { answers: a, lists } = state;
  const bio = String(a.bio || positioningStatement(state) || "");
  const head = [String(a[keys.name] || ""), String(a.contact || "")];
  if (speaker)
    return [
      [
        ...head,
        String(a.shortBio ?? bio),
        String(a.longBio ?? bio + "\n" + a[stepTwoKeys.story]),
        ...(lists.talks ?? []).flatMap(({ data: d }) => [
          String(d.title || ""),
          String(d.kind === "past" ? d.link || "" : d.abstract || ""),
        ]),
      ],
    ];
  const stories = (lists.proof_items ?? [])
    .filter(({ data: d }) => d.in_portfolio === true && (d.public === "yes" || d.public === "anonymised"))
    .sort((a, b) => Number(a.data.position) - Number(b.data.position));
  const cover = [...head, String(a.portfolioHeadline || a.headline || ""), positioningStatement(state) || ""];
  if (quotes)
    for (const { data: d } of lists.endorsers ?? [])
      if (d.status === "received" && d.quote) cover.push("“" + d.quote + "” " + [d.name, d.role].filter(Boolean).join(", "));
  const pages = [cover];
  for (const [index, { data: d }] of stories.entries()) {
    if (index % Math.ceil(stories.length / 3) === 0) pages.push([]);
    pages[pages.length - 1].push(
      String(d.title || "Selected work"),
      ...["context", "challenge", "approach", "result", "lesson"]
        .filter((key) => d[key])
        .map((key) => key[0].toUpperCase() + key.slice(1) + " · " + d[key]),
    );
    if (d.public === "yes" && Array.isArray(d.links)) pages[pages.length - 1].push(...d.links);
  }
  return pages;
}

// Render locally with the browser's fonts so names in different scripts survive export.
export async function download(pages: string[][], speaker: boolean, dark: boolean, photo: string) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(dark ? StandardFonts.TimesRoman : StandardFonts.Helvetica);
  const bold = await pdf.embedFont(dark ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold);
  const colour = dark ? rgb(0.08, 0.14, 0.24) : rgb(0.36, 0.19, 0.74);
  for (const [index, blocks] of pages.entries()) {
    const canvas = document.createElement("canvas");
    canvas.width = 1240;
    canvas.height = 1754;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, 1240, 1754);
    const accent = dark ? "#14233e" : "#5c31bc";
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 1240, 200);
    ctx.fillStyle = "white";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText(speaker ? "SPEAKER KIT" : index ? "SELECTED WORK" : "PORTFOLIO", 96, 116);
    if (photo) {
      const image = new Image();
      image.src = photo;
      await image.decode();
      const edge = Math.min(image.width, image.height);
      ctx.drawImage(image, (image.width - edge) / 2, (image.height - edge) / 2, edge, edge, 980, 20, 160, 160);
    }
    const textLines: { text: string; size: number; y: number; heading: boolean }[] = [];
    let y = 278;
    for (const [i, block] of blocks.entries()) {
      if (!block.trim()) continue;
      const size = i === 0 ? 46 : speaker || blocks.join("").length > 1300 ? 21 : 26;
      ctx.font = (i === 0 ? "bold " : "") + size + "px " + (dark ? "serif" : "sans-serif");
      ctx.fillStyle = i === 0 ? accent : "#162644";
      function line(text: string) {
        if (y > 1630) throw Error("This page is too full. Shorten the text or include fewer items.");
        // Keep standard text selectable. Render only unsupported scripts with system fonts.
        const font = i === 0 ? bold : regular;
        try {
          const width = font.widthOfTextAtSize(text, size);
          textLines.push({ text, size: size * Math.min(1, 1040 / Math.max(1, width)), y, heading: i === 0 });
        } catch {
          ctx.fillText(text, 96, y);
        }
        y += size * 1.36;
      }
      for (const paragraph of block.split("\n")) {
        let current = "";
        for (const word of paragraph.split(/\s+/)) {
          if (ctx.measureText(current + " " + word).width > 1040 && current) {
            line(current);
            current = "";
          }
          if (current) current += " ";
          for (const char of word) {
            if (ctx.measureText(current + char).width > 1040) {
              line(current);
              current = "";
            }
            current += char;
          }
        }
        line(current);
      }
      y += 20;
    }
    ctx.fillStyle = accent;
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("BUGGLE LEARN     /     " + (index + 1) + " OF " + pages.length, 96, 1700);
    const img = await pdf.embedJpg(canvas.toDataURL("image/jpeg", 0.94));
    const page = pdf.addPage([595, 842]);
    page.drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
    for (const line of textLines)
      page.drawText(line.text, {
        x: 46,
        y: 842 - (line.y * 842) / 1754,
        size: (line.size * 595) / 1240,
        font: line.heading ? bold : regular,
        color: line.heading ? colour : rgb(0.09, 0.15, 0.27),
      });
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" }));
  link.download = speaker ? "speaker-kit.pdf" : "portfolio.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
