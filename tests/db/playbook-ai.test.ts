import assert from "node:assert/strict";
import { test } from "node:test";
import { inputs, parseDraft, validInputs } from "../../src/lib/playbook/assistant";
import { AREAS } from "../../src/lib/playbook/schema";
import { baselineId, keys, searchCheckId, stepTwoKeys } from "../../src/lib/playbook/rules";
import { suggest } from "../../src/server/playbook-ai";

const scores = Object.fromEntries(AREAS.map((area) => [area, "3"]));
const audit = { ...scores, googleResult: "Old role", googleRating: "partly" };
const recommendations = {
  summary: "My profile is old.",
  area1: "linkedin",
  area2: "positioning",
  action1: "Update headline",
  action2: "Clarify role",
};

test("only scores and recorded search findings are shared for the audit", () => {
  const data = inputs("audit", {
    answers: { [keys.name]: "Private", [keys.city]: "City", [stepTwoKeys.problem]: "Private problem" },
    lists: {
      self_scores: AREAS.map((area) => ({ id: baselineId(area), data: { score: 3, notes: "Private note" } })),
      ai_checks: [{ id: searchCheckId("google"), data: { answer: "Old role", accuracy: "partly" } }],
    },
    cycle: 1,
    completed: [],
  });
  assert.deepEqual(data, audit);
  assert.ok(validInputs("audit", data));
  for (const invalid of [
    scores,
    { ...audit, googleResult: " " },
    { ...audit, proof: "6" },
    { ...audit, name: "Private" },
    { ...audit, googleRating: "bad" },
  ]) {
    assert.equal(validInputs("audit", invalid), false);
  }
  assert.equal(validInputs("position", audit), false);
  assert.equal(validInputs("position", { problem: "QA" }), false);
  assert.ok(validInputs("position", { problem: "QA", result1: "Cut defects" }));
});

test("OpenAI receives an isolated structured request with no web tools", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const request = JSON.parse(String(init.body));
    assert.equal(request.tools, undefined);
    assert.equal(request.store, false);
    assert.deepEqual(JSON.parse(request.input), audit);
    assert.deepEqual(request.text.format.schema.properties.area1.enum, AREAS);
    assert.ok(!JSON.stringify(request).includes("fake-secret"));
    return Response.json({
      status: "completed",
      output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(recommendations) }] }],
    });
  });
  assert.deepEqual(await suggest("audit", audit, "fake-secret"), recommendations);
});

test("reject duplicate or unknown recommendations, unexpected properties and incomplete stories", () => {
  assert.equal(parseDraft("audit", { ...recommendations, area1: "positioning" }), null);
  assert.equal(parseDraft("audit", { ...recommendations, area2: "new" }), null);
  assert.equal(parseDraft("audit", { ...recommendations, extra: "ignore" }), null);
  assert.equal(parseDraft("position", { story: "only a story" }), null);
});
