// The admin area in a real browser: first set-up, the authenticator app,
// signing in with a code, the course editor, invites, and keeping admins and
// learners apart. Run the app with AUTH_RATE_LIMIT=off and
// ADMIN_SETUP_KEY=browser-test-set-up-key-123.
import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { localBase, localDatabaseUrl } from "./local-only";
import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";

process.loadEnvFile(".env.local");
const base = localBase();
const SETUP_KEY = "browser-test-set-up-key-123";
const PASSWORD = "a-long-admin-password";
const sql = postgres(localDatabaseUrl(), { max: 1 });
// This local test database is wiped of admins on purpose; the live one refuses that.
const allowWipe = () => sql`SELECT set_config('buggle.allow_admin_wipe', 'on', false)`;

test.afterAll(async () => {
  await allowWipe();
  await sql`DELETE FROM admin_user`;
  await sql`DELETE FROM admin_setup`;
  await sql`DELETE FROM admin_invites`;
  await sql`UPDATE assessments SET pass_percent = 70, max_attempts = NULL, shuffle_options = false`;
  await sql`UPDATE learner_prices SET amount = 0, active = false`;
  await sql`DELETE FROM discount_codes WHERE code = 'FRIENDS50'`;
  await sql`DELETE FROM organisations WHERE name LIKE 'Admin Test Org%'`;
  await sql`DELETE FROM support_tickets WHERE subject LIKE 'Admin test:%'`;
  await sql`DELETE FROM lesson_feedback WHERE comment LIKE 'Admin test:%'`;
  await sql`DELETE FROM admin_email_prefs`;
  await sql.end();
});

const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const axe = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

