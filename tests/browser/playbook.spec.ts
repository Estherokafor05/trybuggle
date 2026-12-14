// The Career Visibility Playbook in a real browser: the Welcome screen, Steps 1 and 2,
// saving as you type, a second device, finishing a step and the dashboard.
// Run the app with NEXT_PUBLIC_CAREER_PLAYBOOK=open and AUTH_RATE_LIMIT=off.
import { localBase, localDatabaseUrl } from "./local-only";
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import postgres from "postgres";

const base = localBase();
const OPEN = process.env.NEXT_PUBLIC_CAREER_PLAYBOOK === "open";
const PASSWORD = "a-long-test-password";
const users: string[] = [];
const emails = new Map<string, string>();
const PLAYBOOK = "/career-visibility-playbook";

async function signIn(context: BrowserContext, id?: string) {
  let email = id ? emails.get(id) : undefined;
  if (!id || !email) {
    email = `qa-playbook-${randomUUID()}@example.com`;
    const signUp = await context.request.post(base + "/api/auth/sign-up/email", {
      headers: { Origin: base },
      data: { name: "Test learner", email, password: PASSWORD },
    });
    expect(signUp.status()).toBe(200);
    id = (await signUp.json()).user.id as string;
    const sql = postgres(localDatabaseUrl(), { max: 1 });
    try {
      await sql`UPDATE auth_user SET "emailVerified" = true WHERE id = ${id}`;
    } finally {
      await sql.end();
    }
    emails.set(id, email);
    users.push(id);
  }
  const res = await context.request.post(base + "/api/auth/sign-in/email", { headers: { Origin: base }, data: { email, password: PASSWORD } });
  expect(res.status()).toBe(200);
  return id;
}

test.afterAll(async () => {
  if (!users.length) return;
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  try {
    // Deleting the learner deletes their playbook too.
    await sql`DELETE FROM learners WHERE id IN ${sql(users)}`;
    await sql`DELETE FROM auth_user WHERE id IN ${sql(users)}`;
  } finally {
    await sql.end();
  }
});

const axe = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
const saved = (page: Page) => expect(page.getByRole("status").filter({ hasText: /^Saved$/ })).toBeVisible({ timeout: 10_000 });

test("the playbook is hidden until it's switched on", async ({ page }) => {
  test.skip(OPEN, "The playbook is open in this build");
  expect((await page.goto(PLAYBOOK))?.status()).toBe(404);
  expect((await page.request.get("/api/playbook")).status()).toBe(404);
});

