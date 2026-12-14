// Every sentence the Career Visibility Playbook app shows must come from
// content/career-visibility-playbook.md, the playbook's source.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { actions, meta, missingText, stepOne, stepTwo, steps, ui, welcome } from "../src/content/career-playbook.ts";

const markdown = readFileSync(new URL("../content/career-visibility-playbook.md", import.meta.url), "utf8")
  .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links keep their text
  .replace(/\\([[\]_])/g, "$1") // escaped [ ] _
  .replace(/\*+/g, "") // bold and italics
  .replace(/\s+/g, " ");

/** Every learner-facing string, skipping IDs and web addresses. */
function strings(value, path = "") {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((v, i) => strings(v, `${path}[${i}]`));
  return Object.entries(value).flatMap(([k, v]) => (["id", "search", "open"].includes(k) ? [] : strings(v, `${path}.${k}`)));
}

test("every word in the app comes from the playbook file", () => {
  const all = strings({ actions, meta, welcome, steps, stepOne, stepTwo, ui, missingText });
  assert.ok(all.length > 100);
  for (const [path, text] of all) assert.ok(markdown.includes(text), `${path} is not in the playbook file: "${text}"`);
});

test("the app has all 9 steps, in order, titled as in the playbook", () => {
  assert.deepEqual(steps.map((s) => s.n), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  for (const s of steps) assert.ok(markdown.includes(`Step ${s.n}. ${s.title}`), s.title);
});

test("no em dashes in learner copy", () => {
  for (const [path, text] of strings({ actions, meta, welcome, steps, stepOne, stepTwo, ui, missingText })) assert.ok(!text.includes("—"), path);
});
