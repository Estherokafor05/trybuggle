// Loads AI for Testers into the lesson builder as a draft Deep Dive course
// (see scripts/ai-for-testers/). Run by the "Update test database" workflow.
// Safe to run again: it only adds chapters the course doesn't have yet.
// Uses DATABASE_URL.
import { loadAiForTesters } from "./ai-for-testers/load";
import { db } from "../src/server/database";

async function main() {
  try {
    const out = await loadAiForTesters();
    if (out.madeCourse) console.log('Made the draft course "AI for Testers" in the Deep Dive.');
    for (const t of out.added) console.log(`Added chapter: ${t}`);
    for (const t of out.kept) console.log(`Already there, left as it is: ${t}`);
  } catch (error) {
    // Report what failed without printing connection details.
    console.error("Loading AI for Testers failed.", error instanceof Error ? error.message : "");
    process.exitCode = 1;
  } finally {
    await db().end();
  }
}

void main();