test("Welcome, Steps 1 and 2 on a phone, saving, a second device, finishing steps", async ({ browser }) => {
  test.skip(!OPEN, "The playbook is hidden in this build (NEXT_PUBLIC_CAREER_PLAYBOOK is not open)");
  test.setTimeout(120_000);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  // Signed out: the Welcome screen, with the 9 milestones and a way to sign up.
  await page.goto(PLAYBOOK);
  await expect(page.getByRole("heading", { name: "Career Visibility Playbook", level: 1 })).toBeVisible();
  await expect(page.getByText("Original concept and method by estyet.")).toBeVisible();
  const milestones = page.getByRole("navigation", { name: "Your 9 milestones" });
  await expect(milestones.getByRole("link")).toHaveCount(1);
  await expect(milestones.getByRole("img", { name: /Step 2 of 9: .*Locked/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Create a free account to start/ })).toHaveCount(4);
  await expect(page.getByRole("link", { name: /Create a free account to start/ }).first()).toHaveAttribute("href", /\/sign-up\?callbackUrl=%2Fcareer-visibility-playbook%2Fstep%2F1/);
  await axe(page);
  await page.goto(`${PLAYBOOK}/step/1`);
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=/);

  // Signed in: Step 1 starts with the name on the account.
  const me = await signIn(context);
  await page.goto(`${PLAYBOOK}/step/1`);
  await expect(page.getByRole("heading", { name: "Audit your visibility today", level: 1 })).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveValue("Test learner");
  await page.getByLabel("Your role").fill("Senior QA Engineer");
  await page.getByLabel("Your city").fill("Leeds");
  await expect(page.getByText("Who is Test learner, Senior QA Engineer in Leeds?")).toBeVisible();

  // Trying to finish too early says what's left.
  await page.getByRole("button", { name: "Mark step complete" }).click();
  await expect(page.locator("div:focus", { hasText: "Still to do before you can finish this step:" })).toBeVisible();
  await expect(page.getByText("Score all 8 areas")).toBeVisible();

  // A guide explains the numbers, and each pick says what it means.
  await expect(page.getByRole("heading", { name: "How to score" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Positioning", exact: true }).getByRole("radio", { name: "4 Nearly" })).toBeVisible();
  await expect(page.getByLabel("Notes: Positioning")).toHaveAccessibleDescription("Why this number? What you already have, and what is missing.");

  // Score all 8 areas; the two lowest become the priorities.
  await expect(page.getByText("Score all eight areas to see your two lowest scores.")).toBeVisible();
  const scores: [string, string][] = [
    ["Positioning", "3"],
    ["Proof of work", "1"],
    ["LinkedIn profile", "4"],
    ["Other online presence", "2"],
    ["AI findability", "2"],
    ["Content", "5"],
    ["Network", "4"],
    ["Speaking and media", "3"],
  ];
  for (const [area, score] of scores) await page.getByRole("group", { name: area, exact: true }).getByRole("radio", { name: new RegExp(`^${score} `) }).check();
  await expect(page.getByText("1 Invisible: none of it is in place yet.")).toBeVisible();
  await expect(page.getByText("4 Nearly: most of it is in place.")).toHaveCount(2);
  await page.getByLabel("Notes: Proof of work").fill("Nothing public yet.");
  const priorities = page.getByRole("region", { name: "Your two lowest scores" });
  await expect(priorities.getByRole("listitem")).toHaveText(["Proof of work1/5", "Other online presence2/5"]);

  // The search test: tools open in a new tab; answers and accuracy are recorded.
  await expect(page.getByRole("link", { name: "Search Google" })).toHaveAttribute("href", /google\.com\/search\?q=Who%20is%20Test%20learner/);
  await expect(page.getByRole("link", { name: "Open ChatGPT" })).toHaveAttribute("target", "_blank");
  for (const tool of ["Google", "LinkedIn", "ChatGPT"]) {
    await page.getByLabel(`What came up: ${tool}`).fill(`${tool}: only an old conference page.`);
    await page.getByRole("group", { name: `How accurate was it? ${tool}` }).getByRole("radio", { name: "Partly" }).check();
  }
  await expect(page.getByText("Record what at least two AI assistants said")).toBeVisible();
  await page.getByRole("group", { name: "How accurate was it? Gemini" }).getByRole("radio", { name: "Nothing found" }).check();
  await page.getByLabel(/What did the search test show/).fill("Hardly anything, and my role was out of date.");
  await saved(page);
  await axe(page);

  // Answers survive a reload, and reach a second device.
  await page.reload();
  await expect(page.getByLabel("Your city")).toHaveValue("Leeds");
  await expect(page.getByRole("group", { name: "Proof of work", exact: true }).getByRole("radio", { name: /^1 / })).toBeChecked();
  const laptop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await signIn(laptop, me);
  const other = await laptop.newPage();
  await other.goto(`${PLAYBOOK}/step/1`);
  await expect(other.getByLabel("Your role")).toHaveValue("Senior QA Engineer");
  await expect(other.getByLabel("What came up: Google")).toHaveValue("Google: only an old conference page.");
  await laptop.close();

  // Finishing Step 1 opens Step 2; Step 3 stays locked.
  await page.getByRole("button", { name: "Mark step complete" }).click();
  await expect(page.getByText("Step 1 complete. Step 2 is now open.")).toBeVisible();
  await expect(milestones.getByRole("link", { name: /Step 1 of 9: .*Complete/ })).toBeVisible();
  await page.getByRole("link", { name: /Go to Step 2/ }).click();
  await expect(page.getByRole("heading", { name: "Define your positioning and narrative", level: 1 })).toBeVisible();
  await page.goto(`${PLAYBOOK}/step/3`);
  await expect(page.getByText("Finish Step 2 to unlock this step.")).toBeVisible();

  // Step 2: positioning. The statement fills in as the blanks do.
  await page.goto(`${PLAYBOOK}/step/2`);
  await page.getByRole("textbox", { name: /2\.1 Your problem and audience/ }).fill("I help fintech teams ship without late-night rollbacks.");
  await page.getByLabel("Result 1", { exact: true }).fill("Cut release defects by 40%");
  await page.getByLabel("Result 2", { exact: true }).fill("Built a test suite used by 6 teams");
  await page.getByRole("button", { name: "Mark step complete" }).click();
  await expect(page.getByText("List at least 3 results")).toBeVisible();
  await page.getByLabel("Result 3", { exact: true }).fill("Trained 12 testers");
  await page.getByRole("textbox", { name: /2\.3 Your unfair advantage/ }).fill("Tester who spent 4 years in payments compliance");
  await expect(page.getByText("Fill in all four blanks to see your statement.")).toBeVisible();
  await page.getByLabel("Audience", { exact: true }).fill("fintech teams");
  await page.getByLabel("Outcome", { exact: true }).fill("release with confidence");
  await page.getByLabel("How you do it", { exact: true }).fill("risk-based testing");
  await page.getByLabel("Proof", { exact: true }).fill("two UK banks");
  await expect(page.getByText("I help fintech teams to release with confidence by risk-based testing. I have done this at two UK banks.")).toBeVisible();
  for (const [n, topic] of [[1, "Risk-based testing"], [2, "Testing payments"], [3, "AI in QA"]] as const)
    await page.getByLabel(`Topic ${n}`, { exact: true }).fill(topic);
  await page.getByRole("textbox", { name: /2\.6 Your career story/ }).fill("I started in support, found the bugs nobody else did, and now lead QA.");
  await saved(page);
  await axe(page);
  await page.reload();
  await expect(page.getByLabel("Topic 2", { exact: true })).toHaveValue("Testing payments");
  await page.getByRole("button", { name: "Mark step complete" }).click();
  await expect(page.getByText("Step 2 complete. Step 3 is now open.")).toBeVisible();

  // The dashboard shows progress and the next action.
  await page.goto(`${PLAYBOOK}/dashboard`);
  await expect(page.getByText("2 of 9 steps complete")).toBeVisible();
  await expect(page.getByRole("link", { name: /Continue Step 3: Build your proof-of-work portfolio/ })).toBeVisible();
  await axe(page);

  // Signing out clears the copy kept on this device.
  expect(await page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("cvp:")))).toBe(true);
  await page.goto("/account");
  await page.getByRole("button", { name: /Sign out|Log out/ }).first().click();
  await page.waitForURL((url) => url.pathname === "/");
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("cvp:")))).toBe(false);
  await context.close();
});

