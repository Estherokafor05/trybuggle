// AI for Testers, Chapter 3: Build a framework agents can work in. Agents
// copy what's already in a project, so this chapter sets the house style:
// folders, config, page objects, fixtures, locators, test data and reports.
// The lab needs a computer; the other units work on phones.
import type { Chapter } from "./types";

export const chapter3: Chapter = {
  title: "Build a framework agents can work in",
  units: [
    // -----------------------------------------------------------------------
    {
      title: "Folders, config and one settings file per environment",
      summary: "Give every test, page and setting a fixed home, so agents put new work in the right place.",
      minutes: 10,
      steps: [
        {
          title: "Six tests, six styles",
          intro: "Sam asks the agent for six new tests. They work, but no two look alike.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam's repo has one test so far. Sam asks the agent for six more: login, search, basket, checkout, discount codes and a failed payment.\n\n" +
                  "Twenty minutes later all six pass. Then Sam reads them. One test uses long CSS selectors. Two log in by hand, typing the email and password in every test. One has the site's address typed straight into the code. Another keeps its own copy of the test password.\n\n" +
                  "Jordan looks over Sam's shoulder. \"Six tests, six styles. Which one is right?\"\n\n" +
                  "Sam realises the agent wasn't careless. There was no house style to copy, so it guessed a new one each time.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Agents copy what's already in your project, so the project itself is your best instruction.",
                body:
                  "Before an agent writes a test, it looks around: at the folders, the config and the tests already there. If those follow one clear pattern, the agent follows it too. If they don't, it invents something.\n\n" +
                  "This chapter builds a small framework: a fixed place for everything, and one good example of each thing. That's what agents will copy for the rest of the course.",
                plain: "Tidy the kitchen before the new cook arrives.",
                example: "If every existing test logs in with a shared helper, an agent asked for a new test will use the helper too, instead of typing the password again.",
              },
            },
          ],
        },
        {
          title: "A home for everything",
          intro: "The brightcart-tests repo uses the same folders from now on.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "brightcart-tests",
                language: "Folder layout",
                code:
                  "brightcart-tests/\n" +
                  "├── tests/               spec files: one per feature\n" +
                  "│   ├── login.spec.ts\n" +
                  "│   └── search.spec.ts\n" +
                  "├── pages/               page objects: one per page\n" +
                  "│   └── login-page.ts\n" +
                  "├── fixtures/            shared set-up, like a logged-in page\n" +
                  "│   └── index.ts\n" +
                  "├── specs/               Markdown test plans\n" +
                  "├── .env                 your settings (never committed)\n" +
                  "├── .env.example         the same settings, with no secrets\n" +
                  "├── CLAUDE.md            house rules for agents\n" +
                  "└── playwright.config.ts",
                caption: "Each folder holds one kind of thing. When a file has an obvious home, agents put it there.",
              },
            },
            {
              kind: "glossary",
              fields: {
                title: "What lives where",
                terms:
                  "tests/: the spec files Playwright runs. One file per feature, named like login.spec.ts.\n" +
                  "pages/: page objects. Each one knows how to find things on one page and what you can do there.\n" +
                  "fixtures/: shared set-up that tests ask for by name, like a page that's already logged in.\n" +
                  "specs/: Markdown test plans. A planner agent writes them here, and you approve them.\n" +
                  "playwright.config.ts: settings for every run, such as the site address, browsers and reports.\n" +
                  ".env: private settings for your computer, such as the site address and test account details.",
              },
            },
          ],
        },
        {
          title: "One settings file per environment",
          intro: "The site address and test accounts never go inside a test.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "Settings that change between environments live in .env files, not in the tests.",
                body:
                  "Brightcart has more than one place to test: the demo site you use in this course, and later perhaps a staging site at work. Each has its own address and its own test accounts.\n\n" +
                  "Keep those in a settings file per environment: .env for your usual one, .env.staging for another. The config reads the right file, and the tests never mention an address or a password. To test somewhere else, you change one setting, not fifty tests.",
                plain: "Tests say what to check. Settings say where.",
                example: "The demo site's address is in the starter repo's README. It goes in .env as BASE_URL, and every test simply opens '/login'.",
              },
            },
            {
              kind: "code",
              fields: {
                title: ".env.example",
                language: "Settings",
                code:
                  "# Copy this file to .env and fill it in. Never commit .env.\n" +
                  "BASE_URL=\n" +
                  "TEST_USER_EMAIL=\n" +
                  "TEST_USER_PASSWORD=",
                caption: ".env.example is committed, so everyone knows which settings exist. .env, with the real values, is listed in .gitignore.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "playwright.config.ts",
                language: "TypeScript",
                code:
                  "import { defineConfig, devices } from '@playwright/test';\n" +
                  "import dotenv from 'dotenv';\n" +
                  "import path from 'path';\n" +
                  "\n" +
                  "// .env by default; TEST_ENV=staging reads .env.staging instead.\n" +
                  "const envFile = process.env.TEST_ENV ? `.env.${process.env.TEST_ENV}` : '.env';\n" +
                  "dotenv.config({ path: path.resolve(__dirname, envFile) });\n" +
                  "\n" +
                  "export default defineConfig({\n" +
                  "  testDir: './tests',\n" +
                  "  retries: process.env.CI ? 2 : 0,\n" +
                  "  reporter: 'html',\n" +
                  "  use: {\n" +
                  "    baseURL: process.env.BASE_URL,\n" +
                  "    trace: 'on-first-retry',\n" +
                  "  },\n" +
                  "  projects: [\n" +
                  "    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },\n" +
                  "    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },\n" +
                  "    { name: 'webkit', use: { ...devices['Desktop Safari'] } },\n" +
                  "  ],\n" +
                  "});",
                caption: "baseURL means tests can write page.goto('/login') and Playwright adds the address from your settings.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Add the package that reads .env files",
                commands: "npm install --save-dev dotenv",
                caption: "Playwright's own config comments suggest dotenv for this. You only install it once per project.",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          blocks: [
            {
              kind: "sort",
              fields: {
                prompt: "Where does each of these belong in brightcart-tests?",
                groupA: "In the code (committed)",
                itemsA: "A page object for the basket page\nThe list of browsers to test on\nThe names of the settings, with no values\nA test plan for discount codes",
                groupB: "In .env (never committed)",
                itemsB: "The demo site's address\nThe test account password\nThe test account email",
                explanation: "Anything that's the same for everyone goes in the repo. Addresses and account details change by environment and can be secret, so they live in .env.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "One of the agent's tests starts with a full web address typed into page.goto. What's the problem?",
                option1: "Nothing, as long as the test passes",
                option2: "It only works on that one site, and the next test the agent writes will copy it",
                option3: "Playwright can't open full addresses",
                correct: "2",
                explanation: "Typed-in addresses tie a test to one environment. Worse, agents copy patterns, so one bad example spreads. Use baseURL and a short path like '/checkout'.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "If an agent looked only at your current test project, what house style would it learn? Is that the style you want copied?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why did the agent write six tests in six different styles?",
          options: [
            "Agents are random and can't be guided",
            "There was no house style in the project for it to copy",
            "Sam asked for six different styles",
            "Playwright needs a different style per feature",
          ],
          correct: 1,
          explanation: "Agents follow the patterns already in a project. With only one test and no structure, it had nothing to copy, so it guessed each time.",
        },
        {
          prompt: "Sam needs to run the same tests against a staging site as well as the demo site. What's the best set-up?",
          options: [
            "Copy every test and change the address in the copies",
            "Keep each site's address and accounts in its own .env file and choose one when running",
            "Ask the agent to rewrite the tests each time",
            "Type both addresses into every test",
          ],
          correct: 1,
          explanation: "One settings file per environment means the tests never change. You switch environments with one setting.",
        },
        {
          prompt: "Which file should be committed to the repo?",
          options: [".env, with the real password", ".env.example, with the setting names but no values", "Both", "Neither"],
          correct: 1,
          explanation: ".env.example tells people and agents which settings exist. .env holds real values and secrets, so it stays in .gitignore.",
        },
        {
          prompt: "An agent needs to add a page object for the checkout page. Why does a fixed folder layout help?",
          options: [
            "It makes the tests run faster",
            "There's an obvious home, pages/, so the agent puts it where everyone expects",
            "Playwright refuses files in other folders",
            "It stops the agent from writing tests",
          ],
          correct: 1,
          explanation: "When every kind of file has one home, agents and people find and add things in the same place. A messy layout invites more mess.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Page objects and fixtures",
      summary: "Write how to use each page once, and share set-up like logging in, so tests stay short and agents reuse them.",
      minutes: 12,
      steps: [
        {
          title: "The same login, typed six times",
          intro: "Two of the agent's tests log in by hand. Then the login page changes.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Wednesday, Lee renames the login button from \"Sign in\" to \"Log in\". Four of Sam's tests break at once, because each one typed out the whole login on its own.\n\n" +
                  "Sam fixes all four. An hour later, the agent writes a fifth test, and it types out the login again, the old way.\n\n" +
                  "Sam needs two things: one place that knows how the login page works, and one way for any test to start already logged in.",
              },
            },
          ],
        },
        {
          title: "Page objects",
          intro: "One class per page: where things are, and what you can do there.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A page object keeps the locators and actions for one page in one place, so a change to the page means one fix.",
                body:
                  "A page object is a small class. It finds the parts of a page (the email box, the password box, the button) and offers actions in plain words, like logInAs. Tests call those actions instead of clicking things directly.\n\n" +
                  "When the page changes, you fix the page object, and every test that uses it works again.",
                plain: "Teach the tests how a page works once, not in every test.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "pages/login-page.ts",
                language: "TypeScript",
                code:
                  "import { type Locator, type Page } from '@playwright/test';\n" +
                  "\n" +
                  "export class LoginPage {\n" +
                  "  readonly email: Locator;\n" +
                  "  readonly password: Locator;\n" +
                  "  readonly logIn: Locator;\n" +
                  "  readonly error: Locator;\n" +
                  "\n" +
                  "  constructor(readonly page: Page) {\n" +
                  "    this.email = page.getByLabel('Email');\n" +
                  "    this.password = page.getByLabel('Password');\n" +
                  "    this.logIn = page.getByRole('button', { name: 'Log in' });\n" +
                  "    this.error = page.getByRole('alert');\n" +
                  "  }\n" +
                  "\n" +
                  "  async goto() {\n" +
                  "    await this.page.goto('/login');\n" +
                  "  }\n" +
                  "\n" +
                  "  async logInAs(email: string, password: string) {\n" +
                  "    await this.email.fill(email);\n" +
                  "    await this.password.fill(password);\n" +
                  "    await this.logIn.click();\n" +
                  "  }\n" +
                  "}",
                caption: "When the button's name changed, this is the only line Sam would need to fix.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Keep checks (expect) in the tests, not in page objects. A page object says how to use a page. The test says what should be true. That way a reviewer can see every check by reading the test.",
              },
            },
          ],
        },
        {
          title: "Fixtures",
          intro: "Shared set-up that a test asks for by name.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A fixture hands each test something ready to use, like a page object or a page that's already logged in.",
                body:
                  "Playwright tests already use fixtures: page is one. You can add your own with test.extend. A test lists what it needs, and Playwright sets it up before the test and tidies it away after.\n\n" +
                  "Put your fixtures in fixtures/index.ts, and have every test import test and expect from there. Then the agent sees one import at the top of every file and follows it.",
                plain: "Ask for a logged-in page, and you get one.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "fixtures/index.ts",
                language: "TypeScript",
                code:
                  "import { test as base } from '@playwright/test';\n" +
                  "import { LoginPage } from '../pages/login-page';\n" +
                  "\n" +
                  "type Fixtures = {\n" +
                  "  loginPage: LoginPage;\n" +
                  "  loggedIn: LoginPage;\n" +
                  "};\n" +
                  "\n" +
                  "export const test = base.extend<Fixtures>({\n" +
                  "  loginPage: async ({ page }, use) => {\n" +
                  "    await use(new LoginPage(page));\n" +
                  "  },\n" +
                  "  // A page that's already logged in as the test account.\n" +
                  "  loggedIn: async ({ loginPage }, use) => {\n" +
                  "    await loginPage.goto();\n" +
                  "    await loginPage.logInAs(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);\n" +
                  "    await use(loginPage);\n" +
                  "  },\n" +
                  "});\n" +
                  "\n" +
                  "export { expect } from '@playwright/test';",
              },
            },
            {
              kind: "code",
              fields: {
                title: "tests/basket.spec.ts",
                language: "TypeScript",
                code:
                  "import { test, expect } from '../fixtures';\n" +
                  "\n" +
                  "test('a logged-in customer can add a lamp to the basket', async ({ loggedIn }) => {\n" +
                  "  const { page } = loggedIn;\n" +
                  "  await page.goto('/products/desk-lamp');\n" +
                  "  await page.getByRole('button', { name: 'Add to basket' }).click();\n" +
                  "  await expect(page.getByTestId('basket-count')).toHaveText('1');\n" +
                  "});",
                caption: "No password, no address, no login steps: the test only says what it's about.",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          blocks: [
            {
              kind: "order",
              fields: {
                prompt: "Put what happens in order when a test asks for the loggedIn fixture.",
                items:
                  "Playwright opens a fresh page\nThe loginPage fixture wraps it in a LoginPage\nloggedIn opens the login page and logs in\nThe test runs with a logged-in page\nPlaywright closes the page after the test",
                explanation: "Fixtures build on each other. Each test gets its own fresh set-up, so one test can't leave a mess for the next.",
              },
            },
            {
              kind: "choice",
              fields: {
                prompt: "The agent's new test logs in by typing the email and password itself, even though a loggedIn fixture exists. What do you do?",
                option1: "Leave it: it passes",
                response1: "It passes today, but it's a second copy of the login. The next agent may copy this test instead of the fixture.",
                option2: "Change it to use loggedIn, and add a line to CLAUDE.md saying tests that need a login use the loggedIn fixture",
                response2: "Yes. Fix the example, and write the rule down where the agent reads it, so it doesn't happen again.",
                option3: "Delete the fixture so everything matches",
                response3: "That spreads the copy-paste style to every test. Keep the fixture and bring the test in line.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Which steps do your tests repeat most often? Which of them would make a good fixture?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Lee renames a button on the login page. With page objects, how many places does Sam fix?",
          options: ["Every test that logs in", "One: the login page object", "None: page objects update themselves", "Only the tests that fail first"],
          correct: 1,
          explanation: "The locator lives in the page object, so one change fixes every test that uses it.",
        },
        {
          prompt: "Where should the check that the basket shows 1 item go?",
          options: [
            "In the basket page object",
            "In the test itself, with expect",
            "In playwright.config.ts",
            "In the .env file",
          ],
          correct: 1,
          explanation: "Page objects say how to use a page; tests say what should be true. Keeping checks in tests means a reviewer sees every check in one place.",
        },
        {
          prompt: "Why should every test import test and expect from fixtures/index.ts?",
          options: [
            "Playwright won't run tests otherwise",
            "So every test gets the shared fixtures, and agents see one pattern to copy",
            "It makes tests run in parallel",
            "It hides the tests from the agent",
          ],
          correct: 1,
          explanation: "One import, used everywhere, is a pattern agents pick up quickly. It also gives every test the same set-up.",
        },
        {
          prompt: "A test needs to start logged in. Which is the house style?",
          options: [
            "Type the email and password at the start of the test",
            "Ask for the loggedIn fixture",
            "Copy the login steps from another test",
            "Skip the login and hope the page is open",
          ],
          correct: 1,
          explanation: "The fixture keeps the login in one place, reads the account from .env, and gives every test the same starting point.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Locators that last",
      summary: "Find things the way people do, by role and name, so tests survive redesigns and agents find the same things.",
      minutes: 10,
      steps: [
        {
          title: "A new look breaks everything",
          intro: "Brightcart's designers restyle the checkout. Nothing changes for customers, but the tests fall over.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Thursday, the checkout gets a fresh look: new colours, new spacing. Customers see the same buttons with the same words.\n\n" +
                  "Three of the agent's tests fail anyway. Sam opens one and finds this locator: div.checkout > div:nth-child(3) > button.btn-primary.\n\n" +
                  "It describes where the button sat in the page's code, not what the button is. Move it one box over, and the test is lost.",
              },
            },
          ],
        },
        {
          title: "Find things the way people do",
          intro: "Playwright has locators that follow what a customer sees.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "The best locators describe what something is to a user, not where it sits in the page's code.",
                body:
                  "A customer doesn't look for the third box in the checkout area. They look for the button called Pay now. Playwright lets your tests do the same with getByRole, which finds things by their role (button, link, text box) and their name.\n\n" +
                  "Redesigns change classes and layout all the time. They rarely change what a button is called, because customers would notice.",
                plain: "Find the button by its name, not by its address in the code.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Which locator to reach for first",
                steps:
                  "getByRole: buttons, links, headings and boxes by their role and name\n" +
                  "getByLabel: form fields by the label next to them\n" +
                  "getByText: plain text that isn't a button or field\n" +
                  "getByTestId: when nothing above fits, a data-testid the developers add for testing\n" +
                  "CSS or XPath: only as a last resort, with a comment saying why",
              },
            },
            {
              kind: "compare",
              fields: {
                title: "Brittle and lasting",
                leftLabel: "Breaks on the next redesign",
                left: "page.locator('div.checkout > div:nth-child(3) > button')\npage.locator('.btn-primary')\npage.locator('//form/div[2]/input')",
                rightLabel: "Survives it",
                right: "page.getByRole('button', { name: 'Pay now' })\npage.getByLabel('Discount code')\npage.getByTestId('order-total')",
              },
            },
          ],
        },
        {
          title: "Why agents need them",
          intro: "Good locators help agents read the page, and write tests that keep working.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "An agent that reads a real page sees roles and names, so role-based locators are what it can check against the live page.",
                body:
                  "When an agent opens a page through Playwright MCP (you'll set this up in Chapter 4), it reads a summary of the page built from roles and names: a button called Apply, a text box labelled Discount code. That's the same information getByRole and getByLabel use.\n\n" +
                  "So if your house style is role-based locators, the agent can check each one against what it actually sees. If your tests are full of CSS chains, it has to guess, and you saw in Chapter 1 where guessing leads.",
                plain: "Speak the same language as the page, and the agent can check its work.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "When there's nothing to name",
                language: "TypeScript",
                code:
                  "// The order total is just a number on the page, with no label.\n" +
                  "// Brightcart's developers added data-testid=\"order-total\" for tests.\n" +
                  "await expect(page.getByTestId('order-total')).toHaveText('45.00');",
                caption: "A test id is a promise from the developers: this name is for tests and won't change with the design. Ask for one when nothing else fits.",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          blocks: [
            {
              kind: "sort",
              fields: {
                prompt: "Which of these locators would survive a redesign of the checkout?",
                groupA: "Lasting",
                itemsA: "getByRole('button', { name: 'Pay now' })\ngetByLabel('Card number')\ngetByTestId('order-total')",
                groupB: "Brittle",
                itemsB: "locator('.btn.btn-lg.blue')\nlocator('div > div:nth-child(4) > span')\nlocator('#root form input:first-child')",
                explanation: "Lasting locators describe what something is. Brittle ones describe where it happens to be, or how it's styled today.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "The delivery date on the order page has no label and isn't a button. What's the best way to find it?",
                option1: "A long CSS path to where it sits",
                option2: "Ask the developers to add a data-testid, then use getByTestId",
                option3: "getByRole('button')",
                correct: "2",
                explanation: "When nothing has a role or a label, a test id is the stable choice. It's a small change for developers and saves many broken tests later.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Look at a test you know. Would its locators still work if the page got a new design tomorrow?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why did the locator div.checkout > div:nth-child(3) > button break when nothing changed for customers?",
          options: [
            "The button was removed",
            "It described where the button sat in the code, and the redesign moved it",
            "Playwright stopped supporting CSS",
            "The agent changed it",
          ],
          correct: 1,
          explanation: "Position-based locators break when layout changes, even if the button, its name and what it does stay the same.",
        },
        {
          prompt: "Which locator should Sam reach for first for the Apply button?",
          options: [
            "page.locator('.apply')",
            "page.getByRole('button', { name: 'Apply' })",
            "page.locator('//button[1]')",
            "page.getByText('A')",
          ],
          correct: 1,
          explanation: "getByRole finds the button by what it is and what it's called, the way a customer would.",
        },
        {
          prompt: "Why do role-based locators help an agent that uses Playwright MCP?",
          options: [
            "They make the agent faster at typing",
            "The agent reads the page as roles and names, so it can check those locators against what it actually sees",
            "Agents can't read CSS",
            "They stop the agent from opening the page",
          ],
          correct: 1,
          explanation: "The page summary the agent reads is built from roles and names. Locators in the same terms can be checked instead of guessed.",
        },
        {
          prompt: "When is a CSS selector acceptable in Brightcart's house style?",
          options: [
            "Whenever it's shorter",
            "Only when no role, label, text or test id fits, with a comment saying why",
            "Always, for buttons",
            "Never under any circumstances",
          ],
          correct: 1,
          explanation: "It's a last resort, not banned. The comment tells reviewers (and agents) it was a choice, not a habit to copy.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Test data and clean-up",
      summary: "Give each test its own data, and leave the site as you found it, so tests don't trip each other up.",
      minutes: 9,
      steps: [
        {
          title: "Green alone, red together",
          intro: "Every test passes when Sam runs it on its own. Run them all, and two fail.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam runs the basket test on its own: green. The checkout test on its own: green. All the tests together: the basket test fails. It expected 1 item and found 2.\n\n" +
                  "The checkout test had added a lamp to the same test account's basket and never emptied it. The two tests were sharing data without knowing it.\n\n" +
                  "Playwright runs tests side by side to save time, in any order. So each test has to bring its own data and leave nothing behind.",
              },
            },
          ],
        },
        {
          title: "Three rules for test data",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Brightcart's test data rules",
                steps:
                  "Each test makes or chooses its own data, and never relies on another test running first\n" +
                  "Anything a test creates gets a unique name, so two runs can't clash\n" +
                  "A test tidies up what it changed, or starts from a known state",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Only ever use test accounts and made-up data, on the demo site or a test environment. Never real customer details, never the live site. You'll see in Chapter 2's safety rules why this matters even more when an agent is driving.",
              },
            },
          ],
        },
        {
          title: "Unique data, tidy endings",
          intro: "Fixtures can set up before a test and clean up after it.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/sign-up.spec.ts",
                language: "TypeScript",
                code:
                  "import { test, expect } from '../fixtures';\n" +
                  "\n" +
                  "test('a new customer can create an account', async ({ page }) => {\n" +
                  "  // A new email every run, so this test never clashes with itself.\n" +
                  "  const email = `test+${Date.now()}@example.com`;\n" +
                  "  await page.goto('/sign-up');\n" +
                  "  await page.getByLabel('Email').fill(email);\n" +
                  "  await page.getByLabel('Password').fill('a-long-test-password');\n" +
                  "  await page.getByRole('button', { name: 'Create account' }).click();\n" +
                  "  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();\n" +
                  "});",
                caption: "example.com addresses can never belong to a real person, so they're safe for tests.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "fixtures/index.ts (part)",
                language: "TypeScript",
                code:
                  "  // A logged-in page whose basket is emptied after the test.\n" +
                  "  shopper: async ({ loggedIn }, use) => {\n" +
                  "    await use(loggedIn);\n" +
                  "    // Everything after use() runs when the test has finished, pass or fail.\n" +
                  "    const { page } = loggedIn;\n" +
                  "    await page.goto('/basket');\n" +
                  "    const remove = page.getByRole('button', { name: 'Remove' });\n" +
                  "    while (await remove.count()) await remove.first().click();\n" +
                  "  },",
                caption: "Code after use() is the clean-up. It runs even when the test fails, so a failed test doesn't leave a full basket behind.",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          blocks: [
            {
              kind: "choice",
              fields: {
                prompt: "The basket test passes alone but fails when the whole suite runs. What's the most likely cause?",
                option1: "Playwright is broken",
                response1: "Unlikely. A test that only fails alongside others is usually sharing something with them.",
                option2: "Another test left items in the same account's basket",
                response2: "Yes. Shared data is the usual cause. Give each test a clean start with a fixture that tidies up.",
                option3: "The test needs a longer fixed wait",
                response3: "A wait won't help: the basket really does have 2 items. Fix the shared data, not the timing.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "An agent's test signs up with the email newuser@example.com every time. What will happen on the second run?",
                option1: "It passes, as it did the first time",
                option2: "It probably fails, because that account already exists",
                option3: "Playwright makes a new email automatically",
                correct: "2",
                explanation: "Data a test creates must be unique each run. Adding a timestamp or a random part to the email fixes it.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Have you seen a test that only failed when run with others? Looking back, what were the tests sharing?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why must each test bring its own data?",
          options: [
            "Playwright runs tests side by side and in any order, so tests can't rely on each other",
            "Shared data is slower to load",
            "Agents can't read shared data",
            "It makes reports shorter",
          ],
          correct: 0,
          explanation: "Tests run in parallel and in no fixed order. If one depends on another's data, results depend on luck.",
        },
        {
          prompt: "In a Playwright fixture, when does the code after use() run?",
          options: ["Before the test", "After the test, whether it passed or failed", "Only if the test passed", "Never"],
          correct: 1,
          explanation: "Code after use() is the clean-up, and it runs after the test either way, so failures don't leave a mess.",
        },
        {
          prompt: "Which email is the best choice for a sign-up test?",
          options: [
            "Sam's own work email",
            "A real customer's email from the database",
            "test+ followed by a timestamp, at example.com",
            "The same fixed email every run",
          ],
          correct: 2,
          explanation: "It's unique each run and can never belong to a real person. Never use real people's details in tests.",
        },
        {
          prompt: "An agent offers to speed up tests by pointing them at the live Brightcart site, which has real products. What should Sam say?",
          options: [
            "Yes, real data is more realistic",
            "No: tests use test accounts on the demo or a test site, never the live site",
            "Yes, but only for checkout",
            "Yes, if the tests clean up after themselves",
          ],
          correct: 1,
          explanation: "Tests, and agents driving a browser, must never touch the live site or real customer data. Clean-up doesn't undo a real order.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Reports and traces",
      summary: "Read what really happened in a run: the HTML report for the overview, a trace for every step of a failure.",
      minutes: 9,
      steps: [
        {
          title: "\"It failed somewhere\"",
          intro: "A test fails overnight, and nobody can say why.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Friday morning, Jordan asks about the overnight run. \"One checkout test failed. What happened?\"\n\n" +
                  "Sam could ask the agent, but Chapter 1 taught Sam better: the agent's account of a run is a claim. The evidence is in the report and the trace. Sam opens them.",
              },
            },
          ],
        },
        {
          title: "The HTML report",
          intro: "Every run can make a report you open in your browser.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Open the last run's report",
                commands: "npx playwright show-report",
                output: "Serving HTML report at http://localhost:9323. Press Ctrl+C to quit.",
                caption: "With reporter: 'html' in the config, Playwright saves a report after each run. This opens it.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "The HTML report shows every test from the run: passed, failed, flaky or skipped, with the error for each failure.",
                body:
                  "Start with the totals at the top. Then open each failed test to see the error and the line it happened on. Check the skipped count too: in Chapter 1's lab you saw why skipped tests deserve questions.\n\n" +
                  "A test marked flaky failed first and passed on a retry. Don't celebrate that: it's a test you can't fully trust yet.",
                plain: "The report is the run's own record, not anyone's summary of it.",
              },
            },
          ],
        },
        {
          title: "Traces",
          intro: "A trace replays a test, step by step.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A trace records every step of a test, with what the page looked like before and after each one.",
                body:
                  "With trace: 'on-first-retry' in the config, Playwright records a trace when a failed test is retried. Open it from the report, or with show-trace. You can step through each action, see the page at that moment, and read the network calls and console messages.\n\n" +
                  "Traces turn \"it failed somewhere\" into \"it failed here, and this is what the page showed\".",
                plain: "A trace is a recording you can pause at any step.",
                example: "Sam's trace shows the Pay now button was there, but a cookie banner covered it. The test was right to fail: a customer couldn't have clicked it either.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Open a trace file directly",
                commands: "npx playwright show-trace path/to/trace.zip",
                caption: "Traces are saved as trace.zip files inside test-results/. Opening one from the HTML report does the same thing.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Reports and traces are what you'll hand to agents later too. A healer agent that reads the trace can suggest a real fix. One that only reads the error message is guessing.",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          blocks: [
            {
              kind: "sort",
              fields: {
                prompt: "Which tool answers each question best?",
                groupA: "The HTML report",
                itemsA: "How many tests failed last night?\nWere any tests skipped?\nWhich tests are flaky?",
                groupB: "A trace",
                itemsB: "What did the page show when the click failed?\nWhich network call returned an error?\nWhat happened just before the failure?",
                explanation: "The report gives you the whole run at a glance. A trace takes you inside one test, step by step.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "When a test fails today, how long does it take you to find out why? What would a trace have shown you?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "The agent says the overnight failure was \"just a timing issue\". What should Sam look at before agreeing?",
          options: [
            "Nothing: the agent has read the logs",
            "The report and the trace of the failed test",
            "The test's name",
            "The agent's earlier messages",
          ],
          correct: 1,
          explanation: "The agent's explanation is a claim. The trace shows what actually happened, which may be a real bug, not timing.",
        },
        {
          prompt: "A test is marked flaky in the report. What does that mean?",
          options: [
            "It passed every time",
            "It failed, then passed on a retry, so it can't be fully trusted yet",
            "It was skipped",
            "It's too slow",
          ],
          correct: 1,
          explanation: "Flaky means different results for the same code. It needs looking into, not ignoring.",
        },
        {
          prompt: "What does trace: 'on-first-retry' do?",
          options: [
            "Records a trace for every test, every time",
            "Records a trace when a failed test is retried",
            "Turns traces off",
            "Retries every test once",
          ],
          correct: 1,
          explanation: "It records traces only when they're useful: when a test failed and is being retried. That keeps runs fast and still catches failures.",
        },
        {
          prompt: "A trace shows a cookie banner covering the Pay now button. Should Sam change the test to click through the banner?",
          options: [
            "Yes, always make the test pass",
            "Only after checking whether customers see the same problem: it may be a real bug",
            "No, delete the test",
            "Yes, and remove the check at the end",
          ],
          correct: 1,
          explanation: "If customers can't click Pay now either, the test found a real bug. Decide that first. Never weaken a check just to turn a run green.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Lab: five hand-written tests that set the house style",
      summary: "Write five tests by hand in brightcart-tests, using everything from this chapter. Agents will copy them from Chapter 4 on.",
      minutes: 15,
      computerOnly: true,
      steps: [
        {
          title: "Your turn",
          intro: "Before any agent writes a test, you write the examples it will copy.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Jordan agrees with Sam's plan. \"Before the agent writes anything else, write five good tests by hand. Those are what it learns from.\"\n\n" +
                  "In this lab you do the same in your own brightcart-tests repo, the one you set up in Chapter 2. You'll use the Brightcart demo site. Its address is in the starter repo's README, and it goes in your .env file as BASE_URL.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "What you'll do",
                steps:
                  "Set up the folders, .env and config from this chapter\n" +
                  "Add page objects for the pages you need\n" +
                  "Add a fixtures file with a logged-in page\n" +
                  "Write the five tests\n" +
                  "Run them, then prove each one can fail\n" +
                  "Write the house style into CLAUDE.md and push your work",
              },
            },
          ],
        },
        {
          title: "1. Folders and settings",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "In your brightcart-tests folder",
                commands: "mkdir pages fixtures specs\nnpm install --save-dev dotenv\ncp .env.example .env",
                caption: "On Windows, use File Explorer to copy .env.example to .env if cp doesn't work. Then fill in .env with the demo site's address and the test account from the README.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Open .gitignore and check .env is listed. If it isn't, add it before you commit anything. Your test account password must never reach GitHub.",
              },
            },
          ],
        },
        {
          title: "2. Page objects and fixtures",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Copy the LoginPage and the fixtures file from earlier in this chapter. Then add page objects for search, product, basket and checkout in the same style: locators in the constructor, actions as methods, no expect lines.\n\n" +
                  "Use getByRole and getByLabel first. Open the demo site in your browser to see what each button and field is called.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "See the names Playwright would use",
                commands: "npx playwright codegen",
                caption: "Codegen opens a browser and suggests a locator for whatever you click. Use it to check names, then write the page objects yourself.",
              },
            },
          ],
        },
        {
          title: "3. The five tests",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Write these five tests in tests/",
                steps:
                  "login.spec.ts: the test account can log in and sees its account page\n" +
                  "login.spec.ts: a wrong password shows the error message\n" +
                  "search.spec.ts: searching for lamp shows lamps in the results\n" +
                  "basket.spec.ts: adding a desk lamp makes the basket count 1, then cleans up\n" +
                  "checkout.spec.ts: the code SAVE10 lowers the order total",
              },
            },
            {
              kind: "code",
              fields: {
                title: "tests/login.spec.ts",
                language: "TypeScript",
                code:
                  "import { test, expect } from '../fixtures';\n" +
                  "\n" +
                  "test('the test account can log in', async ({ loginPage }) => {\n" +
                  "  await loginPage.goto();\n" +
                  "  await loginPage.logInAs(process.env.TEST_USER_EMAIL!, process.env.TEST_USER_PASSWORD!);\n" +
                  "  await expect(loginPage.page.getByRole('heading', { name: 'My account' })).toBeVisible();\n" +
                  "});\n" +
                  "\n" +
                  "test('a wrong password shows an error', async ({ loginPage }) => {\n" +
                  "  await loginPage.goto();\n" +
                  "  await loginPage.logInAs(process.env.TEST_USER_EMAIL!, 'not-the-password');\n" +
                  "  await expect(loginPage.error).toHaveText('Wrong email or password');\n" +
                  "});",
                caption: "Your first file. Check the heading and error text against the demo site: yours must match what the page really says.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Every test ends with a check that could fail: an exact count, exact text, a lower total. Look back at Chapter 1's lab if you're unsure. These five tests are what agents will copy, so they have to be honest.",
              },
            },
          ],
        },
        {
          title: "4. Run them, then break them",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Run the five tests",
                commands: "npx playwright test --project=chromium",
                output: "Running 5 tests using 5 workers\n\n  5 passed",
                caption: "The time it takes will differ. If a test fails, open the report with npx playwright show-report and read the error before changing anything.",
              },
            },
            {
              kind: "text",
              fields: {
                body:
                  "Green isn't enough. Open the demo site's bug switches page and turn on the bug for the discount code. Run the tests again: the checkout test should now fail. Turn the bug off again afterwards.\n\n" +
                  "If a test still passes with its bug switched on, its check isn't really checking. Fix the test, not the switch.",
              },
            },
          ],
        },
        {
          title: "5. Write down the house style",
          intro: "Agents read CLAUDE.md before they start. Put your rules there.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "CLAUDE.md (add this section)",
                language: "Markdown",
                code:
                  "## House style for tests\n" +
                  "\n" +
                  "- Tests go in tests/, one file per feature. Page objects go in pages/.\n" +
                  "- Import test and expect from ../fixtures, never from @playwright/test.\n" +
                  "- Tests that need a login use the loggedIn fixture.\n" +
                  "- Locators: getByRole, then getByLabel, then getByText, then getByTestId.\n" +
                  "  No CSS or XPath without a comment saying why.\n" +
                  "- Never type addresses or passwords into tests. Use baseURL and .env.\n" +
                  "- Every test ends with a check that fails if the feature is broken.\n" +
                  "- No fixed waits (waitForTimeout). No test.skip without a reason.\n" +
                  "- Data a test creates is unique per run and cleaned up afterwards.",
                caption: "Short and specific. You'll extend this file in Chapter 4.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Save your work to GitHub",
                commands: "git add .\ngit commit -m \"Five hand-written tests that set the house style\"\ngit push",
                caption: "Before you push, run git status and check .env isn't in the list.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Which of your five tests would you be happiest for an agent to copy fifty times? Which one would you tidy first?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "You run npx playwright test and see 5 passed. What do you do next?",
          options: [
            "Push straight away: everything's green",
            "Turn on a bug switch on the demo site and check the matching test fails",
            "Ask the agent if the tests are good",
            "Delete the tests that passed too quickly",
          ],
          correct: 1,
          explanation: "Green only means nothing failed. A test you've seen fail with its bug on is a test you can trust.",
        },
        {
          prompt: "Before you commit, git status lists .env as a new file. What should you do?",
          options: [
            "Commit it: the tests need it",
            "Add .env to .gitignore, then check git status again before committing",
            "Rename it to env.txt and commit it",
            "Push it, then delete it on GitHub",
          ],
          correct: 1,
          explanation: ".env holds the test account password. Once it's pushed, it's in the history, even if you delete it later. Keep it out from the start.",
        },
        {
          prompt: "With the discount bug switched on, your checkout test still passes. What's wrong?",
          options: [
            "The bug switch is broken",
            "The test's check doesn't really check the total, so fix the test",
            "Nothing: passing is good",
            "The test needs a longer wait",
          ],
          correct: 1,
          explanation: "A test that passes with its bug on isn't protecting anything. Make the check specific, for example the exact lower total.",
        },
        {
          prompt: "Why write these five tests by hand instead of asking the agent?",
          options: [
            "Agents can't write Playwright tests",
            "They set the house style that the agent will copy, so they need to be right",
            "Hand-written tests run faster",
            "It's required by Playwright",
          ],
          correct: 1,
          explanation: "Agents copy what's already in the project. Five careful examples now save fixing fifty copies later.",
        },
      ],
    },
  ],
};
