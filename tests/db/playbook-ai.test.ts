import assert from "node:assert/strict";
import { test } from "node:test";
import { inputs, parseDraft, validInputs } from "../../src/lib/playbook/assistant";
import { AREAS } from "../../src/lib/playbook/schema";
import { baselineId, keys, searchCheckId, stepTwoKeys } from "../../src/lib/playbook/rules";
import { suggest } from "../../src/server/playbook-ai";

const scores = Object.fromEntries(AREAS.map((area) => [area, "3"]));
const audit = { evidence: "google · Old role" };
const recommendations = {
  summary: "My profile is old.",
  area1: "linkedin",
  area2: "positioning",
  action1: "Update headline",
  action2: "Clarify role",
};

test("audit sends just the visible evidence, including for returning learners", () => {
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
    { evidence: " " },
    { ...audit, proof: "6" },
    { ...audit, name: "Private" },
    { ...audit, googleRating: "partly" },
  ]) {
    assert.equal(validInputs("audit", invalid), false);
  }
  assert.equal(validInputs("position", audit), false);
  assert.equal(validInputs("position", { problem: "QA" }), false);
  assert.ok(validInputs("position", { problem: "QA", result1: "Cut defects" }));
});

test("Claude receives an isolated structured request with no web tools", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.anthropic.com/v1/messages");
    const request = JSON.parse(String(init.body));
    assert.equal(request.tools, undefined);
    assert.equal(new Headers(init.headers).get("x-api-key"), "fake-secret");
    assert.equal(new Headers(init.headers).get("anthropic-version"), "2023-06-01");
    assert.equal(request.messages.length, 1);
    assert.deepEqual(JSON.parse(request.messages[0].content), audit);
    assert.deepEqual(request.output_config.format.schema.properties.area1.enum, AREAS);
    assert.ok(!JSON.stringify(request).includes("fake-secret"));
    return Response.json({
      stop_reason: "end_turn",
      content: [{ type: "text", text: JSON.stringify(recommendations) }],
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

test("Claude drafts Step 2 from submitted evidence and rejects truncated replies", async (t) => {
  const evidence = { problem: "Release quality", result1: "Cut incidents by 20%" };
  const draft = {
    audience: "teams",
    outcome: "reduce incidents",
    how: "testing changes",
    proof: "",
    topic1: "Testing",
    topic2: "Quality",
    topic3: "Releases",
    story: "I cut incidents by 20%.",
  };
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.anthropic.com/v1/messages");
    const request = JSON.parse(String(init.body));
    assert.deepEqual(JSON.parse(request.messages[0].content), evidence);
    assert.deepEqual(request.output_config.format.schema.required.sort(), Object.keys(draft).sort());
    return Response.json({
      stop_reason: ++calls === 1 ? "end_turn" : "max_tokens",
      content: [{ type: "text", text: JSON.stringify(draft) }],
    });
  });
  assert.deepEqual(await suggest("position", evidence, "fake-secret"), draft);
  await assert.rejects(suggest("position", evidence, "fake-secret"), /No draft/);
  assert.equal(calls, 2);
});

test("all six legacy results fit the audit without widening unrelated fields", async () => {
  const { TOOLS, parseRecord, AUDIT_LIMIT } = await import("../../src/lib/playbook/schema");
  const data = inputs("audit", {
    answers: {},
    lists: { ai_checks: TOOLS.map((tool) => ({ id: searchCheckId(tool), data: { answer: "x".repeat(3000) } })) },
    cycle: 1,
    completed: [],
  });
  assert.ok(data.evidence.length > 18000);
  assert.ok(validInputs("audit", data));
  const saved = (id: string, value: unknown) =>
    parseRecord({ kind: "answers", id, data: { value }, updatedAt: new Date().toISOString() });
  assert.ok(saved(keys.evidence, data.evidence));
  assert.ok(saved(keys.report, ["x".repeat(700), "proof", "a", "linkedin", "b"]));
  assert.equal(saved(keys.name, data.evidence), null);
  assert.equal(saved(keys.evidence, "a".repeat(AUDIT_LIMIT + 1)), null);
  assert.equal(validInputs("audit", { evidence: "a".repeat(AUDIT_LIMIT + 1) }), false);
});
