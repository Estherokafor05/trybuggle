// Loads AI for Testers into the lesson builder as a draft Deep Dive course
// (see scripts/ai-for-testers/). Run by the "Update test database" workflow.
// Safe to run again: it only adds chapters the course doesn't have yet.
// With PUBLISH_AI_FOR_TESTERS=true it also publishes the course in the Deep
// Dive. Uses DATABASE_URL.
import { loadAiForTesters, publishAiForTesters } from "./ai-for-testers/load";
import { db } from "../src/server/database";

// Lessons are filled several at a time (see AT_ONCE in ./ai-for-testers/load).
process.env.DATABASE_POOL_MAX ??= "10";

async function main() {
  try {
    const out = await loadAiForTesters();
    for (const t of out.removedUnfinished) console.log(`Removed a chapter an earlier run didn't finish, to make it again: ${t}`);
    if (out.madeCourse) console.log('Made the draft course "AI for Testers" in the Deep Dive.');
    for (const t of out.added) console.log(`Added chapter: ${t}`);
    for (const t of out.kept) console.log(`Already there, left as it is: ${t}`);
    // Test sites only: the workflow sets this when asked to.
    if (process.env.PUBLISH_AI_FOR_TESTERS === "true") {
      await publishAiForTesters();
      console.log("Published AI for Testers in the Deep Dive, with Chapter 1 free.");
    }
  } catch (error) {
    // Report what failed without printing connection details.
    console.error("Loading AI for Testers failed.", error instanceof Error ? error.message : "");
    process.exitCode = 1;
  } finally {
    await db().end();
  }
}

void main();
