// Helpers shared by the lesson builder (server) and the lesson pages (browser).

/** "[wrong words|why it's wrong]" in a Spot the mistakes text. */
export const MISTAKE = /\[([^[\]|]{1,300})\|([^[\]|]{1,400})\]/g;

export type SpotPart = { kind: "text"; text: string } | { kind: "mistake"; text: string; why: string };

/** Splits a Spot the mistakes text into plain parts and mistakes. */
export function spotParts(text: string): SpotPart[] {
  const parts: SpotPart[] = [];
  let at = 0;
  for (const m of text.matchAll(MISTAKE)) {
    if (m.index! > at) parts.push({ kind: "text", text: text.slice(at, m.index) });
    parts.push({ kind: "mistake", text: m[1].trim(), why: m[2].trim() });
    at = m.index! + m[0].length;
  }
  if (at < text.length) parts.push({ kind: "text", text: text.slice(at) });
  return parts;
}

export type Point = { x: number; y: number; label: string; body: string };

/** The points of an "Explore a picture" block. */
export function pointsOf(json?: string): Point[] {
  try {
    const list = JSON.parse(json ?? "[]");
    return Array.isArray(list) ? list.filter((p) => p && typeof p.x === "number" && typeof p.y === "number") : [];
  } catch {
    return [];
  }
}