test("admins are separate, set up with an authenticator app, and can change check settings and invite others", async ({ browser }) => {
  test.setTimeout(120_000);
  await sql`DELETE FROM admin_user`;
  await sql`DELETE FROM admin_setup`;
  await sql`DELETE FROM admin_invites`;

  // Nobody can sign up as an admin: admin accounts come only from an invite (or the very first set-up).
  const signUp = await (await browser.newContext()).request.post(base + "/api/admin-auth/sign-up/email", {
    headers: { Origin: base },
    data: { name: "Intruder", email: `qa-intruder-${randomUUID()}@example.com`, password: PASSWORD },
  });
  expect(signUp.ok()).toBe(false);
  expect((await sql`SELECT count(*)::int AS n FROM admin_user`)[0].n).toBe(0);

  // Signed out, or signed in as a learner: the admin area isn't there ("Page not found");
  // the sign-in page itself only accepts admin accounts.
  const learner = await browser.newContext();
  const email = `qa-learner-${randomUUID()}@example.com`;
  const { user } = await (await learner.request.post(base + "/api/auth/sign-up/email", {
    headers: { Origin: base },
    data: { name: "Learner", email, password: PASSWORD },
  })).json();
  await sql`UPDATE auth_user SET "emailVerified" = true WHERE id = ${user.id}`;
  await learner.request.post(base + "/api/auth/sign-in/email", { headers: { Origin: base }, data: { email, password: PASSWORD } });
  const learnerPage = await learner.newPage();
  for (const path of ["/admin", "/admin/course", "/admin/learners"]) {
    const response = await learnerPage.goto(base + path);
    expect(response?.status()).toBe(404);
    await expect(learnerPage.getByRole("heading", { name: "We couldn't find that page" })).toBeVisible();
  }
  await learnerPage.goto(base + "/admin/sign-in");
  await learnerPage.getByLabel("Email").fill(email);
  await learnerPage.getByLabel("Password").fill(PASSWORD);
  await learnerPage.getByRole("button", { name: "Continue" }).click();
  await expect(learnerPage.getByText("That email and password don't match an admin account.")).toBeVisible();
  await learner.close();

  // First admin, on a phone.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const adminEmail = `qa-admin-${randomUUID()}@example.com`;
  await page.goto(base + "/admin/setup");
  await expect(page.getByRole("heading", { name: "Set up the first admin" })).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await axe(page);
  await page.getByLabel("Set-up key").fill("the-wrong-key-the-wrong-key");
  await page.getByLabel("Your name").fill("Ada Admin");
  await page.getByLabel("Your email").fill(adminEmail);
  await page.getByLabel("Choose a password").fill(PASSWORD);
  await page.getByLabel("Type the password again").fill(PASSWORD);
  await page.getByRole("button", { name: "Create the first admin" }).click();
  await expect(page.getByText("That set-up key isn't right.")).toBeVisible();
  await page.getByLabel("Set-up key").fill(SETUP_KEY);
  await page.getByLabel("Your name").fill("Ada Admin");
  await page.getByLabel("Your email").fill(adminEmail);
  await page.getByLabel("Choose a password").fill(PASSWORD);
  await page.getByLabel("Type the password again").fill(PASSWORD);
  await page.getByRole("button", { name: "Create the first admin" }).click();

  // Straight on to the authenticator app; nothing else opens until it's set up.
  await expect(page).toHaveURL(`${base}/admin/security?step=app`);
  await expect(page.getByRole("heading", { name: "Step 2 of 2: set up your authenticator app" })).toBeVisible();
  // Until then, the password alone can't sign in anywhere.
  const elsewhere = await browser.newContext();
  const elsewherePage = await elsewhere.newPage();
  await elsewherePage.goto(base + "/admin/sign-in");
  await elsewherePage.getByLabel("Email").fill(adminEmail);
  await elsewherePage.getByLabel("Password").fill(PASSWORD);
  await elsewherePage.getByRole("button", { name: "Continue" }).click();
  await expect(elsewherePage.getByText(/never finished setting up its authenticator app/)).toBeVisible();
  expect((await elsewhere.cookies(base)).some((c) => /buggle-admin\.session_token$/.test(c.name))).toBe(false);
  await elsewhere.close();
  // The refused sign-in left no session behind; only the set-up one is still open.
  expect((await sql`SELECT count(*)::int AS n FROM admin_session s JOIN admin_user u ON u.id = s."userId" WHERE u.email = ${adminEmail}`)[0].n).toBe(1);
  await page.goto(base + "/admin/course");
  await expect(page).toHaveURL(`${base}/admin/security`, { timeout: 10_000 });
  await page.getByLabel("Your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("img", { name: "QR code for your authenticator app" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Backup codes" }).getByRole("listitem")).toHaveCount(10);
  const key = (await page.locator("span.font-mono").first().textContent())!.trim();
  const code = () => createOTP(base32.decode(key), { digits: 6, period: 30 }).totp();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Turn it on" }).click();
  await expect(page.getByText(/That code didn't match/)).toBeVisible();
  await page.getByLabel("6-digit code").fill(await code());
  await page.getByRole("button", { name: "Turn it on" }).click();
  await expect(page.getByText("Your authenticator app is set up.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Welcome back, Ada" })).toBeVisible();
  // On a phone, a short note says the admin area is made for a computer.
  await expect(page.getByText("The admin area works best on a computer.")).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // Admin and learner cookies are separate.
  const cookies = await context.cookies(base);
  expect(cookies.some((c) => /^(__Secure-)?buggle-admin\.session_token$/.test(c.name))).toBe(true);
  expect(cookies.some((c) => /better-auth/.test(c.name))).toBe(false);

  // The overview charts each have their numbers as a table for screen readers.
  await expect(page.getByRole("heading", { name: "New learners" })).toBeVisible();
  await expect(page.locator("table caption", { hasText: "New learners per day" })).toHaveCount(1);
  await expect(page.getByRole("list", { name: /How far learners get/ })).toBeVisible();

  // Search from the top bar finds a learner by email.
  await page.getByRole("searchbox", { name: /Search learners/ }).fill(email);
  await page.getByRole("searchbox", { name: /Search learners/ }).press("Enter");
  await expect(page.getByRole("heading", { name: "Learners" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(email) })).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // Course editor: change Lesson 1's pass mark and tries. On a phone the menu slides out.
  await page.getByRole("button", { name: "Open the menu" }).click();
  await expect(page.getByRole("dialog", { name: "Admin menu" })).toBeVisible();
  await page.getByRole("navigation", { name: "Admin menu" }).getByRole("link", { name: "Essentials course" }).click();
  await expect(page.getByRole("heading", { name: "Essentials course", level: 1 })).toBeVisible();
  await page.locator("#check-what-counts-as-ai summary").click();
  const editor = page.locator("#check-what-counts-as-ai");
  await editor.getByLabel("Pass mark (%)").fill("0");
  await editor.getByRole("button", { name: /Save/ }).click();
  await expect(editor.getByLabel("Pass mark (%)")).toHaveJSProperty("validity.valid", false);
  await editor.getByLabel("Pass mark (%)").fill("80");
  await editor.getByLabel(/Tries allowed/).fill("3");
  await editor.getByRole("button", { name: /Save/ }).click();
  await expect(page.getByText(/Saved. The new settings apply/)).toBeVisible();
  const [row] = await sql`SELECT pass_percent, max_attempts FROM assessments WHERE legacy_key = 'what-counts-as-ai'`;
  expect([row.pass_percent, row.max_attempts]).toEqual([80, 3]);
  await expect(page.locator("#check-what-counts-as-ai summary")).toContainText("pass 80% · 3 tries");
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // Edit Lesson 1's questions: a wrong save keeps what was typed; a good one saves.
  const [lesson1] = await sql`SELECT id FROM assessments WHERE legacy_key = 'what-counts-as-ai'`;
  const before = await sql`SELECT key, position, prompt, options, correct_option, explanation FROM assessment_questions WHERE assessment_id = ${lesson1.id} ORDER BY position`;
  try {
    await page.goto(base + "/admin/course");
    await page.locator("#check-what-counts-as-ai summary").click();
    await page.getByRole("link", { name: /Edit the questions and explanations/ }).first().click();
    await expect(page.getByRole("group", { name: "Question 1" })).toBeVisible();
    const q1 = page.getByRole("group", { name: "Question 1" });
    await q1.getByLabel("Explanation (shown when a learner asks Buggle)").fill("Short");
    await page.getByRole("button", { name: "Save all questions" }).click();
    await expect(page.getByText(/Question 1: write an explanation/)).toBeVisible();
    await expect(q1.getByLabel("Explanation (shown when a learner asks Buggle)")).toHaveValue("Short");
    await q1.getByLabel("Explanation (shown when a learner asks Buggle)").fill("An edited explanation from the admin test.");
    await page.getByRole("button", { name: "Save all questions" }).click();
    await expect(page.getByText(/Questions saved/)).toBeVisible();
    const [row] = await sql`SELECT explanation FROM assessment_questions WHERE assessment_id = ${lesson1.id} ORDER BY position LIMIT 1`;
    expect(row.explanation).toBe("An edited explanation from the admin test.");
    expect(await noOverflow(page)).toBe(true);
    await axe(page);
  } finally {
    await sql`DELETE FROM assessment_questions WHERE assessment_id = ${lesson1.id}`;
    for (const q of before)
      await sql`INSERT INTO assessment_questions(assessment_id, key, position, prompt, options, correct_option, explanation)
        VALUES(${lesson1.id}, ${q.key}, ${q.position}, ${q.prompt}, ${sql.json(q.options)}, ${q.correct_option}, ${q.explanation})`;
    await sql`UPDATE assessments SET questions_edited_at = NULL, questions_edited_by = NULL, question_count = ${before.length} WHERE id = ${lesson1.id}`;
  }

  // An Essentials lesson that isn't in the course files yet, built in the lesson builder.
  const ep32 = "mum-its-me";
  try {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(base + "/admin/course");
    const row = page.locator(`#lesson-${ep32}`);
    await expect(row.getByText("Not made yet")).toBeVisible();
    await expect(page.locator("#lesson-the-volunteer-list").getByText("Made in the course files")).toBeVisible();
    await axe(page);
    await row.getByRole("button", { name: /Build in the lesson builder/ }).click();
    await expect(page.getByRole("heading", { name: /Episode 3.2 of the Essentials course · hidden from learners/ })).toBeVisible();
    // It can't be shown to learners while it's empty.
    await page.getByRole("button", { name: "Show to learners" }).click();
    await expect(page.getByText("Add some content to the lesson before showing it to learners.")).toBeVisible();
    await page.getByRole("form", { name: "Add a block" }).getByRole("button", { name: /^Explain it/ }).click();
    const explain = page.getByRole("listitem", { name: "Block 1: Explain it" });
    await explain.getByLabel(/^Key idea/).fill("A cloned voice can sound exactly like someone you love.");
    await explain.getByLabel(/^Explanation/).fill("A few seconds of someone's voice is enough to copy it.");
    await expect(explain.getByText("All changes saved")).toBeVisible();
    // Nor without its knowledge check: every Essentials lesson ends with one.
    await page.getByRole("button", { name: "Show to learners" }).click();
    await expect(page.getByText(/Add a knowledge check before showing the lesson/)).toBeVisible();
    const check = page.locator("#check");
    await check.getByLabel("Question", { exact: true }).fill("A call sounds like your mum asking for money. What do you do first?");
    await check.getByLabel("Answer 1", { exact: true }).fill("Hang up and call her back on her usual number");
    await check.getByLabel("Answer 2", { exact: true }).fill("Send the money quickly");
    await check.getByLabel("Answer 1 is the right one").check();
    await check.getByLabel(/^Explanation/).fill("Check through a number you already know before you act.");
    await check.getByRole("button", { name: "Save all questions" }).click();
    await expect(page.getByText("Knowledge check saved.")).toBeVisible();
    await page.getByRole("button", { name: "Show to learners" }).click();
    await expect(page.getByText(/Lesson switched on/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Episode 3.2 of the Essentials course · learners can see it/ })).toBeVisible();
    await axe(page);
    // Its check is the Essentials check for that lesson, so the Essentials tab shows its settings too.
    await page.goto(base + "/admin/course");
    await expect(row.getByText("Made in the builder · learners can see it")).toBeVisible();
    await expect(page.locator(`#check-${ep32} summary`)).toContainText("1 questions · pass 70%");

    // A learner takes it like any other episode, and it counts towards their progress.
    const taker = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await taker.request.post(base + "/api/auth/sign-in/email", { headers: { Origin: base }, data: { email, password: PASSWORD } });
    const t = await taker.newPage();
    await t.goto(base + "/modules/staying-safe-with-ai");
    await t.getByRole("main").getByRole("link", { name: "Mum, It's Me", exact: true }).first().click();
    await expect(t.getByRole("heading", { name: "Mum, It's Me", level: 1 })).toBeVisible();
    await expect(t.getByText("A cloned voice can sound exactly like someone you love.")).toBeVisible();
    await t.getByRole("button", { name: "Open the knowledge check" }).click();
    await t.getByLabel("Hang up and call her back on her usual number").check();
    await t.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(t.getByText("Knowledge check passed", { exact: true })).toBeVisible();
    await axe(t);
    expect(await noOverflow(t)).toBe(true);
    const [attempt] = await sql`SELECT passed FROM assessment_attempts WHERE learner_id = ${user.id} AND lesson_slug = ${ep32}`;
    expect(attempt.passed).toBe(true);
    await taker.close();

    // Hidden again: learners no longer see it.
    await page.goto(base + "/admin/course");
    await row.getByRole("button", { name: /Hide from learners/ }).click();
    await expect(page.getByText(/Lesson hidden from learners/)).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
  } finally {
    await sql`DELETE FROM assessment_attempts WHERE lesson_slug = ${ep32}`;
    await sql`DELETE FROM content_blocks WHERE item_id IN (SELECT item_id FROM essentials_lessons WHERE slug = ${ep32})`;
    await sql`DELETE FROM assessments WHERE legacy_key = ${ep32}`;
    await sql`DELETE FROM essentials_lessons WHERE slug = ${ep32}`;
  }

  // The forum moderation page opens.
  await page.goto(base + "/admin/forum");
  await expect(page.getByRole("heading", { name: "Forum", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Reports waiting/ })).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // Organisation plan prices.
  await page.goto(base + "/admin/organisations");
  await expect(page.getByRole("heading", { name: "Plans and prices" })).toBeVisible();
  await expect(page.getByText(/Stripe not set up/)).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // Pricing: a price, the launch offer, a discount code.
  await page.goto(base + "/admin/pricing");
  await expect(page.getByRole("heading", { name: "Pricing", level: 1 })).toBeVisible();
  const coursePrice = page.getByRole("group", { name: /One course/ });
  await coursePrice.getByLabel("Price in USD").fill("29");
  await coursePrice.getByLabel("Offer this").check();
  await page.getByRole("button", { name: "Save learner prices" }).click();
  await expect(page.getByText(/New prices and offers apply/)).toBeVisible();
  await expect(coursePrice.getByText("Now: $29.00")).toBeVisible();
  await page.getByLabel("Code", { exact: true }).fill("friends50");
  await page.getByLabel("Percent off").last().fill("50");
  await page.getByRole("button", { name: "Save code" }).click();
  await expect(page.getByRole("button", { name: "Switch off FRIENDS50" })).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  // Lesson feedback and the weekly report.
  await sql`DELETE FROM lesson_feedback WHERE comment LIKE 'Admin test:%'`;
  await sql`INSERT INTO lesson_feedback(learner_id, course, module_slug, lesson_slug, lesson_title, helpful, comment)
    VALUES(${user.id}, 'ai-literacy', 'ai-foundations', 'ai-in-your-day', 'AI Is Already in Your Day', false, 'Admin test: the quiz felt rushed.')
    ON CONFLICT DO NOTHING`;
  await page.goto(base + "/admin/feedback");
  await expect(page.getByRole("heading", { name: "Lesson feedback", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /AI Is Already in Your Day/ }).first().click();
  await expect(page.getByText("Admin test: the quiz felt rushed.")).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  await page.goto(base + "/admin/report");
  await expect(page.getByRole("heading", { name: "How we're doing", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Where learners stop" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Week by week", exact: true }).getByRole("row")).toHaveCount(9);
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  await page.goto(base + "/admin/payments");
  await expect(page.getByRole("heading", { name: "Payments", level: 1 })).toBeVisible();
  await axe(page);

  // The learners list: a quick filter, then the table (cards on a phone).
  await page.goto(base + "/admin/learners");
  await page.getByRole("navigation", { name: "Quick filters" }).getByRole("link", { name: /New this week/ }).click();
  await expect(page.getByRole("heading", { name: "New this week" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(email) })).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // One learner, everything: settings, access, and changes an admin can make.
  await page.goto(base + `/admin/learners/${encodeURIComponent(user.id)}`);
  await expect(page.getByRole("heading", { name: "Account and settings" })).toBeVisible();
  await expect(page.getByText("Email and password", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Give access" }).click();
  await expect(page.getByText("Access given.")).toBeVisible();
  await expect(page.getByText(/Given by an admin · for good/)).toBeVisible();
  await page.getByRole("button", { name: /End access/ }).click();
  await expect(page.getByText("Access ended.")).toBeVisible();
  await page.getByRole("button", { name: "Hide from leaderboards" }).click();
  await expect(page.getByText("Hidden from leaderboards.")).toBeVisible();
  // Their activity: the sign-in, and what admins did to the account.
  const learnerActivity = page.locator("#activity");
  await expect(learnerActivity.getByText("Signed in", { exact: true }).first()).toBeVisible();
  await expect(learnerActivity.getByText("with Email and password").first()).toBeVisible();
  await expect(learnerActivity.getByText("Hid a learner from leaderboards")).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // One organisation: members, a plan given without payment, and its name.
  const [org] = await sql`INSERT INTO organisations(slug, name, created_by) VALUES(${`qa-admin-org-${randomUUID().slice(0, 6)}`}, 'Admin Test Org', ${user.id}) RETURNING id`;
  await sql`INSERT INTO organisation_members(org_id, user_id, role) VALUES(${org.id}, ${user.id}, 'owner')`;
  await page.goto(base + "/admin/organisations");
  await page.getByRole("link", { name: "Admin Test Org" }).click();
  await expect(page.getByRole("heading", { name: "Members (1)" })).toBeVisible();
  await page.getByRole("button", { name: "Save plan" }).click();
  await expect(page.getByText("Plan saved.")).toBeVisible();
  await expect(page.getByText(/given by an admin/)).toBeVisible();
  await page.getByLabel("Organisation name").fill("Admin Test Org Renamed");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("heading", { name: "Admin Test Org Renamed", level: 1 })).toBeVisible();
  await expect(page.locator("#activity").getByText("Renamed an organisation")).toBeVisible();
  await expect(page.locator("#activity").getByRole("heading", { name: "Members, by last visit" })).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // Support: the inbox, an internal note, then a reply that solves it.
  const [ticket] = await sql`INSERT INTO support_tickets(learner_id, email, name, category, subject)
    VALUES(${user.id}, 'admin-test-learner@example.com', 'Test Learner', 'payments', 'Admin test: refund please') RETURNING id, number`;
  await sql`INSERT INTO support_messages(ticket_id, author, body) VALUES(${ticket.id}, 'person', 'I bought the wrong course.')`;
  await page.goto(base + "/admin/support");
  await expect(page.getByRole("heading", { name: "Support", level: 1 })).toBeVisible();
  await axe(page);
  // The board shows the request under "Needs a reply"; the list opens it.
  await page.getByRole("link", { name: "Board" }).click();
  await expect(page.getByRole("region", { name: /Needs a reply/ }).getByRole("link", { name: /Admin test: refund please/ })).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  await page.getByRole("link", { name: "List" }).click();
  await page.getByRole("link", { name: new RegExp(`#${ticket.number} Admin test: refund please`) }).click();
  await expect(page.getByText("I bought the wrong course.")).toBeVisible();
  await page.getByLabel("Your reply").fill("Checked Stripe: not started, so refundable.");
  await page.getByLabel(/Internal note/).check();
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Internal note added.")).toBeVisible();
  await expect(page.getByText(/Internal note ·/)).toBeVisible();
  await page.getByLabel("Your reply").fill("Refunded. It should reach you in a few days.");
  await page.getByRole("button", { name: "Send and mark solved" }).click();
  await expect(page.getByText(/Reply (sent|saved)/)).toBeVisible();
  await expect(page.getByText("Solved").first()).toBeVisible();
  await expect(page).toHaveTitle(/Support request/);
  expect(await noOverflow(page)).toBe(true);
  await axe(page);

  // The weekly summary email can be switched off.
  await page.goto(base + "/admin/team");
  await page.getByRole("checkbox", { name: /Weekly summary/ }).uncheck();
  await page.getByRole("region", { name: "Your emails" }).getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("You won't get the weekly summary.")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /Weekly summary/ })).not.toBeChecked();

  // Invite a second admin; the link works once.
  await page.goto(base + "/admin/team");
  const second = `qa-admin-${randomUUID()}@example.com`;
  await page.getByLabel("Their email").fill(second);
  await page.getByRole("button", { name: "Create invite" }).click();
  const link = await page.getByLabel("Invite link").inputValue();
  expect(link).toMatch(new RegExp(`^${base}/admin/invite/[A-Za-z0-9_-]{40,}$`));
  await page.reload();
  await expect(page.getByRole("heading", { name: "Waiting to join" })).toBeVisible();
  await expect(page.getByRole("button", { name: `Cancel invite for ${second}` })).toBeVisible();
  await axe(page);
  const invited = await browser.newContext();
  const invitedPage = await invited.newPage();
  await invitedPage.goto(link);
  await expect(invitedPage.getByText(second)).toBeVisible();
  await invitedPage.getByLabel("Your name").fill("Bola Admin");
  await invitedPage.getByLabel("Choose a password").fill(PASSWORD);
  await invitedPage.getByLabel("Type the password again").fill(PASSWORD);
  await invitedPage.getByRole("button", { name: "Create my admin account" }).click();
  await expect(invitedPage.getByRole("heading", { name: "Step 2 of 2: set up your authenticator app" })).toBeVisible();
  await invitedPage.goto(link);
  await expect(invitedPage.getByRole("heading", { name: "This invite link doesn't work" })).toBeVisible();
  await invited.close();

  // They stopped before linking the app: the account can't sign in, and the Team page says so.
  const quitter = await browser.newContext();
  const quitterPage = await quitter.newPage();
  await quitterPage.goto(base + "/admin/sign-in");
  await quitterPage.getByLabel("Email").fill(second);
  await quitterPage.getByLabel("Password").fill(PASSWORD);
  await quitterPage.getByRole("button", { name: "Continue" }).click();
  await expect(quitterPage.getByText(/Ask an admin to send you a new invite/)).toBeVisible();
  await quitter.close();
  await page.goto(base + "/admin/team");
  await expect(page.getByText(/set-up not finished: can't sign in until invited again/)).toBeVisible();

  // A new invite replaces the unfinished account; this time they link the app and everything opens.
  await page.getByLabel("Their email").fill(second);
  await page.getByRole("button", { name: "Create invite" }).click();
  const again = await page.getByLabel("Invite link").inputValue();
  const rejoin = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const rejoinPage = await rejoin.newPage();
  await rejoinPage.goto(again);
  await rejoinPage.getByLabel("Your name").fill("Bola Admin");
  await rejoinPage.getByLabel("Choose a password").fill(PASSWORD);
  await rejoinPage.getByLabel("Type the password again").fill(PASSWORD);
  await rejoinPage.getByRole("button", { name: "Create my admin account" }).click();
  await expect(rejoinPage.getByRole("heading", { name: "Step 2 of 2: set up your authenticator app" })).toBeVisible();
  await axe(rejoinPage);
  await rejoinPage.getByLabel("Your password").fill(PASSWORD);
  await rejoinPage.getByRole("button", { name: "Continue" }).click();
  const secondKey = (await rejoinPage.locator("span.font-mono").first().textContent())!.trim();
  await rejoinPage.getByLabel("6-digit code").fill(await createOTP(base32.decode(secondKey), { digits: 6, period: 30 }).totp());
  await rejoinPage.getByRole("button", { name: "Turn it on" }).click();
  await expect(rejoinPage.getByRole("heading", { name: "Welcome back, Bola" })).toBeVisible();
  await rejoin.close();
  expect((await sql`SELECT count(*)::int AS n FROM admin_user WHERE lower(email) = ${second}`)[0].n).toBe(1);

  // The activity log records it all.
  await page.goto(base + "/admin/activity?scope=admin");
  for (const label of ["Changed check settings", "Invited an admin", "Joined the admin team", "Set up their authenticator app", "Changed learner prices", "Gave a learner Deep Dive access", "Gave or ended an organisation's plan", "Replied to and solved a support request"])
    await expect(page.getByText(label).first()).toBeVisible();

  // Sign out (from the menu, on a phone), then sign in: password, then a code.
  await page.getByRole("button", { name: "Open the menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("You've signed out of the admin area.")).toBeVisible();
  await page.goto(base + "/admin");
  await expect(page).toHaveURL(`${base}/admin/sign-in`);
  await page.getByLabel("Email").fill(adminEmail);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(`${base}/admin/sign-in/code`);
  await axe(page);
  // Wait for a fresh 30-second window so the code isn't reused.
  await page.waitForTimeout(((30 - (Math.floor(Date.now() / 1000) % 30)) % 30) * 1000 + 1000);
  await page.getByLabel("6-digit code").fill(await code());
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back, Ada" })).toBeVisible();

  // Set-up is gone now that admins exist.
  expect((await page.goto(base + "/admin/setup"))?.status()).toBe(404);

  // Sign-ins, sign-outs and failed attempts are in the activity log, with the device.
  await page.goto(base + "/admin/activity?q=" + encodeURIComponent(adminEmail));
  await expect(page.getByText("Signed in").first()).toBeVisible();
  await expect(page.getByText("Signed out").first()).toBeVisible();
  await expect(page.getByText(/Chrome on |Safari on |Firefox on /).first()).toBeVisible();
  await page.goto(base + "/admin/activity?kind=failed");
  await expect(page.getByText("Failed sign-in: wrong email or password").first()).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  const csv = await context.request.get(base + "/admin/activity/download?kind=failed");
  expect(csv.headers()["content-type"]).toContain("text/csv");
  expect(await csv.text()).toContain('"When (UTC)","Who","What"');
  // The overview: who last used each part of the admin, and the latest from learners.
  await page.goto(base + "/admin/activity");
  const areas = page.getByRole("region", { name: "Who last used each part of the admin" });
  await expect(areas.getByRole("row", { name: /Admin sign-in/ })).toContainText(adminEmail);
  await expect(areas.getByRole("row", { name: /Pricing/ })).toContainText(adminEmail);
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  // Learners: one person's sign-ins.
  await page.goto(base + `/admin/activity?scope=people&kind=signins&user=${encodeURIComponent(user.id)}`);
  await expect(page.getByRole("cell", { name: /Signed in/ }).first()).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
  await axe(page);
  const people = await context.request.get(base + "/admin/activity/download?scope=people");
  expect(await people.text()).toContain('"When (UTC)","Who","Account ID","Organisation"');
  // The log can't be wiped, even by someone with direct database access.
  await expect(sql`DELETE FROM admin_audit`).rejects.toThrow(/can't be changed or deleted/);
  await expect(sql`DELETE FROM activity`).rejects.toThrow(/can't be changed or deleted/);
  await context.close();
});