test("Step 1 works at 200% zoom and by keyboard", async ({ browser }) => {
  test.skip(!OPEN, "The playbook is hidden in this build (NEXT_PUBLIC_CAREER_PLAYBOOK is not open)");
  // 200% zoom on a 1280px screen leaves 640 CSS pixels.
  const context = await browser.newContext({ viewport: { width: 640, height: 450 } });
  await signIn(context);
  const page = await context.newPage();
  await page.goto(`${PLAYBOOK}/step/1`);
  await expect(page.getByRole("heading", { name: "Audit your visibility today", level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  // Scores can be chosen with the keyboard: arrow keys move within an area.
  const positioning = page.getByRole("group", { name: "Positioning", exact: true });
  await positioning.getByRole("radio", { name: /^1 / }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await expect(positioning.getByRole("radio", { name: /^2 / })).toBeChecked();
  await axe(page);
  await context.close();
});

test("AI help shares only selected step inputs and saves reviewed edits", async ({ page, context }) => {
  test.skip(!OPEN);
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(context);
  const endpoint = "/api/playbook/suggest";
  const headers = { Origin: base };
  const position = { task: "position", data: { problem: "Payments QA", result1: "Cut defects" } };
  expect((await context.request.post(endpoint, { headers, data: position })).status()).toBe(403);
  expect((await context.request.post(endpoint, { headers, data: { task: "audit", data: { name: "Private" } } })).status()).toBe(400);
  const calls: {task: string; data: Record<string,string>}[] = [];
  await page.route(endpoint, async route => {
    const body = route.request().postDataJSON();
    calls.push(body);
    if (calls.length === 1) return route.fulfill({ status: 503, json: {} });
    await route.fulfill({ json: body.task === "audit" ?
      { summary: "My old role is still listed.", area1: "linkedin", area2:"proof", action1: "Refresh your headline.", action2: "Share a case study." } :
      { audience: "banks", outcome: "reduce risk", how: "testing payments", proof: "", topic1: "Risk", topic2: "Quality", topic3: "Payments", story: "I test payments." } });
  });
  await page.goto(PLAYBOOK + "/step/1");
  await page.getByLabel("Your role").fill("Private role");
  await page.getByLabel("Your city").fill("Private city");
  await page.getByLabel("Notes: Positioning").fill("Private note");
  const order = await page.locator("main h2").allTextContents();
  expect(order).toContain("Run the search test.");
  expect(order.indexOf("Run the search test.")).toBeLessThan(order.indexOf("Your score (1-5)"));
  for (const group of await page.getByRole("region", {name:"Your score (1-5)"}).getByRole("group").all())
    await group.getByRole("radio", { name: /^3 / }).check();
  await page.getByLabel("What came up: Google").fill("Old role");
  for (const tool of ["Google", "LinkedIn", "ChatGPT", "Gemini"])
    await page.getByRole("group", { name: "How accurate was it? " + tool }).getByRole("radio", { name: "Partly" }).check();
  const generate = page.getByRole("button", { name: /Analyse my visibility|Draft my story and statement/ });
  const apply = page.getByRole("button", { name: "Use selected answers" });
  const panel = page.locator("#ai-help");
  await expect(panel.getByText(/sends the answers listed here to Anthropic’s Claude/)).toBeVisible();
  await panel.getByText("Review what you’ll share").click();
  await expect(panel.getByText("Old role")).toBeVisible();
  expect(calls).toHaveLength(0);
  await generate.click();
  await expect(panel.getByText(/AI help is unavailable/)).toBeVisible();
  expect(JSON.stringify(calls)).not.toMatch(/Private|Test learner/);
  expect(calls[0].data.googleResult).toBe("Old role");
  await generate.click();
  await expect(panel.getByLabel("First area and next action", {exact:true})).toHaveValue(/LinkedIn profile .*Refresh your headline/s);
  await panel.getByRole("textbox").first().fill("An outdated role.");
  await apply.click();
  await expect(page.getByLabel(/What did the search test show/)).toHaveValue("An outdated role.");
  await page.getByRole("button", { name: "Mark step complete" }).click();
  await page.getByRole("link", { name: /Go to Step 2/ }).click();
  await page.getByRole("textbox", { name: /2\.1 Your problem/ }).fill("Payments QA");
  await page.getByLabel("Result 1", { exact: true }).fill("Cut defects");
  await page.getByLabel("Audience", { exact: true }).fill("my teams");
  await generate.click();
  await expect(panel.getByRole("checkbox").first()).not.toBeChecked();
  expect(calls[2]).toEqual(position);
  await page.getByLabel("Result 1", { exact: true }).fill("Cut defects by 20%");
  await expect(apply).toHaveCount(0);
  await panel.getByRole("button", { name: "Generate again" }).click();
  await panel.getByLabel("Career story", { exact: true }).fill("I help payments teams.");
  await axe(page);
  await apply.click();
  await saved(page);
  await page.reload();
  await expect(page.getByLabel("Audience", { exact: true })).toHaveValue("my teams");
  await expect(page.getByLabel("Topic 3", { exact: true })).toHaveValue("Payments");
  await expect(page.getByRole("textbox", { name: /2\.6 Your career story/ })).toHaveValue("I help payments teams.");
});
