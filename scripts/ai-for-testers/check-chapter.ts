// Checks one chapter of AI for Testers against the lesson builder's own rules,
// in an in-memory database, without touching any real database.
//
//   npx tsx scripts/ai-for-testers/check-chapter.ts chapter-3
//
// Prints each unit with its steps, blocks and questions, or the first thing
// the builder would refuse.
import { readdir, readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import type { Chapter } from "./types";

async function main() {
  const name = process.argv[2];
  if (!name || !/^chapter-\d+$/.test(name)) throw new Error("Name a chapter file, e.g. chapter-3");
  const mod = (await import(`./${name}.ts`)) as Record<string, Chapter>;
  const chapter = Object.values(mod).find((v) => v && typeof v === "object" && "units" in v);
  if (!chapter) throw new Error(`${name}.ts doesn't export a chapter`);

  // Every question, checked the way the builder's question editor checks them.
  for (const unit of chapter.units)
    for (const [i, q] of unit.check.entries()) {
      const where = `${unit.title}, question ${i + 1}`;
      if (q.prompt.length < 5 || q.prompt.length > 500) throw new Error(`${where}: question must be 5 to 500 characters`);
      if (q.options.length < 2 || q.options.length > 6) throw new Error(`${where}: 2 to 6 answers`);
      if (q.options.some((o) => o.length > 200)) throw new Error(`${where}: answers must be 200 characters or fewer`);
      if (new Set(q.options.map((o) => o.toLowerCase())).size !== q.options.length) throw new Error(`${where}: two answers are the same`);
      if (!(q.correct >= 0 && q.correct < q.options.length)) throw new Error(`${where}: the right answer is out of range`);
      if (q.explanation.length < 10 || q.explanation.length > 1000) throw new Error(`${where}: explanation must be 10 to 1000 characters`);
    }

  const db = await PGlite.create();
  const dir = new URL("../../migrations/", import.meta.url);
  for (const file of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) await db.exec(await readFile(new URL(file, dir), "utf8"));
  const port = 64000 + Math.floor(Math.random() * 1000);
  const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
  await server.start();
  process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  process.env.DATABASE_POOL_MAX = "1";
  try {
    const { loadAiForTesters } = await import("./load");
    await loadAiForTesters([chapter]);
    console.log(`OK: "${chapter.title}"`);
    for (const u of chapter.units) {
      const blocks = u.steps.reduce((n, s) => n + s.blocks.length + 1, 0);
      console.log(`  ${u.title} · ${u.minutes} min${u.computerOnly ? " · needs a computer" : ""} · ${u.steps.length} steps · ${blocks} blocks · ${u.check.length} questions`);
    }
  } finally {
    const { db: sql } = await import("../../src/server/database");
    await sql().end();
    await server.stop();
    await db.close();
  }
}

main().catch((e) => {
  console.error("NOT OK:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
