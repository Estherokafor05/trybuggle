import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createHmac, randomUUID } from "node:crypto";
import postgres from "postgres";
import { localBase, localDatabaseUrl } from "./local-only";
import { assessmentBank, moduleAssessmentBank } from "../../courses/ai-literacy/assessments";
import { modules } from "../../courses/ai-literacy/content/modules";

process.loadEnvFile(".env.local");
const base = localBase();
/**
 * Organisations are hidden until NEXT_PUBLIC_ORGANISATIONS=open (src/lib/features.ts).
 * Run the app and these tests with the same setting: tests that need
 * organisations run only when they're open, and the hidden checks only when not.
 */
const ORGS_OPEN = process.env.NEXT_PUBLIC_ORGANISATIONS === "open";
/** Opening courses with points is hidden until NEXT_PUBLIC_POINTS_COURSES=open (src/lib/features.ts). */
const POINTS_COURSES = process.env.NEXT_PUBLIC_POINTS_COURSES === "open";
const needsOrgs = () => test.skip(!ORGS_OPEN, "Organisations are hidden in this build (NEXT_PUBLIC_ORGANISATIONS is not open)");
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname))
  throw new Error("Integration fixtures must run against a local application.");
const lesson = (slug = "what-counts-as-ai") =>
  `/modules/ai-foundations/lessons/${slug}`;
const users: string[] = [];
const emails = new Map<string, string>();
const PASSWORD = "a-long-test-password";
/**
 * Signs a browser context in through the real sign-in. A new learner is created
 * unless an existing learner's ID is given (to sign the same learner in elsewhere).
 * Their email is confirmed directly in the test database: these tests cover
 * learning, and tests/db/auth.test.ts covers the confirmation email.
 * Run the app with AUTH_RATE_LIMIT=off so the many quick sign-ins are allowed.
 */
