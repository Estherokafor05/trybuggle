// Which addresses the site trusts for sign-in and links.
import assert from "node:assert/strict";
import { test } from "node:test";
import { AUTH_HOSTS, LIVE_ORIGIN, fallbackOrigin, originFor } from "../../src/lib/site-hosts";

test("the live domain, test sites and this computer are trusted", () => {
  const env = {};
  assert.equal(originFor("www.bugglelearn.com", env), "https://www.bugglelearn.com");
  assert.equal(originFor("bugglelearn.com", env), "https://bugglelearn.com");
  assert.equal(originFor("beta.bugglelearn.com", env), "https://beta.bugglelearn.com");
  assert.equal(originFor("trybuggle-git-lms-platform-estherokafor05s-projects.vercel.app", env), "https://trybuggle-git-lms-platform-estherokafor05s-projects.vercel.app");
  assert.equal(originFor("localhost:3000", env), "http://localhost:3000");
  assert.ok(AUTH_HOSTS.includes("www.bugglelearn.com") && AUTH_HOSTS.includes("bugglelearn.com") && AUTH_HOSTS.includes("beta.bugglelearn.com"));
});

test("anything else falls back: the live site on production, the test site elsewhere", () => {
  for (const host of ["evil.example", "bugglelearn.com.evil.example", "evilbugglelearn.com", "", null])
    assert.equal(originFor(host, { VERCEL_ENV: "production" }), LIVE_ORIGIN, String(host));
  assert.equal(originFor("evil.example", { VERCEL_ENV: "preview" }), "https://trybuggle.vercel.app");
  assert.equal(fallbackOrigin("production"), "https://www.bugglelearn.com");
});

test("SITE_URL always wins", () => {
  assert.equal(originFor("localhost:3000", { SITE_URL: "https://www.bugglelearn.com/" }), "https://www.bugglelearn.com");
});