async function signIn(context: import("@playwright/test").BrowserContext, id?: string) {
  let email = id ? emails.get(id) : undefined;
  if (!id || !email) {
    email = `qa-learning-${randomUUID()}@example.com`;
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
  const signInResponse = await context.request.post(base + "/api/auth/sign-in/email", {
    headers: { Origin: base },
    data: { email, password: PASSWORD },
  });
  expect(signInResponse.status()).toBe(200);
  return id;
}
/**
 * Seeds a history of passes through the real API for tests of saved progress and certificates.
 */
async function passUpTo(context: import("@playwright/test").BrowserContext, moduleSlug: string, stepId: string) {
  const submit = async (url: string, questions: { id: string; correct: string }[]) => {
    const answers = Object.fromEntries(questions.map((q) => [q.id, q.correct]));
    const response = await context.request.post(base + url, {
      headers: { Origin: base },
      data: { version: 1, submissionKey: randomUUID(), answers },
    });
    expect(response.status(), url).toBe(200);
  };
  for (const mod of [...modules].sort((a, b) => a.order - b.order)) {
    for (const item of mod.lessons) {
      if (!assessmentBank[item.slug]) continue;
      if (mod.slug === moduleSlug && item.slug === stepId) return;
      await submit(`/api/assessments/${item.slug}/submissions`, assessmentBank[item.slug]);
    }
    if (moduleAssessmentBank[mod.slug]) {
      if (mod.slug === moduleSlug && stepId === "final-assessment") return;
      await submit(`/api/modules/${mod.slug}/final-assessment/submissions`, moduleAssessmentBank[mod.slug]);
    }
  }
}
/** Submits Lesson 1's knowledge check with every answer wrong (a first check, as the forum needs). */
async function submitWrongCheck(context: import("@playwright/test").BrowserContext) {
  const answers = Object.fromEntries(
    assessmentBank["what-counts-as-ai"].map((q) => [q.id, q.options.find((o) => o.id !== q.correct)!.id]),
  );
  const response = await context.request.post(`${base}/api/assessments/what-counts-as-ai/submissions`, {
    headers: { Origin: base },
    data: { version: 1, submissionKey: randomUUID(), answers },
  });
  expect(response.status()).toBe(200);
}
/** Remember a context's anonymous guest ID so its test results are cleaned up. */
async function trackGuest(context: import("@playwright/test").BrowserContext) {
  const guest = (await context.cookies(base)).find((c) => c.name === "buggle_guest");
  if (guest && !users.includes(`guest:${guest.value}`)) users.push(`guest:${guest.value}`);
}
test.afterAll(async () => {
  if (!users.length) return;
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  try {
    await sql.begin(async (tx) => {
      await tx`DELETE FROM forum_reports WHERE reporter_id IN ${tx(users)}`;
      await tx`DELETE FROM forum_votes WHERE user_id IN ${tx(users)}`;
      await tx`DELETE FROM forum_threads WHERE author_id IN ${tx(users)}`;
      await tx`DELETE FROM forum_posts WHERE author_id IN ${tx(users)}`;
      await tx`DELETE FROM certificates WHERE learner_id IN ${tx(users)}`;
      await tx`DELETE FROM module_assessment_attempts WHERE learner_id IN ${tx(users)}`;
      await tx`DELETE FROM learning_checkpoints WHERE learner_id IN ${tx(users)}`;
      await tx`DELETE FROM assessment_attempts WHERE learner_id IN ${tx(users)}`;
      await tx`DELETE FROM learners WHERE id IN ${tx(users)}`;
      await tx`DELETE FROM auth_user WHERE id IN ${tx(users)}`;
    });
  } finally {
    await sql.end();
  }
});
test("Lesson 1 supports both routes, all activities and local resume", async ({
  page,
  context,
}) => {
  await signIn(context);
  await page.goto(lesson());
  await expect(
    page.getByRole("heading", { name: "What is AI?", exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Read & Explore/ }),
  ).toBeEnabled();
  const video = page.locator("video");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
    .toBeGreaterThan(0);
  await video.evaluate((v: HTMLVideoElement) => {
    v.currentTime = 48;
  });
  await video.evaluate((v: HTMLVideoElement) => v.play());
  await page
    .getByRole("button", { name: /^Read & Explore/ })
    .click();
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
    .toBe(true);
  // Step 1: try the three tools, then answer
  for (const tool of ["Speech to text", "Photo search", "Writing helper"])
    await page.getByRole("button", { name: new RegExp(`^${tool}`) }).click();
  await expect(
    page.getByText("A short request: “Invite the team to a meeting”"),
  ).toBeVisible();
  await page.getByLabel(/^Computer systems that can recognise/).check();
  await expect(page.getByText("You got it!")).toBeVisible();
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  // Step 2: timer, then speech
  await page.getByRole("button", { name: /Start the timer/ }).click();
  await expect(page.getByText(/Time's up/)).toBeVisible();
  await page.getByLabel(/^Yes, because it works automatically/).check();
  await expect(page.getByText(/Not quite/)).toBeVisible();
  await page.getByLabel(/^No, working automatically/).check();
  await page.getByRole("button", { name: /Play Maya's voice note/ }).click();
  await expect(page.getByText("What's the difference?")).toBeVisible();
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  // Step 3: train and test
  await page
    .getByRole("button", { name: "Train the computer with these examples" })
    .click();
  await expect(page.getByText("✓ Trained on 4 examples")).toBeVisible();
  await page.locator("input[name=test1]").first().check();
  await page.locator("input[name=test2]").first().check();
  await expect(page.getByText(/It's actually a cat hiding/)).toBeVisible();
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  // Step 4: build a safe request
  await page.getByLabel(/^Volunteers' private phone numbers/).check();
  await page.getByRole("button", { name: /Send the request/ }).click();
  await expect(page.getByText(/Keep private information out/)).toBeVisible();
  await page.getByLabel(/^Volunteers' private phone numbers/).uncheck();
  await page.getByLabel(/^What it's for/).check();
  await page.getByLabel(/^The details/).check();
  await page.getByRole("button", { name: /Send the request/ }).click();
  await expect(page.getByText("It sounds great. But is it right?")).toBeVisible();
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  // Step 5: check and fix the draft
  for (const part of ["Friday", "6 pm", "Room Three", "Parking is free."])
    await page.getByRole("button", { name: `Check “${part}”` }).click();
  await expect(page.getByText(/The tool made this up/)).toBeVisible();
  await page.getByRole("button", { name: /Fix the draft/ }).click();
  await expect(page.getByText("✅ Checked invitation")).toBeVisible();
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  // Step 6: final question and private notes
  await page.getByLabel(/^Check with a pharmacist or doctor/).check();
  await page
    .getByRole("textbox", { name: "In my own words, AI is…", exact: true })
    .fill("Find patterns, but check important details.");
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Put it in your own words", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "In my own words, AI is…", exact: true }),
  ).toHaveValue("Find patterns, but check important details.");
  await page
    .getByRole("button", { name: /^Watch & Listen/ })
    .click();
  await expect
    .poll(() =>
      page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime),
    )
    .toBeGreaterThan(45);
  await expect(page.locator("video")).toHaveAttribute("src", /what-is-ai/);
  await page.screenshot({
    path: "/private/tmp/buggle-lesson-one-desktop.png",
    fullPage: true,
  });
});
test("Maya guide explores photos, changing predictions, fit and message verification", async ({
  page,
  context,
}) => {
  await signIn(context);
  await passUpTo(context, "ai-foundations", "ai-in-your-day");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(lesson("ai-in-your-day"));
  await page
    .getByRole("button", { name: /^Read & Explore/ })
    .click();
  const places = [
    ["1. Home", "Alarm clock", "Photo app", /^That it's the right dog/],
    ["2. The journey", "Traffic lights", "Map app", /^Treat the time as a guess/],
    ["3. Community centre", "Printer", "Email app", /^Compare it with her booking/],
    ["4. Online shop", "Basket total", "“You might like”", /^No\. It only fits/],
  ] as const;
  for (const [stop, ordinary, tool, check] of places) {
    await page.getByRole("button", { name: new RegExp(`^${stop}`) }).click();
    await page.getByRole("button", { name: ordinary, exact: true }).click();
    await expect(page.getByText(/probably not AI/)).toBeVisible();
    await page.getByRole("button", { name: tool, exact: true }).click();
    await page.getByRole("button", { name: /Watch it work/ }).click();
    await page.getByLabel(check).check();
    await expect(page.getByText(/^This is called/)).toBeVisible();
    await page.getByRole("button", { name: "← Back to the map" }).click();
  }
  await expect(page.getByText("4 of 4 places explored")).toBeVisible();
  await page.getByRole("button", { name: /^Step 6/ }).click();
  await expect(
    page.getByRole("heading", { name: "What did you notice?" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  const access = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(access.violations).toEqual([]);
  await page.screenshot({
    path: "/private/tmp/buggle-maya-guide-phone.png",
    fullPage: true,
  });
});
test("reading alternative is complete with JavaScript disabled", async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 780 },
  });
  await signIn(context);
  await passUpTo(context, "ai-foundations", "ai-in-your-day");
  const page = await context.newPage();
  for (const slug of ["what-counts-as-ai", "ai-in-your-day"]) {
    await page.goto(base + lesson(slug) + "/reading");
    await expect(
      page.getByRole("heading", { name: "Try it in your own words" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Take the knowledge check" }),
    ).toBeVisible();
    expect(await page.locator("section").count()).toBeGreaterThan(6);
  }
  await context.close();
});
test("authenticated API enforces account isolation, optimistic saves and official scores", async ({
  browser,
}) => {
  const first = await browser.newContext(),
    second = await browser.newContext(),
    guest = await browser.newContext();
  const id = await signIn(first);
  await signIn(second);
  const path = "/api/me/learning/what-counts-as-ai",
    checkpoint = {
      version: 1,
      route: "explore",
      step: 2,
      visited: ["meet", "automatic"],
      activities: {},
      videoTime: 31,
    };
  expect((await guest.request.get(base + path)).status()).toBe(401);
  const saved = await first.request.post(base + path, {
    headers: { Origin: base },
    data: { revision: 0, checkpoint },
  });
  expect(saved.status()).toBe(200);
  expect(
    (
      await first.request.post(base + path, {
        headers: { Origin: base },
        data: { revision: 0, checkpoint },
      })
    ).status(),
  ).toBe(409);
  expect((await second.request.get(base + path)).status()).toBe(200);
  expect(
    (await (await second.request.get(base + path)).json()).checkpoint,
  ).toBeNull();
  expect(
    (
      await first.request.post(base + path, {
        headers: { Origin: base },
        data: { revision: 1, checkpoint: { ...checkpoint, passed: true } },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await first.request.post(base + path, {
        headers: { Origin: "https://example.invalid" },
        data: { revision: 1, checkpoint },
      })
    ).status(),
  ).toBe(403);
  const sameUser = await browser.newContext();
  await signIn(sameUser, id);
  const restored = await (await sameUser.request.get(base + path)).json();
  expect(restored.checkpoint.step).toBe(2);
  await sameUser.close();
  const before = await (
    await first.request.get(base + "/api/me/progress")
  ).json();
  expect(
    before.lessons.every(
      (l: { passed: boolean; attempts: number }) =>
        !l.passed && l.attempts === 0,
    ),
  ).toBe(true);
  const publicQuestions = await (
    await first.request.get(base + "/api/assessments/what-counts-as-ai")
  ).json();
  expect(publicQuestions.questions).toHaveLength(5);
  expect(
    publicQuestions.questions.every(
      (q: object) => !("correct" in q) && !("explanation" in q),
    ),
  ).toBe(true);
  const questions = assessmentBank["what-counts-as-ai"];
  for (const numberCorrect of [3, 4]) {
    const answers = Object.fromEntries(
      questions.map((q, i) => [
        q.id,
        i < numberCorrect
          ? q.correct
          : q.options.find((o) => o.id !== q.correct)!.id,
      ]),
    );
    const data = { submissionKey: randomUUID(), version: 1, answers };
    const response = await first.request.post(
      base + "/api/assessments/what-counts-as-ai/submissions",
      { headers: { Origin: base }, data },
    );
    expect(response.status()).toBe(200);
    const result = await response.json();
    expect(result.correct_count).toBe(numberCorrect);
    expect(result.passed).toBe(numberCorrect === 4);
    const duplicate = await first.request.post(
      base + "/api/assessments/what-counts-as-ai/submissions",
      { headers: { Origin: base }, data },
    );
    expect((await duplicate.json()).id).toBe(result.id);
  }
  const after = await (
    await first.request.get(base + "/api/me/progress")
  ).json();
  const progress = after.lessons.find(
    (l: { slug: string }) => l.slug === "what-counts-as-ai",
  );
  expect(progress.attempts).toBe(2);
  expect(progress.passed).toBe(true);
  expect(
    (await (await first.request.get(base + path)).json()).checkpoint,
  ).toEqual(checkpoint);
  await first.close();
  await second.close();
  await guest.close();
});
test("signed-in learner can submit, review feedback and retry without restarting the guide", async ({
  page,
  context,
}) => {
  await signIn(context);
  await page.goto(lesson());
  await page
    .getByRole("button", { name: /^Read & Explore/ })
    .click();
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Automatic or AI?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open the knowledge check" }).click();
  const questions = assessmentBank["what-counts-as-ai"];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    await page
      .locator(
        `input[name="${q.id}"][value="${i < 3 ? q.correct : q.options.find((o) => o.id !== q.correct)!.id}"]`,
      )
      .check();
  }
  await page.getByRole("button", { name: "Submit knowledge check" }).click();
  await expect(
    page.getByText("Review your answers", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Retry this assessment", exact: true })
    .click();
  for (const q of questions)
    await page.locator(`input[name="${q.id}"][value="${q.correct}"]`).check();
  await page.getByRole("button", { name: "Submit knowledge check" }).click();
  await expect(
    page.getByText("Knowledge check passed", { exact: true }),
  ).toBeVisible();
  // Passing on the second try earns the usual points, shown straight away.
  await expect(page.getByText(/\+10 points/)).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Automatic or AI?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Open the knowledge check" }).click();
  await expect(
    page.getByText(/You have passed this lesson’s knowledge check/),
  ).toBeVisible();
  const access = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(access.violations).toEqual([]);
});

test("a saved place follows the learner and a newer-device save can be restored", async ({
  page,
  context,
  browser,
}) => {
  const id = await signIn(context);
  await page.goto(lesson());
  await page
    .getByRole("button", { name: /^Read & Explore/ })
    .click();
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  await expect(
    page.getByText("Saved to your account", { exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Automatic or AI?" }),
  ).toBeVisible();
  const path = base + "/api/me/learning/what-counts-as-ai";
  const other = await browser.newContext();
  await signIn(other, id);
  const old = await (await other.request.get(path)).json();
  expect(old.checkpoint.step).toBe(1);
  const checkpoint = {
    ...old.checkpoint,
    route: "watch",
    step: 3,
    videoTime: 80,
  };
  expect(
    (
      await other.request.post(path, {
        headers: { Origin: base },
        data: { revision: old.revision, checkpoint },
      })
    ).status(),
  ).toBe(200);
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  await expect(
    page.getByText(/A newer place was saved in another tab or device/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Load the newer place" }).click();
  await expect(
    page.getByRole("button", { name: /^Watch & Listen/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() =>
      page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime),
    )
    .toBeGreaterThan(79);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.locator("video").evaluate((v: HTMLVideoElement) => v.currentTime),
    )
    .toBeGreaterThan(79);
  const progress = await (
    await context.request.get(base + "/api/me/progress")
  ).json();
  expect(
    progress.lessons.every((l: { attempts: number }) => l.attempts === 0),
  ).toBe(true);
  await other.close();
});

test("an interrupted account save resumes from the device and retries safely", async ({
  page,
  context,
}) => {
  await signIn(context);
  await page.goto(lesson());
  await page
    .getByRole("button", { name: /^Read & Explore/ })
    .click();
  await expect(
    page.getByText("Saved to your account", { exact: true }),
  ).toBeVisible();
  await page.route("**/api/me/learning/what-counts-as-ai", async (route) => {
    if (route.request().method() === "POST")
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: '{"error":"Test connection interruption"}',
      });
    else await route.continue();
  });
  await page.getByRole("button", { name: "Continue →", exact: true }).click();
  await expect(page.getByText(/Could not save to your account/)).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Automatic or AI?" }),
  ).toBeVisible();
  await page.unroute("**/api/me/learning/what-counts-as-ai");
  await expect(
    page.getByText(
      /^(Saved to your account|Your account’s learning place is ready\.)$/,
    ),
  ).toBeVisible({ timeout: 10000 });
  const saved = await (
    await context.request.get(base + "/api/me/learning/what-counts-as-ai")
  ).json();
  expect(saved.checkpoint.step).toBe(1);
});

test("Lesson 3 needs an account, then both routes, every activity and the check work", async ({
  browser,
}) => {
  const guest = await browser.newContext();
  const guestPage = await guest.newPage();
  await guestPage.goto(base);
  await guestPage.getByRole("link", { name: /Log in to start Lesson 1$/ }).click();
  await expect(guestPage).toHaveURL(`${base}/sign-in?callbackUrl=${encodeURIComponent(lesson())}`);
  await expect(guestPage.getByLabel("Email", { exact: true })).toBeVisible();
  for (const path of [lesson("before-chatgpt"), lesson("before-chatgpt") + "/reading"]) {
    await guestPage.goto(path);
    await expect(guestPage).toHaveURL(`${base}/sign-in?callbackUrl=${encodeURIComponent(path)}`);
    await expect(guestPage.getByRole("heading", { name: "Log in", level: 1 })).toBeVisible();
  }
  await signIn(guest);
  // Lessons open in order: pass Lesson 1 so Lesson 2 opens.
  await passUpTo(guest, "ai-foundations", "ai-in-your-day");
  await guestPage.goto(lesson("ai-in-your-day"));
  await expect(guestPage.getByRole("link", { name: /Start Lesson 3/ })).toHaveAttribute("href", lesson("before-chatgpt"));
  await guest.close();

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    await passUpTo(context, "ai-foundations", "before-chatgpt");
    const page = await context.newPage();
    await page.goto(lesson("before-chatgpt"));
    await expect(
      page.getByRole("heading", { name: "AI Did Not Start with ChatGPT", level: 1 }),
    ).toBeVisible();
    await expect(page.getByText("Free preview")).toHaveCount(0);
    const video = page.locator("video");
    await expect(video).toHaveAttribute("src", /before-chatgpt\/story/);
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.duration), { timeout: 15000 })
      .toBeGreaterThan(250);

    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    // 1950: Turing's game
    await page.getByRole("button", { name: /Partner A/ }).click();
    await expect(page.getByText("You can't be sure, and that's the point")).toBeVisible();
    await page.getByLabel(/Whether machines could show intelligent behaviour/).check();
    await expect(page.getByText("You got it!")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    // 1956: the name
    await page.getByLabel("Artificial intelligence").check();
    await expect(page.getByText("Older than you might think")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    // Rules: a wrong path offers a restart, the right one gets stuck
    await page.getByRole("button", { name: "No", exact: true }).click();
    await expect(page.getByText("Good advice, wrong printer")).toBeVisible();
    await page.getByRole("button", { name: "Start again" }).click();
    for (const reply of ["Yes", "Yes", "No"])
      await page.getByRole("button", { name: reply, exact: true }).click();
    await expect(page.getByText("Sorry, I don't have a rule for this problem.")).toBeVisible();
    await page.getByLabel("Nobody had written a rule for this problem").check();
    await expect(page.getByText("AI winters", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    // Sorting
    const kinds = ["Rules and searching", "Learning from examples", "Rules and searching", "Learning from examples"];
    const groups = page.locator("fieldset");
    for (const [i, kind] of kinds.entries())
      await groups.nth(i).getByLabel(kind).check();
    await expect(page.getByText("All four sorted!")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    // Ordering, with one early mistake
    await page.getByRole("button", { name: "ChatGPT lets almost anyone chat with AI" }).click();
    await expect(page.getByText("↺ Not yet")).toBeVisible();
    for (const text of [
      "Turing asks whether machines can think",
      "A Dartmouth workshop names the field",
      "Rule-based expert systems spread",
      "Deep Blue beats Kasparov at chess",
      "Machine learning powers everyday tools",
      "ChatGPT lets almost anyone chat with AI",
    ])
      await page.getByRole("button", { name: text }).click();
    await expect(page.getByText("The story is in order")).toBeVisible();
    await page.getByLabel(/Almost anyone could type a question/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    // Back to today
    await page.getByLabel(/People have worked on AI since the 1950s/).check();
    await expect(page.getByText("You got it!")).toBeVisible();

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.waitForTimeout(900);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);

    await page.getByRole("link", { name: "Take the knowledge check →" }).click();

    // The link opens the check by itself: no second button to press.

    await expect(page.locator("#knowledge-check input[type=radio]").first()).toBeVisible();

    await expect(page.getByRole("button", { name: "Open the knowledge check" })).toHaveCount(0);
    const questions = assessmentBank["before-chatgpt"];
    expect(questions).toHaveLength(5);
    for (const q of questions)
      await expect(page.locator(`input[name="${q.id}"]`)).toHaveCount(q.options.length);
    await context.close();
  }

  const reader = await browser.newContext();
  await signIn(reader);
  await passUpTo(reader, "ai-foundations", "before-chatgpt");
  const readingPage = await reader.newPage();
  await readingPage.goto(lesson("before-chatgpt") + "/reading");
  await expect(readingPage.getByRole("heading", { name: "The AI Time Machine" })).toBeVisible();
  await expect(readingPage.getByRole("heading", { level: 2 })).toHaveCount(7);
  await reader.close();
});

test("Lessons 4 and 5: locked until earlier checks pass, every activity and accessibility", async ({
  browser,
}) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    const page = await context.newPage();

    // Lessons open in order: Lesson 4 is locked until Lessons 1 to 3 are passed.
    await page.goto(lesson("ai-or-software"));
    await expect(page.getByRole("heading", { name: "Lesson 4: AI or Ordinary Software?", level: 1 })).toBeVisible();
    await expect(page.getByText("Not open yet")).toBeVisible();
    await expect(page.getByRole("link", { name: /Go to Lesson 1/ })).toHaveAttribute("href", `${lesson()}#knowledge-check`);
    await expect(page.locator("video")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const early = await context.request.get(`${base}/api/assessments/ai-or-software`);
    expect(early.status()).toBe(403);
    await passUpTo(context, "ai-foundations", "ai-or-software");

    // Lesson 4: Step into Daniel's reception
    await page.goto(lesson("ai-or-software"));
    await expect(page.getByRole("heading", { name: "AI or Ordinary Software?", level: 1 })).toBeVisible();
    await expect(page.locator("video")).toHaveAttribute("src", /ai-or-software\/story/);
    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    for (const tool of ["Calendar", "Check-in tablet", "Shared inbox", "Badge printer"])
      await page.getByRole("button", { name: new RegExp(tool) }).click();
    for (const tool of ["calendar", "tablet", "inbox", "badge"])
      await page.locator(`input[name="guess-${tool}"]`).first().check();
    await expect(page.getByText("Guesses saved")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel("2:00 pm").check();
    await page.getByLabel("15 min before").check();
    await page.getByRole("button", { name: /Fast-forward/ }).click();
    await page.getByLabel("4:30 pm").check();
    await page.getByRole("button", { name: /Fast-forward/ }).click();
    await expect(page.getByText("Under the hood")).toBeVisible();
    await page.getByLabel(/It followed an instruction/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel("Who are you meeting?").fill("Tom Reed");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.getByLabel("Who are you meeting?").fill("Tom Red");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(/Host not found/)).toBeVisible();
    await page.getByLabel(/It follows set steps/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    const sortTo = ["Parking", "Deliveries", "IT Support", "Parking", "Deliveries", "IT Support"];
    for (const [i, folder] of sortTo.entries())
      await page.locator(`input[name="train-m${i + 1}"]`).nth(["Parking", "Deliveries", "IT Support"].indexOf(folder)).check();
    await page.getByRole("button", { name: /Send a new message/ }).click();
    await page.getByRole("button", { name: /Send a new message/ }).click();
    await expect(page.getByText("That's machine learning")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    const fix = { q1: 1, q2: 2, q3: 3, q4: 0 };
    for (const [id, index] of Object.entries(fix))
      await page.locator(`input[name="queue-${id}"]`).nth(index).check();
    await expect(page.getByText("You caught it!")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    const kinds = { calendar: 0, tablet: 0, inbox: 1, sheet: 0, chatbot: 2 };
    for (const [id, index] of Object.entries(kinds))
      await page.locator(`input[name="sort-${id}"]`).nth(index).check();
    await expect(page.getByText("Your first guesses", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(900);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Lesson 5: Help Amina hire fairly (opens once Lesson 4's check is passed)
    await passUpTo(context, "ai-foundations", "what-ai-can-do");
    await page.goto(lesson("what-ai-can-do"));
    await expect(page.getByRole("heading", { name: "What AI Can Do, and Where You Stay in Charge", level: 1 })).toBeVisible();
    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    await page.getByRole("button", { name: /list of applicants' names/ }).click();
    await page.getByRole("button", { name: "Send to the assistant" }).click();
    await expect(page.getByText("Take something out first")).toBeVisible();
    await page.getByRole("button", { name: /list of applicants' names/ }).click();
    for (const item of [/public job description/, /The role title/, /The tone/])
      await page.getByRole("button", { name: item }).click();
    await page.getByRole("button", { name: "Send to the assistant" }).click();
    await expect(page.getByText("AI draft")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    for (const [id, index] of Object.entries({ c1: 0, c2: 0, c3: 1, c4: 0 }))
      await page.locator(`input[name="claim-${id}"]`).nth(index).check();
    await page.getByRole("button", { name: "Fix the summary" }).click();
    await expect(page.getByText("Summary corrected")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    for (const [id, index] of Object.entries({ q1: 0, q2: 0, q3: 1, q4: 0, q5: 1, q6: 0 }))
      await page.locator(`input[name="question-${id}"]`).nth(index).check();
    await expect(page.getByText("A fairer list")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/approved HR system/).check();
    await expect(page.getByText("Before sharing personal information")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Have the panel assess/).check();
    await page.getByRole("button", { name: "See how the ranking was made" }).click();
    await expect(page.getByText("Behind the ranking")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    for (const [id, index] of Object.entries({ s1: 0, s2: 1, s3: 1, s4: 2, s5: 2 }))
      await page.locator(`input[name="level-${id}"]`).nth(index).check();
    await expect(page.getByText("What you've learned")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(900);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("link", { name: "Take the knowledge check →" }).click();

    // The link opens the check by itself: no second button to press.

    await expect(page.locator("#knowledge-check input[type=radio]").first()).toBeVisible();

    await expect(page.getByRole("button", { name: "Open the knowledge check" })).toHaveCount(0);
    for (const q of assessmentBank["what-ai-can-do"])
      await expect(page.locator(`input[name="${q.id}"]`)).toHaveCount(q.options.length);
    await trackGuest(context);
    await context.close();
  }
});

test("Module 1 final assessment: locked until the lessons, then the module is complete", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const id = await signIn(context);
  const page = await context.newPage();
  const final = moduleAssessmentBank["ai-foundations"];
  expect(final).toHaveLength(8);

  // Locked until every lesson check is passed.
  await page.goto("/modules/ai-foundations/final-assessment");
  await expect(page.getByRole("heading", { name: "Module 1 final assessment", level: 1 })).toBeVisible();
  await expect(page.getByText("Not open yet")).toBeVisible();
  expect((await context.request.get(`${base}/api/modules/ai-foundations/final-assessment`)).status()).toBe(403);
  await passUpTo(context, "ai-foundations", "what-ai-can-do");

  // Not complete yet: the last lesson check isn't passed.
  await page.goto("/modules/ai-foundations/certificate");
  await expect(page.getByRole("heading", { name: "Finish Module 1", level: 1 })).toBeVisible();
  await expect(page.getByText("You're nearly there.")).toBeVisible();
  await expect(page.getByText("4 of 6 done")).toBeVisible();
  // Modules no longer have their own certificate.
  const refused = await context.request.post(base + "/api/me/certificates/ai-foundations", {
    headers: { Origin: base },
    data: { name: "Test learner" },
  });
  expect(refused.status()).toBe(410);
  await passUpTo(context, "ai-foundations", "final-assessment");

  // Fail with 5 of 8, then pass with 6 of 8.
  await page.goto("/modules/ai-foundations/final-assessment");
  await expect(page.getByRole("heading", { name: "Final assessment", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Open the final assessment" }).click();
  const answer = async (correct: number) => {
    for (const [i, q] of final.entries())
      await page.locator(`input[name="${q.id}"][value="${i < correct ? q.correct : q.options.find((o) => o.id !== q.correct)!.id}"]`).check();
    await page.getByRole("button", { name: "Submit final assessment" }).click();
  };
  await answer(5);
  await expect(page.getByText("5 of 8 correct")).toBeVisible();
  await expect(page.getByText("Review your answers")).toBeVisible();
  // Wrong answers offer "Ask Buggle": the helper thinks, then explains, and says who wrote it.
  await expect(page.getByText("✗ Wrong")).toHaveCount(3);
  const ask = page.getByRole("button", { name: "Wrong. Want to know why? Ask Buggle" }).first();
  await expect(ask).toHaveAttribute("aria-expanded", "false");
  await ask.click();
  await expect(page.getByText("Here's why that's not quite right")).toBeVisible();
  await expect(page.getByText("Written by the Buggle Learn course team, not by AI.")).toBeVisible();
  await expect(page.getByText(/Ask AI for more: coming soon for premium learners/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Right! Want to know why? Ask Buggle" }).first()).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: "Close Buggle's explanation" }).click();
  await expect(page.getByText("Here's why that's not quite right")).toHaveCount(0);
  await page.getByRole("button", { name: "Retry this assessment" }).click();
  await answer(6);
  await expect(page.getByText("Final assessment passed")).toBeVisible();
  await expect(page.getByText("6 of 8 correct")).toBeVisible();
  await page.waitForTimeout(800);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // The module is complete and counts towards the Essentials certificate.
  await page.goto("/modules/ai-foundations/certificate");
  await expect(page.getByRole("heading", { name: "Module 1 complete", level: 1 })).toBeVisible();
  await expect(page.getByText("6 of 6 done")).toBeVisible();
  await expect(page.getByRole("link", { name: /See my Essentials certificate/ })).toHaveAttribute("href", "/certificate");
  await expect(page.getByRole("link", { name: "Start Module 2" })).toHaveAttribute("href", "/modules/talking-to-ai/lessons/a-new-helper");
  await expect(page.getByLabel("Name on my certificate")).toHaveCount(0);

  // One module is not the whole Essentials.
  await page.goto("/certificate");
  await expect(page.getByRole("heading", { name: "AI Literacy Essentials", level: 1 })).toBeVisible();
  await expect(page.getByText("You're on your way.")).toBeVisible();
  await expect(page.getByText("1 of 4 modules complete")).toBeVisible();
  const early = await context.request.post(base + "/api/me/certificates/essentials", {
    headers: { Origin: base },
    data: { name: "Test learner" },
  });
  expect(early.status()).toBe(403);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.waitForTimeout(800);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  void id;
  await context.close();
});

test("signing out from the bottom of account settings ends the session on phone and desktop", async ({ browser }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    const page = await context.newPage();
    await page.goto(lesson("before-chatgpt"));
    const phone = viewport.width < 1024;
    // The header no longer has a sign-out button, on any screen size.
    if (phone) {
      await page.getByRole("button", { name: "Menu" }).click();
      await expect(page.getByText("Signed in as Test L.")).toBeVisible();
    }
    await expect(page.getByRole("banner").getByRole("button", { name: "Sign out" })).toHaveCount(0);
    await page.getByRole("banner").getByRole("link", { name: "My account" }).first().click();
    await expect(page.getByRole("heading", { name: "My account", level: 1 })).toBeVisible();
    // It is the last section of the page.
    const lastHeading = await page.locator("main h2").last().textContent();
    expect(lastHeading).toBe("Sign out or delete");
    await page.getByRole("main").getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(base + "/");
    await page.goto("/modules/ai-foundations/certificate");
    await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Fmodules%2Fai-foundations%2Fcertificate/);
    expect((await context.request.get(base + "/api/me/certificates/ai-foundations")).status()).toBe(401);
    await context.close();
  }
  const guest = await browser.newPage();
  await guest.goto("/");
  await expect(guest.getByRole("button", { name: "Sign out" })).toHaveCount(0);
  await expect(guest.getByRole("link", { name: "Log in" }).first()).toBeVisible();
  await guest.close();
});

test("learning needs an account; results earned as a guest earlier move in at sign-in", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();

  // Without an account, lessons send the learner to log in and the APIs refuse.
  await page.goto(lesson("ai-or-software"));
  await expect(page).toHaveURL(`${base}/sign-in?callbackUrl=${encodeURIComponent(lesson("ai-or-software"))}`);
  const answers = Object.fromEntries(assessmentBank["what-counts-as-ai"].map((q) => [q.id, q.correct]));
  expect(
    (await context.request.post(`${base}/api/assessments/what-counts-as-ai/submissions`, {
      headers: { Origin: base },
      data: { version: 1, submissionKey: randomUUID(), answers },
    })).status(),
  ).toBe(401);

  // Someone who passed everything as a guest, before accounts were required.
  const guestUuid = randomUUID();
  const guest = `guest:${guestUuid}`;
  users.push(guest);
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  try {
    await sql`INSERT INTO learners(id) VALUES(${guest})`;
    for (const slug of ["what-counts-as-ai", "ai-in-your-day", "before-chatgpt", "ai-or-software", "what-ai-can-do"]) {
      const n = assessmentBank[slug].length;
      await sql`INSERT INTO assessment_attempts(id, learner_id, lesson_slug, assessment_version, submission_key, answers, correct_count, question_count, feedback)
        VALUES(${randomUUID()}, ${guest}, ${slug}, 1, ${randomUUID()}, ${sql.json({})}, ${n}, ${n}, ${sql.json([])})`;
    }
    const finalCount = moduleAssessmentBank["ai-foundations"].length;
    await sql`INSERT INTO module_assessment_attempts(id, learner_id, module_slug, assessment_version, submission_key, answers, question_count, correct_count, feedback)
      VALUES(${randomUUID()}, ${guest}, 'ai-foundations', 1, ${randomUUID()}, ${sql.json({})}, ${finalCount}, ${finalCount}, ${sql.json([])})`;
  } finally {
    await sql.end();
  }
  await context.addCookies([{ name: "buggle_guest", value: guestUuid, url: base, httpOnly: true, sameSite: "Lax" }]);

  // Guide steps show done, visited-but-not-finished and not-started distinctly.
  await signIn(context);
  await page.goto(lesson("ai-or-software"));
  await page.getByRole("button", { name: /^Read & Explore/ }).click();
  await page.getByRole("button", { name: "Continue →" }).click();
  await expect(page.getByRole("button", { name: /Step 1: Daniel's desk \(visited, not finished\)/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Step 3: .*\(not started\)/ })).toBeVisible();
  await page.getByRole("button", { name: /Step 1:/ }).click();
  for (const tool of ["Calendar", "Check-in tablet", "Shared inbox", "Badge printer"])
    await page.getByRole("button", { name: new RegExp(tool) }).click();
  for (const tool of ["calendar", "tablet", "inbox", "badge"])
    await page.locator(`input[name="guess-${tool}"]`).first().check();
  await expect(page.getByRole("button", { name: /Step 1: Daniel's desk \(done\)/ })).toBeVisible();

  // The guest's passes now belong to the account, and Module 1 is complete.
  await page.goto("/modules/ai-foundations/certificate");
  await expect(page.getByText("6 of 6 done")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Module 1 complete", level: 1 })).toBeVisible();
  await page.waitForTimeout(800);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect((await context.cookies(base)).some((c) => c.name === "buggle_guest")).toBe(false);
  await context.close();
});

test("Episode 2.1: Module 2 page, every guide step, a 5-question check and accessibility", async ({ browser }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    await passUpTo(context, "talking-to-ai", "a-new-helper");
    const page = await context.newPage();
    await page.goto("/modules/talking-to-ai");
    await expect(page.getByRole("heading", { name: "Talking to AI", level: 1 })).toBeVisible();
    await page.getByRole("link", { name: /Start Lesson 2\.1/ }).click();
    await expect(page.getByRole("heading", { name: "A New Helper", level: 1 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "My path through Module 2" })).toBeVisible();
    await expect(page.locator("video")).toHaveAttribute("src", /a-new-helper\/story/);

    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    const fit = { newsletter: 0, rooms: 1, emails: 0, volunteers: 1, ideas: 0 };
    for (const [id, i] of Object.entries(fit)) await page.locator(`input[name="job-${id}"]`).nth(i).check();
    await expect(page.getByText("Chat tools help with words")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText("Warm, polished and quick")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByRole("button", { name: /Our community centre is a warm/ }).click();
    await expect(page.getByText(/Look for a line with a specific fact/)).toBeVisible();
    await page.getByRole("button", { name: /For over fifty years/ }).click();
    await page.getByRole("button", { name: /Add Maya's note/ }).click();
    await expect(page.getByText("Note added")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel("together").check();
    await page.getByLabel("fifty").check();
    await expect(page.getByText("Smooth is not the same as right")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Use it as a first draft/).check();
    await expect(page.getByText("You got it!")).toBeVisible();
    await expect(page.getByText("Step 5 of 5 · 5 done")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(900);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Five questions, four correct to pass, no account needed.
    await expect(page.getByText("5 quick questions about this lesson. Get 4 or more right to pass.")).toBeVisible();
    await page.getByRole("button", { name: "Open the knowledge check" }).click();
    const questions = assessmentBank["a-new-helper"];
    expect(questions).toHaveLength(5);
    for (const [i, q] of questions.entries())
      await page.locator(`input[name="${q.id}"][value="${i < 4 ? q.correct : q.options.find((o) => o.id !== q.correct)!.id}"]`).check();
    await page.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(page.getByText("Knowledge check passed")).toBeVisible();
    await expect(page.getByText("4 of 5 correct · 80%")).toBeVisible();
    await trackGuest(context);
    await context.close();
  }
});

test("Episode 2.2: every guide step, the request builder, a 5-question check and accessibility", async ({ browser }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    await passUpTo(context, "talking-to-ai", "the-email-that-said-nothing");
    const page = await context.newPage();
    await page.goto("/modules/talking-to-ai/lessons/the-email-that-said-nothing");
    await expect(page.getByRole("heading", { name: "The Email That Said Nothing", level: 1 })).toBeVisible();
    await expect(page.locator("video")).toHaveAttribute("src", /the-email-that-said-nothing\/story/);
    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    await page.getByRole("button", { name: /We can’t wait to see you there/ }).click();
    await expect(page.getByText("↺ Not a problem.")).toBeVisible();
    for (const part of [/an exciting event/, /fun for all the family/, /on the twelfth/])
      await page.getByRole("button", { name: part }).click();
    await expect(page.getByText("All three found")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Say who the email is for/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel("Everyone").check();
    await expect(page.getByText(/Too vague/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Send the new request" })).toBeDisabled();
    for (const label of [/people who run local clubs/, /Invite them to run a stall/, /Saturday the 21st/, "Short and friendly"])
      await page.getByLabel(label).check();
    await page.getByRole("button", { name: "Send the new request" }).click();
    await expect(page.getByText("Now it actually invites them")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Just say “local club and group leaders”/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/leaking kitchen tap/).check();
    await expect(page.getByText("Step 5 of 5 · 5 done")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(900);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("button", { name: "Open the knowledge check" }).click();
    const questions = assessmentBank["the-email-that-said-nothing"];
    expect(questions).toHaveLength(5);
    for (const q of questions) await page.locator(`input[name="${q.id}"][value="${q.correct}"]`).check();
    await page.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(page.getByText("5 of 5 correct · 100%")).toBeVisible();
    await trackGuest(context);
    await context.close();
  }
});

test("Episode 2.3: keep or change, follow-ups in the same chat, a 5-question check and accessibility", async ({ browser }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    await passUpTo(context, "talking-to-ai", "three-tries-at-the-flyer");
    const page = await context.newPage();
    await page.goto("/modules/talking-to-ai/lessons/three-tries-at-the-flyer");
    await expect(page.getByRole("heading", { name: "Three Tries at the Flyer", level: 1 })).toBeVisible();
    await expect(page.locator("video")).toHaveAttribute("src", /three-tries-at-the-flyer\/story/);
    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    await page.getByRole("group", { name: /on Saturday the 21st/ }).getByLabel("Change").check();
    await expect(page.getByText("↺ Think again.")).toBeVisible();
    for (const [part, choice] of [[/We are delighted/, "Change"], [/on Saturday the 21st/, "Keep"], [/^“in the main hall/, "Keep"], [/presenting their activities/, "Change"]] as const)
      await page.getByRole("group", { name: part }).getByLabel(choice).check();
    await expect(page.getByText("Keep the details, change the wording")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Make it no more than fifty words/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Fix it/).check();
    await expect(page.getByText(/Try another/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Send the follow-up" })).toBeDisabled();
    await page.getByLabel(/inviting a neighbour/).check();
    await page.getByRole("button", { name: "Send the follow-up" }).click();
    await expect(page.getByText("Now it sounds like Maya")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Ask a volunteer who speaks the language/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/watering my plants/).check();
    await expect(page.getByText("Step 5 of 5 · 5 done")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(900);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("button", { name: "Open the knowledge check" }).click();
    const questions = assessmentBank["three-tries-at-the-flyer"];
    expect(questions).toHaveLength(5);
    for (const q of questions) await page.locator(`input[name="${q.id}"][value="${q.correct}"]`).check();
    await page.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(page.getByText("5 of 5 correct · 100%")).toBeVisible();
    await trackGuest(context);
    await context.close();
  }
});

test("Episode 2.4: request, send or check, find what is missing, a 5-question check and accessibility", async ({ browser }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    await passUpTo(context, "talking-to-ai", "thirty-pages-by-friday");
    const page = await context.newPage();
    await page.goto("/modules/talking-to-ai/lessons/thirty-pages-by-friday");
    await expect(page.getByRole("heading", { name: "Thirty Pages by Friday", level: 1 })).toBeVisible();
    await expect(page.locator("video")).toHaveAttribute("src", /thirty-pages-by-friday\/story/);
    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    await page.getByLabel(/Show me where each item comes from/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Send it to Rosa now/).check();
    await page.getByLabel(/Open the guide and check/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByRole("group", { name: /trained first-aider/ }).getByLabel("On the list").check();
    await expect(page.getByText("↺ Look again.")).toBeVisible();
    for (const [req, choice] of [[/Fire exits must be kept clear/, "On the list"], [/emergency contacts/, "On the list"], [/trained first-aider/, "Missing"]] as const)
      await page.getByRole("group", { name: req }).getByLabel(choice).check();
    await expect(page.getByText("Every line looked right")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/used AI to draft it/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/rent, deposit, notice/).check();
    await expect(page.getByText("Step 5 of 5 · 5 done")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(900);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("button", { name: "Open the knowledge check" }).click();
    const questions = assessmentBank["thirty-pages-by-friday"];
    expect(questions).toHaveLength(5);
    for (const q of questions) await page.locator(`input[name="${q.id}"][value="${q.correct}"]`).check();
    await page.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(page.getByText("5 of 5 correct · 100%")).toBeVisible();
    await trackGuest(context);
    await context.close();
  }
});

test("Episode 2.5: spot what to check, ask without steering, a 5-question check and accessibility", async ({ browser }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 900 },
  ]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    await passUpTo(context, "talking-to-ai", "the-grant-that-didnt-exist");
    const page = await context.newPage();
    await page.goto("/modules/talking-to-ai/lessons/the-grant-that-didnt-exist");
    await expect(page.getByRole("heading", { name: "The Grant That Didn't Exist", level: 1 })).toBeVisible();
    await expect(page.locator("video")).toHaveAttribute("src", /the-grant-that-didnt-exist\/story/);
    await page.getByRole("button", { name: /^Read & Explore/ }).click();
    await page.getByRole("button", { name: /^Yes!$/ }).click();
    await expect(page.getByText("↺ Nothing to check.")).toBeVisible();
    for (const part of [/The Community Open Day Fund/, /up to 1,000/, /Apply here/])
      await page.getByRole("button", { name: part }).click();
    await expect(page.getByText("Name, amount and link")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/funder’s own official page/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/We qualify for this grant/).check();
    await expect(page.getByText(/Try another/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Ask the question" })).toBeDisabled();
    await page.getByLabel(/What are the eligibility rules/).check();
    await page.getByRole("button", { name: "Ask the question" }).click();
    await expect(page.getByText("✓ Something to verify")).toBeVisible();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/Who can apply and the deadline/).check();
    await page.getByRole("button", { name: "Continue →" }).click();
    await page.getByLabel(/official advice service/).check();
    await expect(page.getByText("Step 5 of 5 · 5 done")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(900);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("button", { name: "Open the knowledge check" }).click();
    const questions = assessmentBank["the-grant-that-didnt-exist"];
    expect(questions).toHaveLength(5);
    for (const q of questions) await page.locator(`input[name="${q.id}"][value="${q.correct}"]`).check();
    await page.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(page.getByText("5 of 5 correct · 100%")).toBeVisible();
    await trackGuest(context);
    await context.close();
  }
});

test("Module 2 final assessment, then the Essentials certificate: naming, PDF, check page and LinkedIn", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await signIn(context);
  await passUpTo(context, "talking-to-ai", "final-assessment");
  const page = await context.newPage();
  const final = moduleAssessmentBank["talking-to-ai"];
  expect(final).toHaveLength(6);

  // The module page offers the final assessment and points to the Essentials certificate.
  await page.goto("/modules/talking-to-ai");
  await expect(page.getByText("Then · 6 questions")).toBeVisible();
  await expect(page.getByRole("link", { name: "My Essentials certificate" })).toHaveAttribute("href", "/certificate");

  // Fail with 4 of 6, then pass with 5 of 6.
  await page.goto("/modules/talking-to-ai/final-assessment");
  await expect(page.getByRole("heading", { name: "Final assessment", level: 1 })).toBeVisible();
  await expect(page.getByText("5 to pass")).toBeVisible();
  await expect(page.getByRole("link", { name: /Previous: Lesson 2.5/ })).toBeVisible();
  await page.getByRole("button", { name: "Open the final assessment" }).click();
  const answer = async (correct: number) => {
    for (const [i, q] of final.entries())
      await page.locator(`input[name="${q.id}"][value="${i < correct ? q.correct : q.options.find((o) => o.id !== q.correct)!.id}"]`).check();
    await page.getByRole("button", { name: "Submit final assessment" }).click();
  };
  await answer(4);
  await expect(page.getByText("4 of 6 correct")).toBeVisible();
  await page.getByRole("button", { name: "Retry this assessment" }).click();
  await answer(5);
  await expect(page.getByText("Final assessment passed")).toBeVisible();
  await expect(page.getByText("5 of 6 correct")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.waitForTimeout(800);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Episodes are listed by their episode numbers; the module is complete.
  await page.goto("/modules/talking-to-ai/certificate");
  await expect(page.getByText("Lesson 2.3 knowledge check", { exact: true })).toBeVisible();
  await expect(page.getByText("6 of 6 done")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Module 2 complete", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Module 3: Staying Safe with AI" })).toBeVisible();
  // Module 3 has its first episode now (3.1), so it's open.
  await expect(page.getByRole("link", { name: "Start Module 3" })).toBeVisible();

  // Every open module complete: the Essentials certificate. Modules still being
  // made are skipped on test sites only.
  await passUpTo(context, "every-open-module", "");
  await page.goto("/certificate");
  await expect(page.getByText("4 of 4 modules complete")).toBeVisible();
  // Every Essentials module is built, so there's no "still being made" note.
  await expect(page.getByText(/still being made/)).toHaveCount(0);
  const nameField = page.getByLabel("Name on my certificate");
  await expect(nameField).toHaveValue("Test learner");
  await nameField.fill("Ada Testwoman");
  await page.getByRole("button", { name: "Create my certificate" }).click();
  await expect(page.getByText("Your certificate is ready.")).toBeVisible();
  await expect(page.getByText("Ada Testwoman")).toBeVisible();
  await expect(page.getByText("AI Literacy Essentials", { exact: true }).first()).toBeVisible();
  const code = (await page.locator("dd.font-mono").textContent())!;
  expect(code).toMatch(/^BL-E-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  const verifyUrl = `${base}/verify/${code}`;
  await expect(page.getByLabel("Link to check my certificate")).toHaveValue(verifyUrl);
  const add = new URL((await page.getByRole("link", { name: /Add to LinkedIn profile/ }).getAttribute("href"))!);
  expect(add.origin + add.pathname).toBe("https://www.linkedin.com/profile/add");
  expect(Object.fromEntries(add.searchParams)).toMatchObject({
    startTask: "CERTIFICATION_NAME",
    name: "AI Literacy Essentials",
    organizationName: "Buggle Learn",
    certId: code,
    certUrl: verifyUrl,
  });
  await expect(page.getByRole("link", { name: /Add to LinkedIn profile/ })).toHaveAttribute("target", "_blank");
  const share = new URL((await page.getByRole("link", { name: /LinkedIn post/ }).getAttribute("href"))!);
  expect(share.searchParams.get("url")).toBe(verifyUrl);
  const whatsApp = new URL((await page.getByRole("link", { name: /WhatsApp/ }).getAttribute("href"))!);
  expect(whatsApp.origin).toBe("https://wa.me");
  expect(whatsApp.searchParams.get("text")).toContain(verifyUrl);
  await expect(page.getByRole("list", { name: "Tell people about it" }).getByRole("link")).toHaveCount(5);
  // Shared links show a picture of the certificate.
  const preview = await context.request.get(`${base}/verify/${code}/opengraph-image`);
  expect(preview.status()).toBe(200);
  expect(preview.headers()["content-type"]).toBe("image/png");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.waitForTimeout(800);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Edit the name: the ID stays the same, and creating again never makes a second one.
  await page.getByRole("button", { name: "Edit name" }).click();
  await page.getByLabel("Name on my certificate").fill("Ada T. Learner");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByText(/Name updated/)).toBeVisible();
  await expect(page.getByText("Ada T. Learner", { exact: true })).toBeVisible();
  const picture = page.getByRole("img", { name: "Your AI Literacy Essentials certificate" });
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBe(1685);
  const png = await context.request.get(`${base}/verify/${code}/certificate.png`);
  expect([png.status(), png.headers()["content-type"]]).toEqual([200, "image/png"]);
  expect((await context.request.get(`${base}/verify/BL-E-AAAA-AAAA/certificate.png`)).status()).toBe(404);
  expect(
    (await (await context.request.post(base + "/api/me/certificates/essentials", { headers: { Origin: base }, data: { name: "Someone Else" } })).json())
      .certificate.code,
  ).toBe(code);

  // The PDF downloads for the owner only.
  const pdf = await context.request.get(base + "/api/me/certificates/essentials/pdf");
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  const other = await browser.newContext();
  await signIn(other);
  expect((await other.request.get(base + "/api/me/certificates/essentials/pdf")).status()).toBe(404);
  expect((await (await other.request.get(base + "/api/me/certificates/essentials")).json()).certificate).toBeNull();
  await other.close();

  // Anyone can check it, signed out, on a phone. Only what the certificate shows.
  const stranger = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const check = await stranger.newPage();
  await check.goto("/verify");
  await check.getByLabel("Certificate ID").fill(` ${code.toLowerCase().replaceAll("-", " ")} `);
  await check.getByRole("button", { name: "Check it" }).click();
  await expect(check).toHaveURL(verifyUrl);
  await expect(check.getByRole("heading", { name: "✓ This certificate is real", level: 1 })).toBeVisible();
  await expect(check.getByText("Ada T. Learner")).toBeVisible();
  await expect(check.getByText("AI Literacy Essentials")).toBeVisible();
  await expect(check.locator("main")).not.toContainText("@example.com");
  await expect(check.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(check.locator('meta[property="og:title"]')).toHaveAttribute("content", "Ada T. Learner completed AI Literacy Essentials");
  expect(await check.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page: check }).analyze()).violations).toEqual([]);
  await check.goto("/verify/BL-E-AAAA-AAAA");
  await expect(check.getByRole("heading", { name: "No certificate found", level: 1 })).toBeVisible();
  await check.goto("/verify?code=not-a-code");
  await expect(check.getByText("doesn't look like a Buggle Learn certificate ID")).toBeVisible();
  await stranger.close();

  // The dashboard shows it as earned.
  await page.goto("/dashboard");
  await expect(page.getByText("Time to your Essentials certificate")).toBeVisible();
  await expect(page.getByText("Earned", { exact: true })).toBeVisible();
  await context.close();
});

test("sign-up asks learners to confirm they are 15 or over", async ({ page }) => {
  await page.goto("/sign-up");
  const age = page.getByLabel("I am 15 or over");
  await expect(age).toBeVisible();
  await expect(age).toHaveAttribute("required", "");
  await expect(page.getByRole("link", { name: "privacy policy" })).toHaveAttribute("href", "/privacy");
  await expect(page.getByRole("link", { name: "terms of use" })).toHaveAttribute("href", "/terms");
  await page.goto("/sign-up?error=AGE_REQUIRED");
  await expect(page.getByText(/Buggle Learn is for people aged 15 and over/)).toBeVisible();
  await page.waitForTimeout(600);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  for (const path of ["/sign-in", "/forgot-password", "/sign-up/check-email"]) {
    await page.goto(path);
    await page.waitForTimeout(400);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});

test("a cookie from the old sign-in is ignored and reaches the log-in form instead of looping", async ({ browser }) => {
  const context = await browser.newContext();
  await context.addCookies([
    { name: "authjs.session-token", value: randomUUID(), url: base, httpOnly: true, sameSite: "Lax" },
  ]);
  const page = await context.newPage();
  await page.goto("/account");
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Faccount/);
  await expect(page.getByRole("heading", { name: "Log in", level: 1 })).toBeVisible();
  // The same from the privacy page link.
  await page.goto("/privacy");
  await page.getByRole("link", { name: "your account page" }).first().click();
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=%2Faccount/);
  await expect(page.getByRole("heading", { name: "Log in", level: 1 })).toBeVisible();
  await context.close();
});

test("a signed-in learner can delete their account and everything stored for it", async ({ browser }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport });
    const id = await signIn(context);
    await passUpTo(context, "talking-to-ai", "a-new-helper");
    // Store a result and a saved place for this learner.
    const answers = Object.fromEntries(assessmentBank["a-new-helper"].map((q) => [q.id, q.correct]));
    expect((await context.request.post(`${base}/api/assessments/a-new-helper/submissions`, { headers: { Origin: base }, data: { version: 1, submissionKey: randomUUID(), answers } })).status()).toBe(200);
    const page = await context.newPage();
    await page.goto("/");
    if (viewport.width < 768) await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("link", { name: "My account" }).click();
    await expect(page.getByRole("heading", { name: "My account", level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(600);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Deleting is folded away until it's opened, and the confirmation box is required.
    await page.locator("summary", { hasText: "Delete your account" }).click();
    await expect(page.getByLabel(/will be deleted for good/)).toHaveAttribute("required", "");
    await page.getByLabel(/will be deleted for good/).check();
    await page.getByRole("button", { name: "Delete my account" }).click();
    await expect(page.getByRole("heading", { name: "Your account has been deleted" })).toBeVisible();
    const sql = postgres(localDatabaseUrl(), { max: 1 });
    try {
      const [{ n }] = await sql`SELECT (SELECT count(*) FROM learners WHERE id=${id}) + (SELECT count(*) FROM assessment_attempts WHERE learner_id=${id}) AS n`;
      expect(Number(n)).toBe(0);
    } finally {
      await sql.end();
    }
    // Signed out: the account page now asks to sign in.
    await page.goto("/account");
    await expect(page).toHaveURL(/\/sign-in/);
    await context.close();
  }
});

test("the guest clean-up refuses requests without the secret", async ({ request }) => {
  expect((await request.get(`${base}/api/cron/guest-cleanup`)).status()).toBe(401);
  expect((await request.get(`${base}/api/cron/guest-cleanup`, { headers: { Authorization: "Bearer wrong" } })).status()).toBe(401);
});

test("first-time journey: two ways in, then a returning learner is offered to continue", async ({ browser }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("link", { name: /New to AI\?/ })).toHaveAttribute("href", "/welcome");
    // Hidden while lessons open in order: Module 2 would only show locked lessons.
    await expect(page.getByRole("link", { name: /Already use AI\?/ })).toHaveCount(0);
    await expect(page.getByText("Continue where you left off")).toHaveCount(0);
    await expect(page.locator("main h2").first()).toHaveText("Start here");
    await expect(page.getByRole("link", { name: /Log in to start Lesson 1$/ })).toContainText("5 questions · 4 correct to pass");
    await page.getByText("What can I learn for free?").click();
    await expect(page.getByText(/Every Essentials lesson and the Essentials certificate are free/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(600);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Sign up and pass Lesson 1's check: the home page now offers Lesson 2.
    await signIn(context);
    const answers = Object.fromEntries(assessmentBank["what-counts-as-ai"].map((q) => [q.id, q.correct]));
    expect((await context.request.post(`${base}/api/assessments/what-counts-as-ai/submissions`, { headers: { Origin: base }, data: { version: 1, submissionKey: randomUUID(), answers } })).status()).toBe(200);
        await page.goto("/");
    await expect(page.getByRole("heading", { name: "Continue where you left off" })).toBeVisible();
    await expect(page.getByText("Module 1 · Lesson 2: AI Is Already in Your Day")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Continue/ })).toHaveAttribute("href", "/modules/ai-foundations/lessons/ai-in-your-day");
    await page.waitForTimeout(600);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await context.close();
  }
});

test("sign-in and unbuilt modules speak to where the learner is", async ({ page, context }) => {
  await page.goto("/sign-in?callbackUrl=%2Fmodules%2Ftalking-to-ai%2Fcertificate");
  await expect(page.getByRole("link", { name: /Back to Module 2/ })).toHaveAttribute("href", "/modules/talking-to-ai/certificate");
  await expect(page.getByRole("link", { name: "Create a free account" })).toHaveAttribute("href", "/sign-up?callbackUrl=%2Fmodules%2Ftalking-to-ai%2Fcertificate");
  await page.goto("/sign-in");
  await expect(page.getByRole("link", { name: /Back to Module 1/ })).toBeVisible();
  await signIn(context);
  await passUpTo(context, "talking-to-ai", "final-assessment");
  await page.goto("/modules/talking-to-ai");
  // Module 3 is open now that Episode 3.1 is built; Module 4 is still being made.
  await expect(page.getByRole("link", { name: /^Next module · Staying Safe with AI$/ })).toBeVisible();
  await page.goto("/modules/talking-to-ai/lessons/the-grant-that-didnt-exist");
  await expect(page.getByText(/You've reached the end of the module/)).toBeVisible();
});

test("Module 2 films stop at the choice and ask, then carry on", async ({ browser }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    await passUpTo(context, "talking-to-ai", "thirty-pages-by-friday");
    const page = await context.newPage();
    await page.goto("/modules/talking-to-ai/lessons/thirty-pages-by-friday");
    const video = page.locator("video");
    await expect(video).toBeVisible();
    // Simulate the film playing past the end of its "choice" scene (51.34 s).
    const tick = (time: number) =>
      video.evaluate((v, t) => {
        Object.defineProperty(v, "currentTime", { configurable: true, get: () => t, set: () => undefined });
        v.dispatchEvent(new Event("timeupdate"));
      }, time);
    await tick(50.9);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await tick(51.5);
    const dialog = page.getByRole("dialog", { name: "Would you send it? What should Maya do?" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading")).toBeFocused();
    await dialog.getByRole("button", { name: /Send it to Rosa now/ }).click();
    await expect(dialog.getByText(/Not quite/)).toBeVisible();
    await dialog.getByRole("button", { name: /Open the guide and check/ }).click();
    await expect(dialog.getByText("✓ Right.")).toBeVisible();
    await page.waitForTimeout(600);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await dialog.getByRole("button", { name: /Continue the film/ }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // It does not ask again straight away, only after going back before the choice.
    await tick(52.5);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await context.close();
  }
  // Module 1 films have no pop-up.
  const learner = await browser.newContext();
  await signIn(learner);
  const page = await learner.newPage();
  await page.goto("/modules/ai-foundations/lessons/what-counts-as-ai");
  await page.locator("video").evaluate((v) => {
    Object.defineProperty(v, "currentTime", { configurable: true, get: () => 236.5, set: () => undefined });
    v.dispatchEvent(new Event("timeupdate"));
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await learner.close();
});

test("Episode 2.1's film asks its approved question at 1:15", async ({ page, context }) => {
  await signIn(context);
  await passUpTo(context, "talking-to-ai", "a-new-helper");
  await page.goto("/modules/talking-to-ai/lessons/a-new-helper");
  const tick = (time: number) =>
    page.locator("video").evaluate((v, t) => {
      Object.defineProperty(v, "currentTime", { configurable: true, get: () => t, set: () => undefined });
      v.dispatchEvent(new Event("timeupdate"));
    }, time);
  await tick(75);
  await tick(75.7);
  const dialog = page.getByRole("dialog", { name: /enough to trust what it says/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /Check the details someone will rely on/ }).click();
  await expect(dialog.getByText("✓ Right.")).toBeVisible();
});

test("AI for Testers is in the Deep Dive, and the old /testers page leads there", async ({ browser }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    // Reached from the "choose a path" list.
    await page.goto("/curriculum");
    await page.getByRole("link", { name: "AI for Testers" }).click();
    await expect(page).toHaveURL(/\/deep-dive#ai-for-testers$/);
    const card = page.locator("#ai-for-testers");
    await expect(card.getByRole("heading", { name: "AI for Testers" })).toBeVisible();
    await card.getByText("What's inside").click();
    await expect(card.locator("ol > li")).toHaveCount(7);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const consent = page.getByRole("button", { name: "No thanks" });
    if (await consent.isVisible().catch(() => false)) await consent.click();
    await page.waitForTimeout(600);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Old links to the early-access page land on the course card.
    await page.goto("/testers");
    await expect(page).toHaveURL(/\/deep-dive#ai-for-testers$/);
    await context.close();
  }
});

test("the dashboard shows where the learner is, time to the next certificate and recent results", async ({ browser }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 900 }]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    const page = await context.newPage();

    // Logging in with no page to return to lands on the dashboard.
    await page.goto("/sign-in");
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Welcome, Test", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Start learning" })).toHaveAttribute("href", lesson());
    await expect(page.getByText("Time to your Essentials certificate")).toBeVisible();
    await expect(page.getByText("0 of 23", { exact: true })).toBeVisible();
    await expect(page.getByText("Your knowledge check results will show here.")).toBeVisible();
    await expect(page.getByRole("link", { name: /Talking to AI/ }).locator("..").locator("..")).toContainText("Locked");

    await passUpTo(context, "ai-foundations", "before-chatgpt");
    await page.reload();
    await expect(page.getByRole("heading", { name: "Welcome back, Test", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Continue/ })).toHaveAttribute("href", lesson("before-chatgpt"));
    await expect(page.getByText("2 of 23", { exact: true })).toBeVisible();
    await expect(page.getByText("Lesson 2 knowledge check")).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Module 1 progress" })).toHaveAttribute("aria-valuetext", "2 of 6 done");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Settings are one tap away, and lead back.
    await page.getByText(ORGS_OPEN ? "More courses, organisations and settings" : "More courses, gifts and settings", { exact: true }).click();
    await page.getByRole("link", { name: /Open settings/ }).click();
    await expect(page.getByRole("heading", { name: "My account", level: 1 })).toBeVisible();
    await page.getByRole("link", { name: /My dashboard/ }).first().click();
    await expect(page).toHaveURL(`${base}/dashboard`);
    if (viewport.width < 768) await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.getByRole("link", { name: "My learning" }).first()).toHaveAttribute("aria-current", "page");
    await context.close();
  }

  // Signed out: the dashboard asks for a login and comes back.
  const guest = await browser.newContext();
  const guestPage = await guest.newPage();
  await guestPage.goto("/dashboard");
  await expect(guestPage).toHaveURL(`${base}/sign-in?callbackUrl=%2Fdashboard`);
  await guest.close();
});

test("forum: read without an account, ask from a lesson, answer, comment, mark helpful, accept and report", async ({ browser }) => {
  test.setTimeout(90_000);
  // Anyone can read; posting asks for a login.
  const visitor = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const look = await visitor.newPage();
  await look.goto("/forum");
  await expect(look.getByRole("heading", { name: "Community forum", level: 1 })).toBeVisible();
  await expect(look.getByRole("region", { name: "Sections" }).getByRole("link", { name: /Module 1: Foundations of AI/ })).toBeVisible();
  expect(await look.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page: look }).analyze()).violations).toEqual([]);
  await look.getByRole("link", { name: "Ask a question" }).click();
  await expect(look).toHaveURL(/\/sign-in\?callbackUrl=%2Fforum%2Fnew/);

  // Ada asks from Lesson 1: the section and lesson are already chosen.
  const ada = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await signIn(ada);
  const page = await ada.newPage();
  // Reading is open, but posting waits for a first knowledge check.
  await page.goto("/forum/new?section=ai-foundations");
  await expect(page.getByText("Take your first knowledge check to join in")).toBeVisible();
  await expect(page.getByRole("button", { name: "Post it" })).toHaveCount(0);
  await submitWrongCheck(ada);
  await page.goto(lesson());
  await page.getByText("Questions or feedback about this lesson?", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Lesson questions" })).toBeVisible();
  await page.getByRole("region", { name: "Lesson questions" }).getByRole("link", { name: "Ask a question" }).click();
  await expect(page.getByLabel("Section")).toHaveValue("ai-foundations");
  await expect(page.getByLabel(/Is it about a lesson/)).toHaveValue("what-counts-as-ai");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const title = `Is a spam filter AI? ${randomUUID().slice(0, 8)}`;
  await page.getByLabel(/^Title/).fill("Short");
  await page.getByLabel(/^Details/).fill("I'm not sure whether my email spam filter counts as AI. What do you think?");
  await page.getByLabel(/^Title/).evaluate((el: HTMLInputElement) => el.removeAttribute("minlength"));
  await page.getByRole("button", { name: "Post it" }).click();
  await expect(page.getByText("Write a title of at least 8 characters.")).toBeVisible();
  await expect(page.getByLabel(/^Details/)).toHaveValue(/spam filter counts as AI/, { timeout: 5000 });
  await page.getByLabel(/^Title/).fill(title);
  await page.getByRole("button", { name: "Post it" }).click();
  await expect(page.getByText("Posted. Thanks for starting the conversation.")).toBeVisible();
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /About Module 1, Lesson 1: What is AI\?/ })).toBeVisible();
  await expect(page.getByRole("main").getByText("Test L.").first()).toBeVisible();
  const threadUrl = page.url().split("?")[0];

  // Ben answers and Ada comments; links work, HTML never runs.
  const ben = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await signIn(ben);
  await submitWrongCheck(ben);
  const benPage = await ben.newPage();
  await benPage.goto(threadUrl);
  await benPage.getByRole("textbox", { name: "My answer" }).fill("Yes! It learns from examples. <b>not bold</b> See https://example.com/spam for more.");
  await benPage.getByRole("button", { name: "Post answer" }).click();
  await expect(benPage.getByRole("heading", { name: "1 answer" })).toBeVisible();
  await expect(benPage.locator("p", { hasText: "<b>not bold</b>" })).toBeVisible();
  await expect(benPage.locator("main b")).toHaveCount(0);
  await expect(benPage.getByRole("link", { name: /https:\/\/example.com\/spam/ })).toHaveAttribute("rel", "nofollow ugc noopener noreferrer");
  await benPage.getByRole("button", { name: /^Like/ }).first().click();
  await expect(benPage.getByRole("button", { name: /^✓ Like · 1/ })).toBeVisible();

  await page.reload();
  await page.getByText("Add a comment").click();
  await page.getByLabel("My comment").fill("Thanks Ben, that makes sense.");
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.locator("p", { hasText: "Thanks Ben, that makes sense." })).toBeVisible();
  await page.getByRole("button", { name: /Mark as the answer that helped/ }).click();
  await expect(page.getByText("✓ The answer that helped")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Ben reports the comment; the section list shows the question as answered.
  await benPage.reload();
  await benPage.locator("summary", { hasText: "Report comment" }).click();
  const reportForm = benPage.locator("details[open] form");
  await reportForm.getByLabel("Unkind or rude").check();
  await reportForm.getByRole("button", { name: "Send report" }).click();
  await expect(benPage.getByText("Thanks for telling us.")).toBeVisible();
  await benPage.goto("/forum/ai-foundations?filter=questions");
  await expect(benPage.getByRole("link", { name: title })).toContainText("✓ Answered");
  expect((await new AxeBuilder({ page: benPage }).analyze()).violations).toEqual([]);

  // Ben replies to Ada's comment; the reply starts with her name.
  await benPage.goto(threadUrl);
  await benPage.locator("summary", { hasText: "Reply to Test L." }).click();
  await expect(benPage.getByLabel("My reply to Test L.")).toHaveValue("@Test L. ");
  await benPage.getByLabel("My reply to Test L.").fill("@Test L. Glad it helped!");
  await benPage.getByRole("button", { name: "Post reply" }).click();
  await expect(benPage.locator("p", { hasText: "@Test L. Glad it helped!" })).toBeVisible();

  // From the module page and after a check, there's a way into the forum.
  await benPage.goto("/modules/ai-foundations");
  await expect(benPage.getByRole("heading", { name: "Talk about Module 1" })).toBeVisible();
  await expect(benPage.getByRole("region", { name: "Talk about Module 1" }).getByRole("link", { name: title })).toBeVisible();
  await benPage.getByRole("region", { name: "Talk about Module 1" }).getByRole("link", { name: /View forum/ }).click();
  await expect(benPage).toHaveURL(`${base}/forum/ai-foundations`);
  await benPage.goto(`/forum/ai-foundations?lesson=what-counts-as-ai`);
  await expect(benPage.getByText(/Showing posts about/)).toBeVisible();
  await expect(benPage.getByRole("link", { name: "Back to the lesson" })).toHaveAttribute("href", lesson());

  // The visitor can read it all but not reply.
  await look.goto(threadUrl);
  await expect(look.getByText("Thanks Ben, that makes sense.")).toBeVisible();
  await expect(look.getByRole("link", { name: "create a free account" })).toBeVisible();
  await expect(look.getByRole("textbox", { name: "My answer" })).toHaveCount(0);
  for (const c of [visitor, ada, ben]) await c.close();
});

test("learners can choose their language in settings; languages not ready yet are greyed out", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await signIn(context);
  const page = await context.newPage();
  await page.goto("/account");
  const section = page.getByRole("region", { name: "Language" });
  await expect(section.getByRole("radio", { name: "English" })).toBeChecked();
  await expect(section.getByText(/Lessons are in English for now/)).toBeVisible();
  await expect(section.getByRole("radio", { name: /Français/ })).toBeDisabled();
  await expect(section.getByText("Not ready yet")).toHaveCount(11);
  await section.getByRole("button", { name: "Save language" }).click();
  await expect(section.getByText("Language saved.")).toBeVisible();
  expect((await context.cookies(base)).find((c) => c.name === "buggle_lang")?.value).toBe("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await context.close();
});

test("organisations: create, test plan, invite, join, team progress, logo, join link and leaving", async ({ browser }) => {
  needsOrgs();
  test.setTimeout(120_000);
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const name = `QA Org ${randomUUID().slice(0, 6)}`;
  await sql`UPDATE org_plans SET price_per_seat_year = 2400, currency = 'usd', active = true WHERE code = 'content'`;
  try {
    // The public plans page shows the price set by admins.
    const owner = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await signIn(owner);
    const page = await owner.newPage();
    await page.goto("/organisations");
    await expect(page.getByRole("heading", { name: "Buggle content" })).toBeVisible();
    await expect(page.getByText("$24.00")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // Create it, then switch on a test plan (no Stripe keys on test sites).
    await page.getByRole("link", { name: /Create an organisation/ }).click();
    await page.getByLabel("Organisation name").fill(name);
    await page.getByRole("button", { name: "Create organisation" }).click();
    await expect(page.getByText(/Your organisation is ready/)).toBeVisible();
    await expect(page.getByText(/Test site:/)).toBeVisible();
    await page.getByLabel("Number of places").fill("3");
    await page.getByRole("button", { name: "Switch on test plan" }).click();
    await expect(page.getByText(/Test plan switched on/)).toBeVisible();
    await expect(page.getByText("1 used of 3")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const slug = new URL(page.url()).pathname.split("/")[2];

    // Invite Ben by email; the link is shown once, and never in the address bar.
    const ben = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const benId = await signIn(ben);
    const benEmail = emails.get(benId)!;
    await page.getByRole("navigation", { name: "Organisation" }).getByRole("link", { name: "Members" }).click();
    await page.getByLabel("Their email").fill(benEmail);
    await page.getByRole("button", { name: "Create invite" }).click();
    const link = await page.getByLabel("Invite link").inputValue();
    expect(link).toMatch(/\/join\/[A-Za-z0-9_-]{40,}$/);
    expect(page.url()).not.toContain("/join/");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    const benPage = await ben.newPage();
    await benPage.goto(link);
    await expect(benPage.getByRole("heading", { name: `Join ${name}` })).toBeVisible();
    await benPage.getByRole("button", { name: `Join ${name}` }).click();
    await expect(benPage.getByText("Welcome! You've joined.")).toBeVisible();
    await expect(benPage.getByRole("heading", { name: `You're learning with ${name}` })).toBeVisible();
    await expect(benPage.getByRole("navigation", { name: "Organisation" })).toHaveCount(0);
    expect(await benPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Members can't open the manager pages.
    await benPage.goto(`/org/${slug}/members`);
    await expect(benPage).toHaveURL(`${base}/org/${slug}`);

    // The owner sees Ben's progress after he passes Lesson 1.
    await passUpTo(ben, "ai-foundations", "ai-in-your-day");
    await page.goto(`/org/${slug}`);
    await expect(page.getByRole("progressbar", { name: "Test learner's progress" }).last()).toHaveAttribute("aria-valuetext", "1 of 23 steps");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // A join link, and a logo that members see on their dashboard.
    await page.goto(`/org/${slug}/members`);
    await page.getByRole("button", { name: "Make a join link" }).click();
    await expect(page.getByRole("textbox", { name: "Join link" })).toHaveValue(/\/join\//);
    await page.goto(`/org/${slug}/settings`);
    const png = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082", "hex");
    await page.getByLabel(/^Logo/).setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: png });
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();
    await benPage.goto("/dashboard");
    await benPage.getByText("More courses, organisations and settings", { exact: true }).click();
    await expect(benPage.getByRole("img", { name: `${name} logo` })).toBeVisible();

    // Ben leaves.
    await benPage.goto(`/org/${slug}`);
    await benPage.getByRole("button", { name: `Leave ${name}` }).click();
    await expect(benPage).toHaveURL(/\/dashboard/);
    await page.goto(`/org/${slug}/billing`);
    await expect(page.getByText("1 used of 3")).toBeVisible();
    await owner.close();
    await ben.close();
  } finally {
    await sql`DELETE FROM organisations WHERE name = ${name}`;
    await sql`UPDATE org_plans SET price_per_seat_year = 0, active = false`;
    await sql.end();
  }
});

test("lesson builder: an organisation builds a course with blocks and a check, and a member takes it in order", async ({ browser }) => {
  needsOrgs();
  test.setTimeout(150_000);
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const name = `QA Builders ${randomUUID().slice(0, 6)}`;
  const slug = `qa-builders-${randomUUID().slice(0, 8)}`;
  try {
    const owner = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const ownerId = await signIn(owner);
    const member = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const memberId = await signIn(member);
    const [org] = await sql`INSERT INTO organisations(slug, name, plan, seats, status, created_by)
      VALUES(${slug}, ${name}, 'platform', 3, 'test', ${ownerId}) RETURNING id`;
    await sql`INSERT INTO organisation_members(org_id, user_id, role) VALUES(${org.id}, ${ownerId}, 'owner'), (${org.id}, ${memberId}, 'member')`;

    // The owner starts a course from the organisation's Courses tab.
    const page = await owner.newPage();
    const addBlock = (kind: RegExp) => page.getByRole("form", { name: "Add a block" }).getByRole("button", { name: kind }).click();
    await page.goto(`/org/${slug}`);
    await page.getByRole("navigation", { name: "Organisation" }).getByRole("link", { name: "Courses" }).click();
    await page.getByLabel("Course title").fill("Safe AI at work");
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByText(/Course created/)).toBeVisible();
    // The "works best on a computer" note is for phones only.
    await expect(page.getByText("The organisation dashboard works best on a computer.")).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByText("The organisation dashboard works best on a computer.")).toBeVisible();
    // The builder itself isn't shown on phones: just a message to move to a computer.
    await expect(page.getByRole("heading", { name: "Move to a computer" })).toBeVisible();
    await expect(page.getByLabel("Course title")).toBeHidden();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.getByRole("heading", { name: "Move to a computer" })).toBeHidden();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Publishing an empty course is refused, and nothing typed is lost.
    await page.getByLabel("What learners will get from it").fill("How we use AI safely here.");
    await page.getByLabel(/Published: learners can see it/).check();
    await page.getByRole("button", { name: "Save course" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Add at least one lesson");
    await expect(page.getByLabel("What learners will get from it")).toHaveValue("How we use AI safely here.");

    // First lesson: text, a video and an image, then a one-question check.
    await page.getByLabel("New lesson title").fill("What not to paste");
    await page.getByRole("button", { name: "+ Add lesson" }).click();
    await expect(page.getByText(/Lesson added/)).toBeVisible();
    await page.getByLabel("Minutes to complete").fill("5");
    // New lessons have two ways to learn; this one is on one page.
    await expect(page.getByLabel(/^Two ways to learn/)).toBeChecked();
    await page.getByLabel(/^One page/).check();
    await page.getByRole("button", { name: "Save lesson details" }).click();
    await expect(page.getByText("Lesson saved.")).toBeVisible();

    await addBlock(/^Text/);
    const text = page.getByRole("listitem", { name: "Block 1: Text" });
    await text.getByLabel("Heading (optional)").fill("Keep it private");
    await text.getByLabel(/^Text/).fill("Never paste customer names into a chatbot.\n\n<b>Not bold</b>, just text.");
    await text.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addBlock(/^Video/);
    const video = page.getByRole("listitem", { name: "Block 2: Video" });
    await video.getByLabel(/^YouTube or Vimeo link/).fill("https://example.com/clip");
    await video.getByRole("button", { name: "Save block" }).click();
    await expect(video.getByRole("alert")).toContainText("Use a YouTube or Vimeo link.");
    await expect(video.getByLabel(/^YouTube or Vimeo link/)).toHaveValue("https://example.com/clip");
    await video.getByLabel(/^YouTube or Vimeo link/).fill("https://youtu.be/dQw4w9WgXcQ");
    await video.getByLabel(/Video title/).fill("Two-minute explainer");
    await video.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addBlock(/^Image/);
    const image = page.getByRole("listitem", { name: "Block 3: Image" });
    const png = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );
    await image.getByLabel(/^Image/).setInputFiles({ name: "dot.png", mimeType: "image/png", buffer: png });
    await image.getByLabel(/Describe the image/).fill("A single purple dot");
    await image.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();
    await expect(page.getByRole("img", { name: "A single purple dot" })).toBeVisible();

    // The image moves above the video.
    await page.getByRole("button", { name: "Move block 3 up" }).click();
    await expect(page.getByRole("listitem", { name: "Block 2: Image" })).toBeVisible();

    const check = page.locator("#check");
    await check.getByLabel("Question", { exact: true }).fill("Which is safe to paste into a chatbot?");
    await check.getByLabel("Answer 1", { exact: true }).fill("A public news article");
    await check.getByLabel("Answer 2", { exact: true }).fill("A customer's name and address");
    await check.getByLabel("Answer 1 is the right one").check();
    await check.getByLabel(/^Explanation/).fill("Public text is fine; personal details are not.");
    await check.getByRole("button", { name: "Save all questions" }).click();
    await expect(page.getByText("Knowledge check saved.")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // The preview shows what learners will see, as plain text.
    await page.getByRole("link", { name: "Preview this lesson" }).click();
    await expect(page.getByRole("heading", { name: "Keep it private" })).toBeVisible();
    await expect(page.getByText("<b>Not bold</b>, just text.")).toBeVisible();
    await expect(page.locator('iframe[title="Two-minute explainer"]')).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
    await expect(page.getByText(/knowledge check with 1 question/)).toBeVisible();
    expect((await new AxeBuilder({ page }).exclude("iframe").analyze()).violations).toEqual([]);

    // A second lesson with no check, then publish.
    await page.getByRole("link", { name: "Back to editing" }).click();
    await page.getByRole("link", { name: "← Back to the course" }).click();
    // It keeps two ways to learn, with only Read and explore filled in.
    await page.getByLabel("New lesson title").fill("Who to ask");
    await page.getByRole("button", { name: "+ Add lesson" }).click();
    await page.getByRole("tab", { name: /^Read and explore/ }).click();
    await page.getByRole("form", { name: "Add to Read and explore" }).getByRole("button", { name: /^Text/ }).click();
    await expect(page.getByText("Block added.")).toBeVisible();
    await page.getByRole("listitem", { name: "Block 1: Text" }).getByLabel(/^Text/).fill("Ask your manager first.");
    await page.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();
    await page.getByRole("link", { name: "← Back to the course" }).click();

    // A third lesson with the new blocks: parts, a narrated story, explain it,
    // a quick question, sort it and audio. Uploads go to the database here.
    await page.getByLabel("New lesson title").fill("Try it out");
    await page.getByRole("button", { name: "+ Add lesson" }).click();
    await page.getByLabel(/^One page/).check();
    await page.getByRole("button", { name: "Save lesson details" }).click();
    await expect(page.getByText("Lesson saved.")).toBeVisible();
    await page.getByRole("button", { name: "Add Watch, Learn, Try it and Reflect" }).click();
    await expect(page.getByText(/Parts added/)).toBeVisible();
    await expect(page.getByRole("listitem", { name: /^Block \d+: Lesson part$/ })).toHaveCount(4);
    const addAfter = async (n: number, kind: RegExp) => {
      const block = page.getByRole("listitem", { name: new RegExp(`^Block ${n}: `) });
      await block.getByText("+ Add a block here").click();
      await block.getByRole("form", { name: `Add a block after block ${n}` }).getByRole("button", { name: kind }).click();
      await expect(page.getByText("Block added.")).toBeVisible();
    };
    const mp3 = { name: "voice.mp3", mimeType: "audio/mpeg", buffer: Buffer.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]) };

    await addAfter(1, /^Narrated story/);
    const story = page.getByRole("listitem", { name: "Block 2: Narrated story" });
    await story.getByLabel("Story title").fill("Maya's first question");
    const scene1 = story.getByRole("listitem", { name: "Scene 1" });
    await scene1.getByLabel("Choose a file for Scene 1 picture").setInputFiles({ name: "maya.png", mimeType: "image/png", buffer: png });
    await expect(scene1.getByRole("img")).toBeVisible();
    await scene1.getByLabel("Describe the picture").fill("Maya at her laptop");
    await scene1.getByLabel("Choose a file for Scene 1 voice").setInputFiles(mp3);
    await expect(scene1.locator("audio")).toHaveCount(1);
    await scene1.getByLabel(/^Script/).fill("Maya types her first question.");
    await story.getByRole("button", { name: "+ Add a scene" }).click();
    await story.getByRole("listitem", { name: "Scene 2" }).getByLabel(/^Script/).fill("The answer surprises her.");
    await story.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addAfter(3, /^Explain it/);
    const explain = page.getByRole("listitem", { name: "Block 4: Explain it" });
    await explain.getByLabel(/^Key idea/).fill("AI finds patterns in lots of examples.");
    await explain.getByLabel(/^Explanation/).fill("It learns what usually comes next.");
    // Changes save as you type.
    await expect(explain.getByText("All changes saved")).toBeVisible();

    await addAfter(5, /^Quick question/);
    const q = page.getByRole("listitem", { name: "Block 6: Quick question" });
    await q.getByLabel("Question", { exact: true }).fill("Which of these uses AI?");
    await q.getByLabel("Answer 1", { exact: true }).fill("A light switch");
    await q.getByLabel("Answer 2", { exact: true }).fill("A spam filter");
    await q.getByLabel("Answer 2 is the right one").check();
    await q.getByLabel(/^Why that/).fill("It learns from emails people mark as spam.");
    await q.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addAfter(6, /^Sort it/);
    const sort = page.getByRole("listitem", { name: "Block 7: Sort it" });
    await sort.getByLabel("What to sort").fill("Which of these use AI?");
    await sort.getByLabel("First group", { exact: true }).fill("AI");
    await sort.getByLabel(/^Cards that belong in the first group/).fill("Spam filter\nFace unlock");
    await sort.getByLabel("Second group", { exact: true }).fill("Not AI");
    await sort.getByLabel(/^Cards that belong in the second group/).fill("Calculator");
    await sort.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addBlock(/^Audio/);
    const audio = page.getByRole("listitem", { name: "Block 9: Audio" });
    await audio.getByLabel("Choose a file for Recording").setInputFiles(mp3);
    await audio.getByLabel(/^Transcript/).fill("Welcome to the lesson.");
    await expect(audio.getByText("All changes saved")).toBeVisible();
    // Errors are shown on the block, and nothing typed is lost.
    await expect(page.getByRole("listitem", { name: "Block 3: Lesson part" }).getByLabel(/^Part name/)).toHaveValue("Learn");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // A wide screen shows the live preview next to the blocks.
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.reload();
    const preview = page.getByRole("complementary", { name: /Live preview/ });
    await expect(preview.getByRole("heading", { name: "AI finds patterns in lots of examples." })).toBeVisible();
    await expect(preview.getByRole("navigation", { name: "In this lesson" }).getByRole("link")).toHaveCount(4);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Drag the audio block above the block before it.
    await page.getByRole("listitem", { name: "Block 8: Lesson part" }).scrollIntoViewIfNeeded();
    await page.getByRole("listitem", { name: "Block 9: Audio" }).locator("span[title='Drag to move']").dragTo(page.getByRole("listitem", { name: "Block 8: Lesson part" }), {
      targetPosition: { x: 40, y: 8 },
    });
    await expect(page.getByText("New order saved.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("listitem", { name: "Block 8: Audio" })).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole("link", { name: "← Back to the course" }).click();
    await page.getByLabel(/Published: learners can see it/).check();
    await page.getByRole("button", { name: "Save course" }).click();
    await expect(page.getByText(/Course published/)).toBeVisible();

    // Someone outside the organisation can't see it, or open the builder.
    const outsider = await browser.newContext();
    await signIn(outsider);
    const outsiderPage = await outsider.newPage();
    await outsiderPage.goto("/courses");
    await expect(outsiderPage.getByText("Safe AI at work")).toHaveCount(0);
    const courseLink = await page.getByRole("link", { name: "Open as a learner" }).getAttribute("href");
    expect((await outsiderPage.goto(courseLink!))!.status()).toBe(404);
    expect((await outsiderPage.goto(`/org/${slug}/courses`))!.status()).toBe(404);
    await outsider.close();

    // The member takes it on a phone, one lesson at a time.
    const m = await member.newPage();
    await m.goto("/courses");
    await expect(m.getByText(`From ${name}`)).toBeVisible();
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    await m.getByRole("link", { name: /Open course/ }).click();
    await expect(m.getByRole("heading", { name: "Safe AI at work" })).toBeVisible();
    await expect(m.getByText("Finish the lesson before first").first()).toBeVisible();
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    expect(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await m.getByRole("link", { name: /Start the course/ }).click();
    await expect(m.getByRole("heading", { name: "What not to paste" })).toBeVisible();
    await expect(m.getByText("About 5 minutes")).toBeVisible();
    await m.getByRole("button", { name: "Open the knowledge check" }).click();
    await m.getByLabel("A customer's name and address").check();
    await m.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(m.getByText("Review your answers", { exact: true })).toBeVisible();
    await m.getByRole("button", { name: "Retry this assessment", exact: true }).click();
    await m.getByLabel("A public news article").check();
    await m.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(m.getByText("Knowledge check passed", { exact: true })).toBeVisible();
    expect((await new AxeBuilder({ page: m }).exclude("iframe").analyze()).violations).toEqual([]);
    expect(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await m.getByRole("link", { name: /Next lesson: Who to ask/ }).click();
    // Only Read and explore has anything, so there's no choice to make.
    await expect(m.getByRole("heading", { name: "Read and explore", level: 2 })).toBeVisible();
    await expect(m.getByRole("button", { name: /^Watch & Listen/ })).toHaveCount(0);
    await expect(m.getByText("Ask your manager first.")).toBeVisible();
    await m.getByRole("button", { name: "Mark as done" }).click();

    // The third lesson: its parts, the story, and practice with feedback.
    await expect(m.getByRole("heading", { name: "Try it out", level: 1 })).toBeVisible();
    await expect(m.getByRole("navigation", { name: "In this lesson" }).getByRole("link")).toHaveCount(4);
    await expect(m.getByRole("heading", { name: "Learn", level: 2 })).toBeVisible();
    await expect(m.getByRole("img", { name: "Maya at her laptop" })).toBeVisible();
    await expect(m.getByText("Maya types her first question.").first()).toBeVisible();
    await expect(m.getByText("Scene 1 of 2")).toBeVisible();
    await m.getByRole("button", { name: "Next scene" }).click();
    await expect(m.getByText("Scene 2 of 2")).toBeVisible();
    await expect(m.getByText("The answer surprises her.").first()).toBeVisible();
    // Scene 2 has no recording; the audio block has one.
    await expect(m.locator("audio")).toHaveCount(1);
    const quick = m.getByRole("region", { name: "Which of these uses AI?" });
    await quick.getByRole("button", { name: "Check my answer" }).click();
    await expect(quick.getByText("Choose an answer first.")).toBeVisible();
    await quick.getByLabel("A light switch").check();
    await quick.getByRole("button", { name: "Check my answer" }).click();
    await expect(quick.getByText('Not quite. The answer is "A spam filter".')).toBeVisible();
    await expect(quick.getByText("It learns from emails people mark as spam.")).toBeVisible();
    const sorting = m.getByRole("region", { name: "Which of these use AI?" });
    for (const [card, group] of [["Spam filter", "AI"], ["Face unlock", "AI"], ["Calculator", "Not AI"]])
      await sorting.getByRole("group", { name: card }).getByText(group, { exact: true }).click();
    await sorting.getByRole("button", { name: "Check my answers" }).click();
    await expect(sorting.getByText("3 of 3 right. Well done.")).toBeVisible();
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    expect(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await m.getByRole("button", { name: "Mark as done" }).click();
    await expect(m.getByText(/finished every lesson in this course/)).toBeVisible();
    await expect(m.getByText("3 of 3 lessons done")).toBeVisible();

    // Members can't open the builder.
    await m.goto(`/org/${slug}/courses`);
    await expect(m).toHaveURL(`${base}/org/${slug}`);
    await owner.close();
    await member.close();
  } finally {
    await sql`DELETE FROM courses WHERE organization_id IN (SELECT id::text FROM organisations WHERE slug = ${slug})`;
    await sql`DELETE FROM organisations WHERE slug = ${slug}`;
    await sql.end();
  }
});

test("lesson builder: two ways to learn, with steps and the new blocks, taken on a phone", async ({ browser }) => {
  needsOrgs();
  test.setTimeout(150_000);
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const name = `QA Two Ways ${randomUUID().slice(0, 6)}`;
  const slug = `qa-two-ways-${randomUUID().slice(0, 8)}`;
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  try {
    const owner = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const ownerId = await signIn(owner);
    const member = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const memberId = await signIn(member);
    const [org] = await sql`INSERT INTO organisations(slug, name, plan, seats, status, created_by)
      VALUES(${slug}, ${name}, 'platform', 3, 'test', ${ownerId}) RETURNING id`;
    await sql`INSERT INTO organisation_members(org_id, user_id, role) VALUES(${org.id}, ${ownerId}, 'owner'), (${org.id}, ${memberId}, 'member')`;

    const page = await owner.newPage();
    await page.goto(`/org/${slug}`);
    await page.getByRole("navigation", { name: "Organisation" }).getByRole("link", { name: "Courses" }).click();
    await page.getByLabel("Course title").fill("Scams and AI");
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByText(/Course created/)).toBeVisible();
    await page.getByLabel("New lesson title").fill("Is it really your bank?");
    await page.getByRole("button", { name: "+ Add lesson" }).click();
    await expect(page.getByText(/Lesson added/)).toBeVisible();

    // Three tabs; empty ones are hidden from learners.
    const tabs = page.getByRole("tablist", { name: "Parts of the lesson" });
    await expect(tabs.getByRole("tab")).toHaveText([/Watch and listen/, /Read and explore/, /Knowledge check/]);
    await expect(tabs.getByRole("tab", { name: /Watch and listen/ })).toContainText("Empty: hidden from learners");

    // Watch and listen: a narrated story.
    await page.getByRole("form", { name: "Add to Watch and listen" }).getByRole("button", { name: /^Narrated story/ }).click();
    await expect(page.getByText("Block added.")).toBeVisible();
    const story = page.getByRole("listitem", { name: "Block 1: Narrated story" });
    await story.getByLabel("Story title").fill("Amaka's text message");
    await story.getByRole("listitem", { name: "Scene 1" }).getByLabel(/^Script/).fill("Amaka gets a text that says it's from her bank.");
    await story.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();
    await expect(tabs.getByRole("tab", { name: /Watch and listen/ })).toContainText("1 block");

    // Read and explore: four steps, then a new block in each.
    await tabs.getByRole("tab", { name: /Read and explore/ }).click();
    await page.getByRole("button", { name: "Add four steps" }).click();
    await expect(page.getByText(/Four steps added/)).toBeVisible();
    await expect(page.getByRole("listitem", { name: /^Block \d+: Step$/ })).toHaveCount(4);
    await expect(tabs.getByRole("tab", { name: /Read and explore/ })).toContainText("4 steps");
    const addAfter = async (n: number, kind: RegExp) => {
      const block = page.getByRole("listitem", { name: new RegExp(`^Block ${n}: `) });
      await block.getByText("+ Add a block here").click();
      await block.getByRole("form", { name: `Add a block after block ${n}` }).getByRole("button", { name: kind }).click();
      await expect(page.getByText("Block added.")).toBeVisible();
    };

    await addAfter(1, /^AI reply/);
    const ai = page.getByRole("listitem", { name: "Block 2: AI reply" });
    await ai.getByLabel("What they ask").fill("Is this text from my bank real?");
    await ai.getByLabel(/^The AI tool's reply/).fill("I can't tell from here. Call your bank on the number on your card.");
    await ai.getByLabel(/^What to notice/).fill("It doesn't guess. It sends you to a source you trust.");
    await ai.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addAfter(3, /^Spot the mistakes/);
    const spot = page.getByRole("listitem", { name: "Block 4: Spot the mistakes" });
    await spot.getByLabel(/^Instruction/).fill("This message has a mistake. Tap it.");
    await spot.getByLabel(/^Text with mistakes/).fill("My account is locked. [Reply with your PIN to unlock it.|Banks never ask for your PIN.] Thank you.");
    await spot.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addAfter(5, /^Put it in order/);
    const order = page.getByRole("listitem", { name: "Block 6: Put it in order" });
    await order.getByLabel(/^Instruction/).fill("Put these steps in order.");
    await order.getByLabel(/^Cards, in the right order/).fill("Stop\nCheck who sent it\nAsk someone you trust");
    await order.getByLabel(/^Explanation/).fill("Stop first, then check, then ask.");
    await order.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();

    await addAfter(7, /^Explore a picture/);
    const pic = page.getByRole("listitem", { name: "Block 8: Explore a picture" });
    await pic.getByLabel(/^Instruction/).fill("Tap each number to see a warning sign.");
    await pic.getByLabel(/^Describe the picture/).fill("A text message on a phone screen");
    await pic.getByLabel("Choose a file for Picture").setInputFiles({ name: "phone.png", mimeType: "image/png", buffer: png });
    await pic.locator(".cursor-crosshair").click({ position: { x: 60, y: 40 } });
    const point = pic.getByRole("listitem", { name: "Point 1" });
    await expect(point.getByLabel("Name")).toBeFocused();
    await point.getByLabel("Name").fill("Sender");
    await point.getByLabel("What learners find out").fill("Banks text from a short number, not a mobile number.");
    await pic.getByRole("button", { name: "Save block" }).click();
    await expect(page.getByText("Block saved.")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // A block can move to the other tab.
    await addAfter(8, /^Tip or note/);
    await page.getByRole("listitem", { name: "Block 9: Tip or note" }).getByRole("button", { name: /Move to Watch and listen/ }).click();
    await expect(page.getByText("Block moved to Watch and listen.")).toBeVisible();
    await tabs.getByRole("tab", { name: /Watch and listen/ }).click();
    await page.getByRole("listitem", { name: "Block 2: Tip or note" }).getByRole("button", { name: "Remove block 2" }).click();
    await expect(page.getByText("Block removed.")).toBeVisible();

    // The knowledge check is the third tab, and the tabs work from the keyboard.
    await tabs.getByRole("tab", { name: /Watch and listen/ }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(tabs.getByRole("tab", { name: /Knowledge check/ })).toHaveAttribute("aria-selected", "true");
    const check = page.locator("#check");
    await check.getByLabel("Question", { exact: true }).fill("A text asks for your PIN. What do you do?");
    await check.getByLabel("Answer 1", { exact: true }).fill("Call the bank on the number on your card");
    await check.getByLabel("Answer 2", { exact: true }).fill("Reply quickly");
    await check.getByLabel("Answer 1 is the right one").check();
    await check.getByLabel(/^Explanation/).fill("Check through a number you already trust.");
    await check.getByRole("button", { name: "Save all questions" }).click();
    await expect(page.getByText("Knowledge check saved.")).toBeVisible();

    // The preview shows the two ways too.
    await page.getByRole("link", { name: "Preview this lesson" }).click();
    await expect(page.getByRole("heading", { name: "Watch or read: both cover the same ideas" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole("link", { name: "Back to editing" }).click();
    await page.getByRole("link", { name: "← Back to the course" }).click();
    await page.getByLabel(/Published: learners can see it/).check();
    await page.getByRole("button", { name: "Save course" }).click();
    await expect(page.getByText(/Course published/)).toBeVisible();
    const courseLink = (await page.getByRole("link", { name: "Open as a learner" }).getAttribute("href"))!;

    // A member takes it on a phone.
    const m = await member.newPage();
    await m.goto(courseLink);
    await m.getByRole("link", { name: /Start the course/ }).click();
    await expect(m.getByRole("heading", { name: "Is it really your bank?", level: 1 })).toBeVisible();
    await expect(m.getByText("Step 1 · Learn it")).toBeVisible();
    await expect(m.getByRole("button", { name: /^Watch & Listen/ })).toHaveAttribute("aria-pressed", "true");
    await expect(m.getByRole("button", { name: /^Read & Explore/ })).toContainText("Interactive guide · 4 short steps");
    await expect(m.getByText("Amaka gets a text that says it's from her bank.").first()).toBeVisible();
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    await m.getByRole("button", { name: "Prefer reading? Switch to Read & Explore" }).click();
    await expect(m.getByRole("button", { name: /^Read & Explore/ })).toHaveAttribute("aria-pressed", "true");

    // Step 1: the AI reply types itself out.
    await expect(m.getByRole("heading", { name: "The big idea", level: 3 })).toBeVisible();
    await expect(m.getByText("Asking AI assistant")).toBeVisible();
    await expect(m.getByRole("button", { name: "↻ Play the reply again" })).toBeVisible({ timeout: 10_000 });
    await expect(m.getByText("Call your bank on the number on your card.", { exact: false }).last()).toBeVisible();
    await expect(m.getByText("It doesn't guess. It sends you to a source you trust.")).toBeVisible();
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    await m.getByRole("button", { name: "Continue" }).click();

    // Step 2: spot the mistake.
    await expect(m.getByRole("heading", { name: "See it in action", level: 3 })).toBeFocused();
    await m.getByRole("button", { name: "Reply with your PIN to unlock it." }).click();
    await m.getByRole("button", { name: "Thank you." }).click();
    await m.getByRole("button", { name: "Thank you." }).press("Enter");
    await m.getByRole("button", { name: "Check what I found" }).click();
    await expect(m.getByText("You found 1 of 1 mistake.")).toBeVisible();
    await expect(m.getByText("Banks never ask for your PIN.")).toBeVisible();
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    await m.getByRole("button", { name: "Continue" }).click();

    // Step 3: put it in order. The cards start mixed up.
    await expect(m.getByRole("heading", { name: "Try it yourself", level: 3 })).toBeVisible();
    await m.getByRole("button", { name: "Check the order" }).click();
    await expect(m.getByText(/of 3 in the right place/)).toBeVisible();
    await m.getByRole("button", { name: "Show me the right order" }).click();
    await m.getByRole("button", { name: "Check the order" }).click();
    await expect(m.getByText("All in the right order. Well done.")).toBeVisible();
    await expect(m.getByText("Stop first, then check, then ask.")).toBeVisible();
    // ↓ moves a card, and focus stays with it.
    await m.getByRole("button", { name: 'Move "Stop" down' }).click();
    await expect(m.getByRole("button", { name: 'Move "Stop" down' })).toBeFocused();
    await expect(m.getByRole("listitem").filter({ hasText: "Stop" }).locator("span").first()).toHaveText("2");
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    await m.getByRole("button", { name: "Continue" }).click();

    // Step 4: explore the picture.
    await expect(m.getByRole("heading", { name: "Think about it", level: 3 })).toBeVisible();
    await expect(m.getByText("0 of 1 points explored")).toBeVisible();
    await m.getByRole("button", { name: "Point 1: Sender" }).click();
    await expect(m.getByText("Banks text from a short number, not a mobile number.").first()).toBeVisible();
    await expect(m.getByText("1 of 1 points explored")).toBeVisible();
    expect((await new AxeBuilder({ page: m }).analyze()).violations).toEqual([]);
    expect(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // The browser remembers the place.
    await m.reload();
    await expect(m.getByRole("heading", { name: "Think about it", level: 3 })).toBeVisible();
    await expect(m.getByRole("button", { name: /^Read & Explore/ })).toHaveAttribute("aria-pressed", "true");

    // Then Step 2: the knowledge check.
    await m.getByRole("link", { name: "Take the knowledge check" }).click();
    await expect(m.getByText("Step 2 · Check it")).toBeVisible();
    await m.getByRole("button", { name: "Open the knowledge check" }).click();
    await m.getByLabel("Call the bank on the number on your card").check();
    await m.getByRole("button", { name: "Submit knowledge check" }).click();
    await expect(m.getByText("Knowledge check passed", { exact: true })).toBeVisible();
    await owner.close();
    await member.close();
  } finally {
    await sql`DELETE FROM courses WHERE organization_id IN (SELECT id::text FROM organisations WHERE slug = ${slug})`;
    await sql`DELETE FROM organisations WHERE slug = ${slug}`;
    await sql.end();
  }
});

test("lesson builder: uploading a video file ticks \"A video file I upload\" and saves", async ({ browser }) => {
  needsOrgs();
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const slug = `qa-video-${randomUUID().slice(0, 8)}`;
  const mp4 = { name: "clip.mp4", mimeType: "video/mp4", buffer: Buffer.from([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]) };
  try {
    const owner = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const ownerId = await signIn(owner);
    const [org] = await sql`INSERT INTO organisations(slug, name, plan, seats, status, created_by)
      VALUES(${slug}, ${"QA Video " + slug}, 'platform', 3, 'test', ${ownerId}) RETURNING id`;
    await sql`INSERT INTO organisation_members(org_id, user_id, role) VALUES(${org.id}, ${ownerId}, 'owner')`;
    const page = await owner.newPage();
    await page.goto(`/org/${slug}/courses`);
    await page.getByLabel("Course title").fill("Video upload");
    await page.getByRole("button", { name: "Create course" }).click();
    await expect(page.getByText(/Course created/)).toBeVisible();
    await page.getByLabel("New lesson title").fill("A clip");
    await page.getByRole("button", { name: "+ Add lesson" }).click();
    await expect(page.getByText(/Lesson added/)).toBeVisible();

    await page.getByRole("form", { name: "Add to Watch and listen" }).getByRole("button", { name: /^Video/ }).click();
    await expect(page.getByText("Block added.")).toBeVisible();
    const video = page.getByRole("listitem", { name: "Block 1: Video" });
    // A new video block starts on the link option.
    await expect(video.getByLabel("A YouTube or Vimeo link")).toBeChecked();
    await video.getByLabel("Choose a file for Video file").setInputFiles(mp4);
    await expect(video.getByLabel("A video file I upload")).toBeChecked();
    await expect(video.getByText("All changes saved")).toBeVisible();
    await expect(video.getByRole("alert")).toHaveCount(0);
    // It stays an upload after a reload.
    await page.reload();
    await expect(page.getByRole("listitem", { name: "Block 1: Video" }).getByLabel("A video file I upload")).toBeChecked();
    await owner.close();
  } finally {
    await sql`DELETE FROM courses WHERE organization_id IN (SELECT id::text FROM organisations WHERE slug = ${slug})`;
    await sql`DELETE FROM organisations WHERE slug = ${slug}`;
    await sql.end();
  }
});

test("the header shows the learner's short name and photo; photos can be added and removed in settings", async ({ browser }) => {
  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport });
    await signIn(context);
    const page = await context.newPage();
    await page.goto("/dashboard");
    const phone = viewport.width < 1024;
    if (phone) await page.getByRole("button", { name: "Menu" }).click();
    const accountLink = page.getByRole("banner").getByRole("link", { name: /My account/ }).filter({ visible: true });
    if (!phone) {
      await expect(accountLink).toContainText("Test L.");
      await expect(accountLink.getByText("TL", { exact: true })).toBeVisible();
    } else await expect(page.getByText("Signed in as Test L.")).toBeVisible();
    await accountLink.click();

    // Settings: sections menu, then add a photo. It's made into a small square in the browser.
    await expect(page.getByRole("navigation", { name: "Settings sections" }).getByRole("link")).toHaveCount(9);
    await expect(page.getByRole("navigation", { name: "Settings sections" }).getByRole("link", { name: "Help and support" })).toBeVisible();
    await expect(page.getByRole("contentinfo").getByRole("link", { name: "Help" })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("link", { name: "Help" })).toHaveCount(0);
    await expect(page.getByRole("img", { name: "My initials, Test learner" })).toBeVisible();
    const canvasPng = await page.evaluate(async () => {
      const c = document.createElement("canvas");
      c.width = 900;
      c.height = 600;
      const x = c.getContext("2d")!;
      x.fillStyle = "#7155d9";
      x.fillRect(0, 0, 900, 600);
      const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/png"));
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    });
    await page.getByLabel("Choose a photo").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: Buffer.from(canvasPng) });
    await expect(page.getByRole("img", { name: "Your new photo, not saved yet" })).toBeVisible();
    await page.getByRole("button", { name: "Save photo" }).click();
    await expect(page.getByText("Your photo has been saved.")).toBeVisible();
    const photo = page.getByRole("img", { name: "My profile photo" });
    await expect(photo).toBeVisible();
    const src = (await photo.getAttribute("src"))!;
    expect(src).toMatch(/^\/api\/avatars\/[0-9a-f-]{36}$/);
    const served = await context.request.get(base + src);
    expect(served.headers()["content-type"]).toBe("image/jpeg");
    expect((await served.body()).length).toBeLessThan(60_000);
    if (!phone) await expect(page.getByRole("link", { name: "My account: Test L." }).locator(`img[src="${src}"]`)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("button", { name: "Remove photo" }).click();
    await expect(page.getByText(/Your photo has been removed/)).toBeVisible();
    expect((await context.request.get(base + src)).status()).toBe(404);
    await context.close();
  }
});

test("rewards: points and badges for passing checks, a leaderboard, and hiding from it", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await signIn(context);
  await passUpTo(context, "ai-foundations", "ai-in-your-day");
  const page = await context.newPage();

  await page.goto("/dashboard");
  const points = page.getByRole("region", { name: "My points" });
  await expect(points.getByText("This week")).toBeVisible();
  await expect(points.locator("dd").first()).toHaveText("15");
  await points.getByRole("link", { name: "See the leaderboard" }).click();

  await expect(page.getByRole("heading", { name: "Leaderboard", level: 1 })).toBeVisible();
  await expect(page.getByText(/never change your scores or certificates/)).toBeVisible();
  const me = page.locator("li", { hasText: "You" }).filter({ hasText: "Test L." });
  await expect(me).toContainText("15");
  await expect(page.getByRole("listitem").filter({ hasText: "Bullseye (earned)" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "First question (not yet)" })).toBeVisible();
  // How to earn points is folded away until opened.
  await expect(page.getByRole("cell", { name: "Ask a question in the forum" })).toBeHidden();
  await page.getByText("How to earn points").click();
  await expect(page.getByRole("cell", { name: "Ask a question in the forum" })).toBeVisible();
  await page.getByRole("link", { name: "All time" }).click();
  await expect(page.getByRole("heading", { name: "All time" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Hiding from leaderboards keeps the points but takes the learner off the list.
  await page.goto("/account#profile");
  await page.getByLabel(/Show me on leaderboards/).uncheck();
  await page.getByRole("region", { name: "Profile" }).getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(/You're hidden from leaderboards/)).toBeVisible();
  await page.goto("/leaderboard");
  await expect(page.getByText(/You're hidden from leaderboards, so other people/)).toBeVisible();
  await expect(page.locator("li", { hasText: "Test L." }).filter({ hasText: "You" })).toHaveCount(0);
  await context.close();
});

test("dark mode: follows the device, can be switched and saved, and the main pages stay readable", async ({ browser }) => {
  test.setTimeout(150_000);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "dark" });
  await signIn(context);
  const page = await context.newPage();
  const pages = ["/", "/welcome", "/curriculum", "/modules/ai-foundations", "/forum", ...(ORGS_OPEN ? ["/organisations"] : []), "/dashboard", "/account", "/leaderboard", "/courses", "/verify", "/nothing-here"];
  for (const path of pages) {
    await page.goto(path);
    await page.waitForTimeout(700);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), path).toBe("rgb(15, 20, 36)");
    const { violations } = await new AxeBuilder({ page }).exclude("iframe").analyze();
    expect(violations.map((v) => `${path}: ${v.id} ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`)).toEqual([]);
  }

  // The header button switches to light, and the choice is kept on this device.
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(246, 245, 251)");

  // Settings: back to following the device.
  await page.goto("/account#appearance");
  await expect(page.getByRole("radio", { name: /^Light/ })).toBeChecked();
  await page.getByRole("radio", { name: /Same as my device/ }).check();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /./);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(15, 20, 36)");
  await context.close();
});

test("Deep Dive: What is AI is open without the Essentials, Chapter 1 is free, a test purchase opens the rest, then a certificate", async ({ browser }) => {
  test.setTimeout(120_000);
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const slug = `what-is-ai-${randomUUID().slice(0, 6)}`;
  const previous = await sql`SELECT id FROM courses WHERE is_foundation`;
  await sql`UPDATE courses SET is_foundation = false WHERE is_foundation`;
  try {
    // "What is AI": two chapters of one unit each, the first one free.
    const [c] = await sql`INSERT INTO courses(slug, title, summary, source, kind, is_foundation, free_chapters, status)
      VALUES(${slug}, 'What is AI', 'The starting point for every AI course.', 'builder', 'deep_dive', true, 1, 'published') RETURNING id`;
    for (const [i, title] of ["How AI learns", "Where AI goes wrong"].entries()) {
      const [s] = await sql`INSERT INTO course_sections(course_id, level, position, slug, title, status)
        VALUES(${c.id}, 'essentials', ${i + 1}, ${`ch-${i + 1}`}, ${title}, 'published') RETURNING id`;
      const [item] = await sql`INSERT INTO course_items(course_id, section_id, position, slug, title, status)
        VALUES(${c.id}, ${s.id}, 1, ${`unit-${i + 1}`}, ${`Unit ${i + 1}: ${title}`}, 'published') RETURNING id`;
      await sql`INSERT INTO content_blocks(item_id, position, type, data) VALUES(${item.id}, 1, 'text', ${sql.json({ body: `Reading for unit ${i + 1}.` })})`;
    }

    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await signIn(context);
    const page = await context.newPage();

    // No Essentials needed: "What is AI" opens straight from the Deep Dive.
    await page.goto("/deep-dive");
    await expect(page.getByRole("heading", { name: "The Deep Dive", level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Start here/ })).toBeVisible();
    await expect(page.getByText("After the Essentials")).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.getByRole("link", { name: /Open course\s?: What is AI/ }).click();

    // Chapter 1 is free, Chapter 2 is paid.
    await expect(page.getByRole("heading", { name: /Unlock the whole course/ })).toBeVisible();
    await expect(page.getByText("The first chapter is free.", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Chapter 1: How AI learns" })).toBeVisible();
    await expect(page.getByText("💳 Unlock to open")).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("link", { name: /Start the course/ }).click();
    await expect(page.getByText("Reading for unit 1.")).toBeVisible();
    await page.getByRole("button", { name: "Mark as done" }).click();
    await expect(page.getByText("💳 Unlock to open")).toBeVisible();

    // The paid unit asks to unlock; the test purchase (test sites only) opens it.
    await page.goto(`/learn/${slug}/unit-2`);
    await expect(page.getByRole("heading", { name: /Unlock the whole course/ })).toBeVisible();
    await page.getByRole("button", { name: "Test purchase: this course" }).click();
    await expect(page.getByText(/Test purchase done: no payment was taken/)).toBeVisible();
    await expect(page.getByText(/Unlocked for good/)).toBeVisible();
    await page.getByRole("link", { name: /Continue: Unit 2/ }).click();
    await page.getByRole("button", { name: "Mark as done" }).click();

    // Finished: a certificate for this course.
    await expect(page.getByText(/finished every unit in this course/)).toBeVisible();
    await page.getByRole("link", { name: /Get my certificate/ }).click();
    await expect(page.getByRole("heading", { name: "What is AI", level: 1 })).toBeVisible();
    await page.getByRole("button", { name: /Create my certificate|Create certificate/ }).click();
    await expect(page.getByText(/BL-D-/).first()).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await context.close();
  } finally {
    await sql`DELETE FROM certificates WHERE course_slug = ${slug}`;
    await sql`DELETE FROM courses WHERE slug = ${slug}`;
    for (const p of previous) await sql`UPDATE courses SET is_foundation = true WHERE id = ${p.id}`;
    await sql.end();
  }
});

test("prices: the public page shows what's free and what's paid, and Settings lists purchases", async ({ browser }) => {
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    await page.goto("/pricing");
    await expect(page.getByRole("heading", { name: /Free for everyone/ })).toBeVisible();
    await expect(page.getByText("Opening soon").first()).toBeVisible();
    // No offer is mentioned while nothing can be bought.
    await expect(page.getByText(/off your first purchase/)).toHaveCount(0);
    await sql`UPDATE learner_prices SET amount = CASE code WHEN 'course' THEN 2900 WHEN 'all_month' THEN 999 ELSE 7900 END, active = true`;
    await page.reload();
    await expect(page.getByText("$29.00", { exact: true })).toBeVisible();
    if (ORGS_OPEN) await expect(page.getByText(/Places on a course:.*\(\$29\.00\)/)).toBeVisible();
    else await expect(page.getByText(/Each code gives one person a course to keep for\s+good, at \$29\.00 per person/)).toBeVisible();
    await expect(page.getByText("$9.99")).toBeVisible();
    await expect(page.getByText("$79.00")).toBeVisible();
    await expect(page.getByText(/20% off your first purchase/)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const id = await signIn(context);
    await sql`INSERT INTO purchases(learner_id, kind, course_title, amount_paid, currency, discount) VALUES(${id}, 'course', 'AI for Frontend', 2320, 'usd', 'launch')`;
    await page.goto("/account#purchases");
    const section = page.getByRole("region", { name: "Purchases" });
    await expect(section.getByText("AI for Frontend")).toBeVisible();
    await expect(section.getByText(/\$23\.20/)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await context.close();
  } finally {
    await sql`UPDATE learner_prices SET amount = 0, active = false`;
    await sql.end();
  }
});

test("gifts: a learner gives a course and a friend opens it with the code; an organisation gives a place to a member", async ({ browser }) => {
  test.setTimeout(120_000);
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const slug = `ai-gift-${randomUUID().slice(0, 6)}`;
  const orgName = `QA Gift Org ${randomUUID().slice(0, 6)}`;
  const [c] = await sql`INSERT INTO courses(slug, title, summary, source, kind, free_chapters, catalogue_position, status)
    VALUES(${slug}, 'AI for Gift Tests', 'A course to give.', 'builder', 'deep_dive', 1, 5, 'published') RETURNING id`;
  try {
    // The buyer makes a test gift (no Stripe keys on test sites).
    const buyer = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await signIn(buyer);
    const page = await buyer.newPage();
    await page.goto(`/gift?course=${slug}#buy`);
    await expect(page.getByRole("heading", { name: "Give someone a head start with AI", level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.getByLabel("Which course")).toHaveValue(slug);
    await page.getByLabel(/Who is it for/).fill("Tolu");
    await page.getByLabel(/A short message/).fill("Happy birthday!");
    await page.getByRole("button", { name: "Make a test gift (no payment)" }).click();
    await expect(page.getByText(/Your gift is ready/)).toBeVisible();
    const gifts = page.getByRole("region", { name: "My gifts" });
    await expect(gifts.getByText("AI for Gift Tests")).toBeVisible();
    await expect(gifts.getByText("Not used yet")).toBeVisible();
    const code = (await gifts.locator("code").first().textContent())!;
    expect(code).toMatch(/^[2-9A-HJKMNP-Z]{4}(-[2-9A-HJKMNP-Z]{4}){3}$/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    // A wrong code gets a plain message; the right one opens the course for good.
    const friend = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await signIn(friend);
    const fpage = await friend.newPage();
    await fpage.goto("/gift#redeem");
    await fpage.getByRole("textbox", { name: "Gift code" }).fill("ABCD-EFGH-JKMN-PQRS");
    await fpage.getByRole("button", { name: "Open my gift" }).click();
    await expect(fpage.getByRole("region", { name: "Got a gift code?" }).getByRole("alert")).toContainText("isn't right");
    await fpage.getByRole("textbox", { name: "Gift code" }).fill(code.toLowerCase());
    await fpage.getByRole("button", { name: "Open my gift" }).click();
    await expect(fpage).toHaveURL(new RegExp(`/learn/${slug}`));
    await expect(fpage.getByText(/Your gift is open/)).toBeVisible();

    await page.reload();
    await expect(gifts.getByText(/Used on/)).toBeVisible();
    await expect(gifts.locator("code")).toHaveCount(0);

    // The unlock panel and the prices page point to gifts.
    await page.goto("/pricing");
    await expect(page.getByRole("link", { name: "Give a gift" })).toBeVisible();

    // A team lead buys a code for each person in one go, and downloads them.
    await page.goto(`/gift?course=${slug}#buy`);
    await page.getByLabel(/Who is it for/).fill("Sales team");
    await page.getByLabel("How many gift codes?").fill("5");
    await page.getByRole("button", { name: "Make a test gift (no payment)" }).click();
    await expect(page.getByText(/Your gift codes are ready/)).toBeVisible();
    await expect(gifts.getByText("5 × AI for Gift Tests")).toBeVisible();
    await expect(gifts.getByText("0 of 5 used")).toBeVisible();
    const download = page.waitForEvent("download");
    await gifts.getByRole("link", { name: "Download all codes (spreadsheet)" }).click();
    const sheet = await (await download).path();
    const rows = (await import("node:fs")).readFileSync(sheet, "utf8").trim().split(/\r?\n/);
    expect(rows).toHaveLength(6);
    expect(rows[1]).toMatch(/^"[2-9A-HJKMNP-Z]{4}(-[2-9A-HJKMNP-Z]{4}){3}","AI for Gift Tests","Not used yet"/);
    await gifts.getByText("Show the codes").click();
    await expect(gifts.locator("details code")).toHaveCount(5);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Someone else can't download them.
    const purchase = (await gifts.getByRole("link", { name: "Download all codes (spreadsheet)" }).getAttribute("href"))!;
    expect((await friend.request.get(base + purchase)).status()).toBe(404);

    if (!ORGS_OPEN) {
      for (const ctx of [buyer, friend]) await ctx.close();
      return;
    }
    // An organisation (no plan needed) buys a test place and gives it to a member.
    const owner = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await signIn(owner);
    const opage = await owner.newPage();
    await opage.goto("/organisations/new");
    await opage.getByLabel("Organisation name").fill(orgName);
    await opage.getByRole("button", { name: "Create organisation" }).click();
    const team = opage.getByRole("region", { name: /Courses for your team/ });
    await team.getByLabel("Course").selectOption(slug);
    await team.getByLabel("Number of places").fill("2");
    await team.getByRole("button", { name: "Make test places (no payment)" }).click();
    await expect(team.getByText(/Your places are ready/)).toBeVisible();
    await expect(team.getByText("0 of 2 places given")).toBeVisible();
    expect((await new AxeBuilder({ page: opage }).analyze()).violations).toEqual([]);
    expect(await opage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await team.getByRole("button", { name: /Give place/ }).click();
    await expect(team.getByText(/Place given/)).toBeVisible();
    await expect(team.getByText("1 of 2 places given")).toBeVisible();
    await expect(team.getByText(/Everyone in your organisation already has this course/)).toBeVisible();
    await team.getByText(/Send a code instead/).click();
    await expect(team.locator("code")).toHaveCount(1);
    for (const ctx of [buyer, friend, owner]) await ctx.close();
  } finally {
    await sql`DELETE FROM gifts WHERE course_id = ${c.id}`;
    await sql`DELETE FROM purchases WHERE course_id = ${c.id}`;
    await sql`DELETE FROM organisations WHERE name = ${orgName}`;
    await sql`DELETE FROM courses WHERE id = ${c.id}`;
    await sql.end();
  }
});


test("invites and points: a learner shares their link, a friend signs up with it, and (when open) points open a course", async ({ browser }) => {
  test.setTimeout(120_000);
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const slug = `ai-points-${randomUUID().slice(0, 6)}`;
  const [c] = await sql`INSERT INTO courses(slug, title, summary, source, kind, free_chapters, catalogue_position, status, points_to_open)
    VALUES(${slug}, 'AI for Point Spenders', 'A course to open with points.', 'builder', 'deep_dive', 0, 7, 'published', 20) RETURNING id`;
  const friendEmail = `qa-invited-${randomUUID()}@example.com`;
  try {
    // The invite card is on the dashboard and in Settings, not on the home page.
    const ada = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const adaId = await signIn(ada);
    const page = await ada.newPage();
    await page.goto("/");
    await expect(page.getByText(/Invite a friend, earn/)).toHaveCount(0);
    await page.goto("/account");
    const card = page.getByRole("region", { name: /Invite a friend, earn 50 points/ });
    await expect(card).toBeVisible();
    const link = (await card.getByLabel("My invite link").textContent())!;
    expect(link).toMatch(/\/invite\/[2-9a-hjkmnp-z]{8}$/);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.goto("/dashboard");
    await expect(page.getByRole("region", { name: /Invite a friend/ })).toBeVisible();

    // A friend opens the link and signs up; Ada is shown as the one who invited them.
    const friend = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const fpage = await friend.newPage();
    await fpage.goto(link.slice(link.indexOf("/invite/")));
    await expect(fpage).toHaveURL(/\/sign-up$/);
    await expect(fpage.getByText(/Test invited you to Buggle Learn/)).toBeVisible();
    await fpage.getByLabel("I am 15 or over").check();
    await fpage.getByLabel("Name", { exact: true }).fill("Femi Friend");
    await fpage.getByLabel("Email", { exact: true }).fill(friendEmail);
    await fpage.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await fpage.getByLabel("Type your password again").fill(PASSWORD);
    await fpage.getByRole("button", { name: "Create my account" }).click();
    await expect(fpage).toHaveURL(/\/sign-up\/check-email/);
    const [ref] = await sql`SELECT r.inviter_id FROM referrals r JOIN auth_user u ON u.id = r.invitee_id WHERE u.email = ${friendEmail}`;
    expect(ref.inviter_id).toBe(adaId);
    await page.goto("/account");
    await expect(page.getByText(/1 friend has joined with your link/)).toBeVisible();

    // Ada earns points by learning, then opens a course with them from the leaderboard.
    await passUpTo(ada, "ai-foundations", "before-chatgpt");
    await page.goto("/leaderboard");
    if (!POINTS_COURSES) {
      // Not open yet: no way to spend points, even on a course an admin has priced in points.
      await expect(page.getByRole("region", { name: "Use your points" })).toHaveCount(0);
      await expect(page.getByText(/some courses can be opened with them/)).toHaveCount(0);
      await page.goto(`/learn/${slug}`);
      await expect(page.getByText(/open it with \d+ points/)).toHaveCount(0);
      for (const ctx of [ada, friend]) await ctx.close();
      return;
    }
    const use = page.getByRole("region", { name: "Use your points" });
    await expect(use.getByText("AI for Point Spenders", { exact: true })).toBeVisible();
    await use.getByRole("button", { name: /Open with 20 points/ }).click();
    await expect(page).toHaveURL(new RegExp(`/learn/${slug}\\?notice=opened-with-points`));
    await expect(page.getByText(/Opened with your points/)).toBeVisible();
    const [own] = await sql`SELECT source FROM course_entitlements WHERE learner_id = ${adaId} AND course_id = ${c.id}`;
    expect(own.source).toBe("points");
    for (const ctx of [ada, friend]) await ctx.close();
  } finally {
    await sql`DELETE FROM point_spends WHERE course_id = ${c.id}`;
    await sql`DELETE FROM course_entitlements WHERE course_id = ${c.id}`;
    await sql`DELETE FROM courses WHERE id = ${c.id}`;
    await sql`DELETE FROM auth_user WHERE email = ${friendEmail}`;
    await sql.end();
  }
});

test("support: search the help centre, send a request as a guest and as a learner, reply and mark it solved", async ({ browser }) => {
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const guestEmail = `qa-support-${randomUUID()}@example.com`;
  try {
    // Anyone can search the help centre and send a request.
    const guest = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await guest.newPage();
    await page.goto("/support");
    await expect(page.getByRole("heading", { name: "How can we help?", level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByLabel("Search the help centre").fill("refund");
    await expect(page.getByText(/answers? found/)).toBeVisible();
    await expect(page.getByText("Can I get a refund?")).toBeVisible();
    await expect(page.getByText("How do I delete my account?")).toHaveCount(0);
    await page.getByLabel("Search the help centre").fill("");
    await page.getByLabel("Email", { exact: true }).fill(guestEmail);
    await page.getByLabel("What is it about?").selectOption("account");
    await page.getByLabel("Subject").fill("Can't log in");
    await page.getByLabel(/^Message/).fill("I never got the confirmation email.");
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByText(/Your request number is #\d+/)).toBeVisible();
    const [saved] = await sql`SELECT category, learner_id FROM support_tickets WHERE email = ${guestEmail}`;
    expect(saved).toMatchObject({ category: "account", learner_id: null });
    await guest.close();

    // A learner follows their request, replies, and marks it solved.
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await signIn(context);
    const lpage = await context.newPage();
    await lpage.goto("/support?about=payments#contact");
    await expect(lpage.getByLabel("What is it about?")).toHaveValue("payments");
    await lpage.getByLabel("Subject").fill("Chapter 2 is locked");
    await lpage.getByLabel(/^Message/).fill("I bought the course but Chapter 2 is still locked.");
    await lpage.getByRole("button", { name: "Send request" }).click();
    await expect(lpage).toHaveURL(/\/support\/requests\/\d+\?notice=sent/);
    await expect(lpage.getByRole("heading", { name: "Chapter 2 is locked", level: 1 })).toBeVisible();
    await expect(lpage.getByText("Waiting for us")).toBeVisible();
    expect((await new AxeBuilder({ page: lpage }).analyze()).violations).toEqual([]);
    const number = Number(new URL(lpage.url()).pathname.split("/").pop());
    // The team replies (straight into the database here; the admin test covers the admin side).
    const [t] = await sql`SELECT id FROM support_tickets WHERE number = ${number}`;
    await sql`INSERT INTO support_messages(ticket_id, author, admin_name, body) VALUES(${t.id}, 'team', 'Esther Okafor', 'It is open now. Sorry!')`;
    await sql`UPDATE support_tickets SET status = 'waiting' WHERE id = ${t.id}`;
    await lpage.reload();
    await expect(lpage.getByText("It is open now. Sorry!")).toBeVisible();
    await expect(lpage.getByText(/Esther, Buggle Learn/)).toBeVisible();
    await lpage.getByRole("textbox", { name: "Message", exact: true }).fill("Thank you, it works.");
    await lpage.getByRole("button", { name: "Send reply" }).click();
    await expect(lpage.getByText("Reply sent.")).toBeVisible();
    await lpage.getByRole("button", { name: /My problem is solved/ }).click();
    await expect(lpage.getByText(/Marked as solved/)).toBeVisible();
    await expect(lpage.getByText("Solved", { exact: true })).toBeVisible();
    await lpage.goto("/support/requests");
    await expect(lpage.getByRole("link", { name: new RegExp(`#${number} · Chapter 2 is locked`) })).toBeVisible();
    expect((await new AxeBuilder({ page: lpage }).analyze()).violations).toEqual([]);
    await context.close();
  } finally {
    await sql`DELETE FROM support_tickets WHERE email = ${guestEmail}`;
    await sql.end();
  }
});

test("welcome: the next step changes with the person, and the whole journey shows", async ({ browser }) => {
  // A visitor is invited to start free.
  const guest = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await guest.newPage();
  await page.goto("/welcome");
  await expect(page.getByRole("heading", { name: "Ready when you are" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Start free/ })).toHaveAttribute("href", /\/sign-up\?callbackUrl=/);
  await expect(page.getByRole("heading", { name: "The journey" })).toBeVisible();
  for (const stage of ["The Essentials", "More AI courses"]) await expect(page.getByRole("heading", { name: new RegExp(stage), level: 3 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How you'll learn" })).toBeVisible();
  await expect(page.getByRole("link", { name: "See prices" })).toHaveAttribute("href", "/pricing");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await guest.close();

  // A new learner is greeted by name and sent to Lesson 1; the menu shows their own pages.
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await signIn(context);
  const lpage = await context.newPage();
  await lpage.goto("/welcome");
  await expect(lpage.getByRole("heading", { name: /Your first lesson is ready|Welcome back/ })).toBeVisible();
  await expect(lpage.getByRole("heading", { name: "My journey" })).toBeVisible();
  const nav = lpage.getByRole("navigation", { name: "Main navigation" }).first();
  await expect(nav.getByRole("link", { name: "My learning" })).toHaveAttribute("href", "/dashboard");
  await expect(nav.getByRole("link", { name: "Deep Dive" })).toHaveAttribute("href", "/deep-dive");
  await expect(nav.getByRole("link", { name: "Welcome" })).toHaveCount(0);
  expect((await new AxeBuilder({ page: lpage }).analyze()).violations).toEqual([]);
  await lpage.getByRole("link", { name: /Start Lesson 1|Continue/ }).click();
  await expect(lpage).toHaveURL(/\/modules\//);
  await context.close();
});

test("learners can say whether a lesson was helpful, add a comment and change their answer", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await signIn(context);
  const page = await context.newPage();
  await page.goto(base + "/modules/ai-foundations/lessons/what-counts-as-ai");
  await page.getByText("Questions or feedback about this lesson?", { exact: true }).click();
  const box = page.getByRole("region", { name: "Was this lesson helpful?" });
  await box.getByRole("button", { name: /Not really/ }).click();
  await expect(box.getByText("Thanks for telling us.")).toBeVisible();
  await expect(box.getByRole("button", { name: /Not really/ })).toHaveAttribute("aria-pressed", "true");
  await box.getByLabel("What was confusing or missing? (optional)").fill("The second example went too fast.");
  await box.getByRole("button", { name: "Send" }).click();
  await expect(box.getByText("Thank you. We've got your comment.")).toBeVisible();
  // Change of mind: the answer changes, the comment stays.
  await box.getByRole("button", { name: /Yes/ }).click();
  await expect(box.getByRole("button", { name: /Yes/ })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await page.getByText("Questions or feedback about this lesson?", { exact: true }).click();
  await expect(box.getByRole("button", { name: /Yes/ })).toHaveAttribute("aria-pressed", "true");
  await expect(box.getByLabel("What did you like? (optional)")).toHaveValue("The second example went too fast.");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).include("main").analyze()).violations).toEqual([]);
  await context.close();
});

test("reminder emails: switch them off in Settings, or from the link in a reminder", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const id = await signIn(context);
  const page = await context.newPage();
  await page.goto(base + "/account#emails");
  const emails = page.getByRole("region", { name: "Emails" });
  const box = emails.getByRole("checkbox", { name: /Reminder emails/ });
  await expect(box).toBeChecked();
  await box.uncheck();
  // The Emails section has a form each for reminders and the newsletter: save the reminders one.
  await box.locator("xpath=ancestor::form").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/Reminder emails are off/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Emails" }).getByRole("checkbox", { name: /Reminder emails/ })).not.toBeChecked();
  await page.getByRole("region", { name: "Emails" }).getByRole("checkbox", { name: /Reminder emails/ }).check();
  await page.getByRole("region", { name: "Emails" }).getByRole("checkbox", { name: /Reminder emails/ }).locator("xpath=ancestor::form").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Reminder emails are on.")).toBeVisible();

  // The link in a reminder works without logging in, but only after pressing the button.
  const secret = process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET || "buggle-local-only";
  const token = `${Buffer.from(id).toString("base64url")}.${createHmac("sha256", secret).update(`reminders:${id}`).digest("base64url").slice(0, 32)}`;
  const visitor = await browser.newContext();
  const link = await visitor.newPage();
  await link.goto(`${base}/email/unsubscribe?t=${encodeURIComponent(token)}`);
  await expect(link.getByRole("heading", { name: "Stop reminder emails?" })).toBeVisible();
  expect((await new AxeBuilder({ page: link }).analyze()).violations).toEqual([]);
  await link.getByRole("button", { name: "Stop reminder emails" }).click();
  await expect(link.getByRole("heading", { name: "Reminder emails are off" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("region", { name: "Emails" }).getByRole("checkbox", { name: /Reminder emails/ })).not.toBeChecked();
  // A changed link does nothing.
  await link.goto(`${base}/email/unsubscribe?t=${encodeURIComponent(token.slice(0, -2) + "xx")}`);
  await expect(link.getByRole("heading", { name: "This link isn't working" })).toBeVisible();
  await visitor.close();
  await context.close();
});

test("the terms of use are one click from every page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Terms" }).click();
  await expect(page.getByRole("heading", { name: "Terms of use", level: 1 })).toBeVisible();
  await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: /Payments and refunds/ }).click();
  await expect(page.getByRole("heading", { name: "4. Payments and refunds" })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("before organisations open, they're hidden everywhere and teams are pointed to gift codes", async ({ browser }) => {
  test.skip(ORGS_OPEN, "Organisations are open in this build");
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Who Buggle Learn is for" })).toHaveCount(0);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: /organisations/i })).toHaveCount(0);
  for (const path of ["/organisations", "/organisations/new", "/org/any-team", "/org/any-team/billing", "/join/abc"])
    expect((await page.goto(path))!.status(), path).toBe(404);

  // Sign-up is for yourself only.
  await page.goto("/sign-up?callbackUrl=%2Forganisations%2Fnew");
  await expect(page.getByRole("heading", { name: "Create my free account" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Who is this account for?" })).toHaveCount(0);

  // Prices and help send teams to gift codes.
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { name: /For teams and classes/ })).toBeVisible();
  await expect(page.getByText(/plans for organisations|See organisation plans/)).toHaveCount(0);
  await page.getByRole("link", { name: "Buy codes for a team" }).click();
  await expect(page).toHaveURL(/\/gift#buy$/);
  await page.goto("/support");
  await expect(page.getByText("How do organisations work?")).toHaveCount(0);
  await expect(page.getByText("Can I buy for my team, staff or class?")).toBeVisible();
  const map = await (await page.request.get(base + "/sitemap.xml")).text();
  expect(map).not.toContain("/organisations");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await context.close();
});

test("organisations are easy to find: the switch at the top, and a choice on sign-up", async ({ browser }) => {
  needsOrgs();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto("/");
  const top = page.getByRole("navigation", { name: "Who Buggle Learn is for" });
  await top.getByRole("button", { name: /For individuals/ }).click();
  await expect(top.getByRole("link", { name: /For individuals/ })).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("Escape");
  await expect(top.getByRole("link", { name: /For organisations/ })).toBeHidden();
  await top.getByRole("button", { name: /For individuals/ }).click();
  await top.getByRole("link", { name: /For organisations/ }).click();
  await expect(page).toHaveURL(/\/organisations$/);
  await expect(top.getByRole("button", { name: /For organisations/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // Sign-up asks who the account is for; "For my organisation" goes on to set one up.
  await page.goto("/sign-up");
  const who = page.getByRole("navigation", { name: "Who is this account for?" });
  await expect(who.getByRole("link", { name: "For myself" })).toHaveAttribute("aria-current", "page");
  await who.getByRole("link", { name: "For my organisation" }).click();
  await expect(page.getByRole("heading", { name: "Create my account, then my organisation" })).toBeVisible();
  await expect(who.getByRole("link", { name: "For my organisation" })).toHaveAttribute("aria-current", "page");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const email = `qa-org-owner-${randomUUID()}@example.com`;
  await page.getByLabel("I am 15 or over").check();
  await page.getByLabel("Name", { exact: true }).fill("Ola Owner");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Type your password again").fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/sign-up\/check-email\?callbackUrl=%2Forganisations%2Fnew/);
  // Signed out, the "create an organisation" page sends people to sign up first.
  await page.goto("/organisations/new");
  await expect(page).toHaveURL(/\/sign-up\?callbackUrl=%2Forganisations%2Fnew/);
  await context.close();
});

test("learners stay signed in while they use the site, for 7 days from their last visit", async ({ browser }) => {
  const sql = postgres(localDatabaseUrl(), { max: 1 });
  const context = await browser.newContext();
  try {
    const id = await signIn(context);
    const day = 24 * 60 * 60 * 1000;
    const cookie = async () => (await context.cookies()).find((c) => c.name.endsWith("better-auth.session_token"))!;
    // A new sign-in lasts 7 days.
    expect((await cookie()).expires * 1000 - Date.now()).toBeGreaterThan(6.9 * day);

    // Two days later the sign-in has 5 days left. Opening any page renews it to 7 days again.
    await sql`UPDATE auth_session SET "expiresAt" = now() + interval '5 days', "updatedAt" = now() - interval '2 days' WHERE "userId" = ${id}`;
    const page = await context.newPage();
    const renewed = page.waitForResponse((r) => r.url().endsWith("/api/auth/get-session") && r.status() === 200);
    await page.goto("/dashboard");
    const response = await renewed;
    await expect(page.getByRole("heading", { name: /Welcome/, level: 1 })).toBeVisible();
    expect((await response.headerValue("set-cookie")) ?? "").toMatch(/session_token=.*Max-Age=604800/);
    const token = decodeURIComponent((await cookie()).value).split(".")[0];
    const [s] = await sql`SELECT "expiresAt" FROM auth_session WHERE token = ${token}`;
    expect(new Date(s.expiresAt).getTime() - Date.now()).toBeGreaterThan(6.9 * day);
  } finally {
    await context.close();
    await sql.end();
  }
});

test("password boxes have an eye button to show and hide the password", async ({ page }) => {
  await page.goto("/sign-in");
  const box = page.getByLabel("Password", { exact: true });
  await box.fill("my-secret-words");
  await expect(box).toHaveAttribute("type", "password");
  const eye = page.getByRole("button", { name: "Show password" });
  await eye.click();
  await expect(box).toHaveAttribute("type", "text");
  await expect(page.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(box).toHaveAttribute("type", "password");
  await expect(box).toHaveValue("my-secret-words");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("test team fixes: invite link, header, welcome slides", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await signIn(context);
  const page = await context.newPage();

  // Astha, Jovita and Chinmay: the invite link stays inside its card on a laptop.
  await page.goto("/dashboard");
  const card = page.locator('[aria-labelledby="invite-title"]');
  await card.scrollIntoViewIfNeeded();
  const [c, l] = await Promise.all([card.boundingBox(), page.locator('code[aria-label="My invite link"]').boundingBox()]);
  expect(l!.x + l!.width).toBeLessThanOrEqual(c!.x + c!.width);

  // Astha: "My learning" stays in the top bar while changing page.
  await page.evaluate(() => {
    const w = window as unknown as { seen: boolean[] };
    w.seen = [];
    new MutationObserver(() => w.seen.push(!!document.querySelector('nav[aria-label="Main navigation"] a[href="/dashboard"]'))).observe(document.body, { subtree: true, childList: true });
  });
  await page.getByRole("navigation", { name: "Main navigation" }).first().getByRole("link", { name: "All modules" }).click();
  await expect(page).toHaveURL(`${base}/curriculum`);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as unknown as { seen: boolean[] }).seen.includes(false))).toBe(false);

  // Jovita: the welcome slides keep the same height, and the bars jump to a part.
  await page.goto("/welcome");
  const ready = page.getByRole("heading", { name: /first lesson is ready/ });
  const parts = page.getByRole("button", { name: /^Part \d+:/ });
  await expect(parts).toHaveCount(11);
  const tops = new Set<number>();
  for (const i of [0, 4, 8, 10]) {
    await parts.nth(i).click();
    await page.evaluate(() => document.querySelector("audio")?.pause());
    await expect(parts.nth(i)).toHaveAttribute("aria-current", "step");
    tops.add(Math.round((await ready.boundingBox())!.y));
  }
  expect(tops.size).toBe(1);
  await context.close();
});

test("newsletter: visitors confirm by email, signed-in learners subscribe in one click", async ({ browser }) => {
  // A visitor: an email box in the footer, then "check your inbox" (nothing is subscribed yet).
  const visitor = await browser.newContext();
  const page = await visitor.newPage();
  await page.goto("/curriculum");
  const box = page.getByRole("region", { name: "The Buggle Learn newsletter" });
  await box.getByLabel("Your email address").fill(`news-${Date.now()}@example.com`);
  await box.getByRole("button", { name: "Subscribe" }).click();
  await expect(box.getByText("Check your inbox and confirm to finish.")).toBeVisible();

  // The sign-up page offers it, unticked.
  await page.goto("/sign-up");
  await expect(page.getByRole("checkbox", { name: /Send me the Buggle Learn newsletter/ })).not.toBeChecked();
  await visitor.close();

  // A signed-in learner: one click, then it shows as subscribed, and Settings agrees.
  const context = await browser.newContext();
  await signIn(context);
  const me = await context.newPage();
  await me.goto("/curriculum");
  const footer = me.getByRole("region", { name: "The Buggle Learn newsletter" });
  await footer.getByRole("button", { name: "Get the newsletter" }).click();
  await expect(footer.getByText("You're subscribed")).toBeVisible();
  await me.goto("/account#emails");
  const toggle = me.getByRole("checkbox", { name: /The Buggle Learn newsletter/ });
  await expect(toggle).toBeChecked();
  // Turning it off in Settings.
  await toggle.uncheck();
  await toggle.locator("xpath=ancestor::form").getByRole("button", { name: "Save" }).click();
  await expect(me.getByText("The newsletter is off.")).toBeVisible();
  await me.goto("/curriculum");
  await expect(me.getByRole("region", { name: "The Buggle Learn newsletter" }).getByRole("button", { name: "Get the newsletter" })).toBeVisible();
  await context.close();
});
