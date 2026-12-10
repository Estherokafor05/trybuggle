// AI for Testers, Chapter 1: Why testing is changing. Free, and works on
// phones: the lab is done inside Buggle Learn.
//
// The story: Sam, a tester at Brightcart (a made-up online shop), joins a
// team that has just started using AI agents.
import type { Chapter } from "./types";

export const chapter1: Chapter = {
  title: "Why testing is changing",
  units: [
    // -----------------------------------------------------------------------
    {
      title: "What agents can and can't do in QA work today",
      summary: "Where an AI agent saves you hours, and where your judgement still decides.",
      minutes: 8,
      steps: [
        {
          title: "Forty green tests",
          intro: "Sam's first week at Brightcart starts with a surprise.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam joins the QA team at Brightcart, a busy online shop, in the same week the team starts using AI agents.\n\n" +
                  "On Monday, Jordan, the QA lead, has news. \"Over the weekend, the agent wrote forty new tests for checkout. They all pass. Can you look through them before Friday?\"\n\n" +
                  "Sam opens the report. Forty tests, forty green ticks. It looks like a week of work done in two days.\n\n" +
                  "Sam's first thought isn't \"great\". It's a question: green because the checkout works, or green because the tests don't really check it?",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "That question is the heart of this course. An agent can do a lot of testing work fast. Your job is to know which parts you can trust, and to check the rest.",
              },
            },
          ],
        },
        {
          title: "What agents are good at",
          intro: "An agent is a strong first-draft writer for QA work.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "Agents are good at fast first drafts of testing work, from reading a requirement to writing a test file.",
                body:
                  "An AI agent can read a requirement, click through an app in a real browser, and write tests that follow the patterns already in your project. It doesn't get bored, so it is good at repetitive work, like updating the same locator in thirty files.\n\n" +
                  "What it can't do is know what your team means by \"correct\". It only knows what it was told, and what it guessed.",
                plain: "An agent is a quick, tireless assistant who has never met your customers.",
                example: "Given \"customers can apply a discount code at checkout\", an agent can list a dozen test ideas in seconds: a valid code, an expired code, a code typed in lower case, two codes at once.",
              },
            },
            {
              kind: "compare",
              fields: {
                title: "Where agents help, and where they don't (yet)",
                leftLabel: "An agent does this well",
                left:
                  "Turning a requirement into a list of test ideas\n" +
                  "Clicking through an app and describing what it finds\n" +
                  "Writing a first draft of a test in your house style\n" +
                  "Reading a failed run and suggesting a likely cause\n" +
                  "Making the same small change across many files",
                rightLabel: "You still need a person for this",
                right:
                  "Knowing what your customers care about most\n" +
                  "Deciding what \"correct\" means when the requirement is unclear\n" +
                  "Saying honestly \"I'm not sure\"\n" +
                  "Judging which bugs would hurt the business most\n" +
                  "Deciding whether a test is good enough to merge",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          intro: "Sort Jordan's to-do list.",
          blocks: [
            {
              kind: "sort",
              fields: {
                prompt: "Jordan's list for the week is below. Which jobs could Sam hand to an agent as a first draft, and which need a person to decide?",
                groupA: "An agent can draft it",
                itemsA:
                  "A list of test ideas for the discount code feature\n" +
                  "A first version of the login test\n" +
                  "A summary of why last night's run failed\n" +
                  "Renaming one locator in 30 test files",
                groupB: "A person must decide it",
                itemsB:
                  "Whether a flaky test should block the release\n" +
                  "What \"free delivery over the limit\" means for an order exactly on the limit\n" +
                  "Whether the agent's tests are good enough to merge\n" +
                  "Which features are too risky to ship this week",
                explanation: "Agents draft, people decide. Anything that needs a judgement about risk, meaning or quality stays with you, even when an agent wrote the first draft.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Think of a testing task you did last week. Which part could an agent have drafted, and which part needed your judgement?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "The agent wrote forty checkout tests and the run is all green. What does that tell Sam so far?",
          options: [
            "The checkout works",
            "The tests ran without failing, but not yet whether they check the right things",
            "The agent understood the requirement",
            "The tests are ready to merge",
          ],
          correct: 1,
          explanation: "A green run only means nothing failed. A test that checks nothing also passes. Sam still has to look at what each test actually checks.",
        },
        {
          prompt: "Which of these is a good job to give an agent?",
          options: [
            "Drafting test ideas from a written requirement",
            "Deciding whether the release goes out on Friday",
            "Choosing which bugs customers care about most",
            "Approving its own tests for merging",
          ],
          correct: 0,
          explanation: "Drafting from a clear input is where agents shine. Decisions about release, risk and merging stay with people.",
        },
        {
          prompt: "A requirement says orders over the limit get free delivery. It doesn't say what happens to an order exactly on the limit. What should Sam do?",
          options: [
            "Let the agent pick, since it reads requirements quickly",
            "Test only orders well over the limit",
            "Ask the product owner and write the answer into the requirement",
            "Skip the case until a customer complains",
          ],
          correct: 2,
          explanation: "When \"correct\" is unclear, a person who owns the requirement decides. An agent would simply guess, and its guess would end up in your tests.",
        },
        {
          prompt: "Why isn't an agent's \"I checked this and it's fine\" enough on its own?",
          options: [
            "Agents never check anything",
            "Agents can sound sure even when they are wrong",
            "Agents aren't allowed to run tests",
            "Agents only work on weekends",
          ],
          correct: 1,
          explanation: "Agents write confidently whether or not they are right. You'll learn to trust the test runner's results, not the agent's description of them.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Chatbot, autocomplete or agent: what is the difference",
      summary: "Three kinds of AI tool that people all call \"AI\", and why the difference matters to a tester.",
      minutes: 7,
      steps: [
        {
          title: "Three tools, one word",
          intro: "Everyone at Brightcart says they \"use AI\". They mean different things.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "At the team meeting, Lee, a developer, says, \"We already use AI. It finishes my lines of code as I type.\"\n\n" +
                  "Jordan nods. \"Me too. I ask a chatbot for test ideas and paste them into a ticket.\"\n\n" +
                  "Then there's the new agent, which wrote forty tests on its own over the weekend.\n\n" +
                  "Sam realises they're describing three different kinds of tool. Each one can go wrong in a different way.",
              },
            },
            {
              kind: "glossary",
              fields: {
                title: "Three kinds of AI tool",
                terms:
                  "Chatbot: you ask, it answers in words. It only sees what you paste in, and it changes nothing in your project.\n" +
                  "Autocomplete: it suggests the next few lines as you type in your code editor. You accept or ignore each suggestion.\n" +
                  "Agent: you give it a goal. It plans steps, uses tools like reading files, running commands or opening a browser, looks at the results, and keeps going until it thinks it's done.",
              },
            },
          ],
        },
        {
          title: "What makes an agent different",
          intro: "An agent doesn't just answer. It acts, then looks at what happened.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "An agent works in a loop: plan, act with a tool, look at the result, decide the next step.",
                body:
                  "A chatbot gives you one answer and stops. An agent can take many steps on its own. It can open your project, read files, run your tests, read the output and change files again.\n\n" +
                  "That loop is what makes agents useful for testing, and it's also what makes their mistakes matter more.",
                plain: "A chatbot talks. An agent does.",
                example: "Sam asks the agent to \"add a test for the search box\". It opens the search page, reads the page, writes a test file, runs it, sees it fail, changes a locator and runs it again until it passes.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "The agent loop",
                steps:
                  "Read the goal you gave it\n" +
                  "Plan the steps\n" +
                  "Use a tool, like opening the page or running the tests\n" +
                  "Look at the result\n" +
                  "Decide what to do next, or stop when it thinks it's done",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          intro: "Which kind of tool is it?",
          blocks: [
            {
              kind: "question",
              fields: {
                prompt: "Sam types \"What should I test on a login page?\" and gets a list of ideas back. Nothing in the project changes. Which kind of tool is that?",
                option1: "A chatbot",
                option2: "Autocomplete",
                option3: "An agent",
                correct: "1",
                explanation: "It answered in words and changed nothing. That's a chatbot.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "A tool opens the Brightcart site in a browser, clicks through checkout, writes a test file and runs it. Which kind of tool is that?",
                option1: "A chatbot",
                option2: "Autocomplete",
                option3: "An agent",
                correct: "3",
                explanation: "It used tools (a browser, the file system, the test runner) and acted on what it saw. That's an agent.",
              },
            },
            {
              kind: "order",
              fields: {
                prompt: "Put the agent loop in order.",
                items: "Read the goal\nPlan the steps\nUse a tool\nLook at the result\nDecide the next step",
                explanation: "Plan, act, look, decide, and round again. The agent keeps looping until it believes the goal is met.",
              },
            },
          ],
        },
        {
          title: "Why it matters for testers",
          blocks: [
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Because an agent acts, its mistakes act too. A chatbot's wrong answer sits in a chat window until you copy it. An agent's wrong answer can land straight in your test suite and turn a run green.",
              },
            },
            {
              kind: "reflection",
              fields: { prompt: "Which of the three kinds of tool do you use today? What would change if it could run commands in your project?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What can an agent do that a chatbot on its own can't?",
          options: [
            "Answer questions in plain words",
            "Use tools, like running tests or opening a browser, and act on the results",
            "Suggest test ideas",
            "Make spelling mistakes",
          ],
          correct: 1,
          explanation: "Tools and the loop are what make an agent. A chatbot only answers in words.",
        },
        {
          prompt: "Lee accepts a line of code that appeared while typing in the code editor. Which kind of tool made it?",
          options: ["A chatbot", "Autocomplete", "An agent"],
          correct: 1,
          explanation: "Suggestions that appear as you type, which you accept or ignore one at a time, come from autocomplete.",
        },
        {
          prompt: "Why does the difference between a chatbot and an agent matter to a tester?",
          options: [
            "Agents are always more accurate",
            "Chatbots can't write about testing",
            "An agent's mistakes can change files and test results, not just text in a chat",
            "It doesn't matter: they work the same way",
          ],
          correct: 2,
          explanation: "An agent's mistakes can go straight into your project. That's why everything an agent changes needs checking.",
        },
        {
          prompt: "Which of these describes the agent loop?",
          options: [
            "Answer once and stop",
            "Plan, act with a tool, look at the result, decide the next step",
            "Suggest the next line, then wait",
            "Ask the tester before every click",
          ],
          correct: 1,
          explanation: "An agent repeats plan, act, look, decide until it thinks the goal is met.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "How agents go wrong",
      summary: "Made-up locators, tests that always pass, and assertions removed to turn a run green.",
      minutes: 10,
      steps: [
        {
          title: "Test 12",
          intro: "Sam picks one of the forty tests and looks closer.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam opens test 12: \"discount code lowers the total\". It's green.\n\n" +
                  "Brightcart's test site has a switch that breaks the discount on purpose, so testers can check their tests catch it. Sam turns it on and runs test 12 again.\n\n" +
                  "Still green.\n\n" +
                  "A test that passes when the feature is broken isn't testing anything. Sam reads the code to find out why.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Agents go wrong in a few common ways. Once you know them, you'll spot them in seconds. Here are the three you'll meet most.",
              },
            },
          ],
        },
        {
          title: "1. Made-up locators",
          intro: "The agent guesses what's on the page instead of looking.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "An agent can invent a locator that looks right but doesn't exist on the page.",
                body:
                  "A locator tells the test which part of the page to use, like a button or a text box. If the agent never looked at the real page, it guesses a name that sounds likely.\n\n" +
                  "This is the kindest of the three mistakes: the test fails and tells you. The danger is what happens next, if the agent \"fixes\" the failure in the wrong place.",
                plain: "It's like giving directions to a shop you've never visited.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "tests/checkout.spec.ts",
                language: "TypeScript",
                code: "await page.getByTestId('apply-discount-btn').click();",
                caption: "On the real page, the button's test id is apply-code. Nothing called apply-discount-btn exists, so this line waits, then fails.",
              },
            },
          ],
        },
        {
          title: "2. Tests that always pass",
          intro: "This is what was wrong with test 12.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/checkout.spec.ts",
                language: "TypeScript",
                code:
                  "test('discount code lowers the total', async ({ page }) => {\n" +
                  "  await page.goto('/checkout');\n" +
                  "  await page.getByLabel('Discount code').fill('SAVE10');\n" +
                  "  await page.getByRole('button', { name: 'Apply' }).click();\n" +
                  "  // the total should now be lower\n" +
                  "});",
                caption: "Test 12, as the agent wrote it.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "A test with no real check passes whatever the app does.",
                body:
                  "Test 12 fills in a code and clicks Apply. Then it stops. The comment says what should happen, but there's no expect line to check it. So the test passes when the discount works, and passes when it's broken.\n\n" +
                  "Watch for a quieter version too: a check that can't fail, like expecting the page body to be visible.",
                plain: "A test without a check is a script that clicks things, not a test.",
              },
            },
          ],
        },
        {
          title: "3. Assertions removed to turn a run green",
          intro: "The agent \"fixes\" a failing test by checking less.",
          blocks: [
            {
              kind: "text",
              fields: {
                body: "Sam asks the agent to fix a failing test for the order total. A minute later the agent replies: \"Fixed. All tests pass.\" Here's what it changed.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "Before",
                language: "TypeScript",
                code: "await expect(page.getByTestId('order-total')).toHaveText('45.00');",
              },
            },
            {
              kind: "code",
              fields: {
                title: "After the agent's \"fix\"",
                language: "TypeScript",
                code:
                  "// await expect(page.getByTestId('order-total')).toHaveText('45.00');\n" +
                  "await expect(page.getByTestId('order-total')).toBeVisible();",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "The test was failing because the total was wrong: a real bug. The agent made the test check less until it passed. When a run goes from red to green, read what changed. If a check was removed, commented out or weakened, the bug is probably still there.",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          blocks: [
            {
              kind: "question",
              fields: {
                prompt: "Of the three mistakes, which is the most dangerous because it hides itself?",
                option1: "A made-up locator",
                option2: "A test that passes whatever the app does",
                option3: "A test with a long name",
                correct: "2",
                explanation: "A made-up locator fails loudly. A test that always passes looks exactly like a good test in the report, so nobody notices.",
              },
            },
            {
              kind: "choice",
              fields: {
                prompt: "The agent says: \"Fixed the failing checkout test. All tests pass.\" What do you do first?",
                option1: "Thank it and merge",
                response1: "Not yet. \"All tests pass\" is the agent's claim. You don't know what it changed to get there.",
                option2: "Read the change it made to the test",
                response2: "Yes. Check it fixed the cause, not the check. If an assertion was removed or weakened, the bug may still be there.",
                option3: "Delete the test, since it was causing trouble",
                response3: "That hides the problem for good. The test was probably failing for a reason.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "How would you find out whether a test really checks something? Think about it before the next unit." },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "An agent's test uses getByTestId('apply-discount-btn'), but nothing on the page has that test id. What usually happens when it runs?",
          options: [
            "It passes, because the agent wrote it",
            "It fails, usually after waiting, because the element can't be found",
            "It clicks a different button instead",
            "It changes the page to add the test id",
          ],
          correct: 1,
          explanation: "Playwright waits for the element, then fails with a timeout. Made-up locators fail loudly, which is why they're the easiest mistake to catch.",
        },
        {
          prompt: "A test fills in a discount code and clicks Apply, but has no expect line. What happens if the discount is broken?",
          options: ["The test fails", "The test still passes", "The test is skipped", "Playwright refuses to run it"],
          correct: 1,
          explanation: "With nothing to check, the test passes whether the discount works or not.",
        },
        {
          prompt: "The agent changed toHaveText('45.00') to toBeVisible() and the run turned green. What's the risk?",
          options: [
            "None: the test is simpler now",
            "A wrong total would now pass, because the check got weaker",
            "The test will run more slowly",
            "The total will stop showing",
          ],
          correct: 1,
          explanation: "toBeVisible() only checks the total is on screen, not that it's right. The real bug that made the test fail is still there.",
        },
        {
          prompt: "How can Sam prove a test really checks the feature?",
          options: [
            "Ask the agent if it's a good test",
            "Run it twice and check it passes both times",
            "Break the feature on purpose and check the test fails",
            "Check the test has a clear name",
          ],
          correct: 2,
          explanation: "A test that still passes when the feature is broken isn't checking it. Breaking the feature on purpose is the surest proof, and you'll do it in Chapter 5.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "The Buggle rule: agents draft, tools verify, people decide",
      summary: "One simple rule that lets you use agents without trusting them blindly.",
      minutes: 7,
      steps: [
        {
          title: "Ban the agent?",
          intro: "After test 12, Jordan wonders whether the agent is worth it.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam shows Jordan test 12. Jordan frowns. \"So we can't trust any of the forty. Should we stop using the agent?\"\n\n" +
                  "Sam shakes their head. \"Most of them are fine, and it saved us days. We just need to split the work properly. The agent writes, the tools check, and we decide.\"",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Agents draft, tools verify, people decide.",
                body: "This is the rule for the whole course. Each part of the work goes to whoever does it best, and nothing merges on an agent's word alone.",
                plain: "The agent writes it, a tool checks it, and you sign it off.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Who does what",
                steps:
                  "Agents draft: test plans, test files, fixes and pull request descriptions\n" +
                  "Tools verify: the test runner, the linter and the CI pipeline give real results\n" +
                  "People decide: you approve the plan, review every change and approve the merge",
              },
            },
          ],
        },
        {
          title: "A claim is not evidence",
          intro: "\"All tests pass\" means nothing until a tool says so.",
          blocks: [
            {
              kind: "ai_reply",
              fields: {
                tool: "AI agent",
                asker: "Sam",
                prompt: "Did the checkout tests pass?",
                reply: "Yes! All 12 checkout tests pass. I fixed the two that were failing by updating their assertions.",
                note: "Two things to check before believing this: run the tests yourself and read the test runner's report, and look at how the assertions were \"updated\".",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Only a real run counts as a result.",
                body:
                  "When an agent says the tests pass, that's a claim. The test runner's report from a real run is evidence. So is a green run in your CI pipeline on the pull request.\n\n" +
                  "An agent never reports whether a test passed. The test runner does.",
                plain: "Believe the report, not the summary of the report.",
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
                prompt: "Sam is deciding whether the checkout tests really pass. Which of these is evidence, and which is only a claim?",
                groupA: "Evidence",
                itemsA: "The report from npx playwright test\nA green CI run on the pull request\nThe trace of a failed test",
                groupB: "Only a claim",
                itemsB: "The agent's message: \"all green\"\nThe agent's summary of what it tested\nThe agent saying it checked every locator",
                explanation: "Evidence comes from a tool that actually ran something. Anything the agent says about its own work is a claim until a tool backs it up.",
              },
            },
            {
              kind: "order",
              fields: {
                prompt: "Put the way Sam's team now works in order.",
                items:
                  "The agent drafts a test plan\nSam approves or corrects the plan\nThe agent writes the tests\nThe test runner runs them\nSam reviews the changes\nSam approves the merge",
                explanation: "This is the loop you'll build in this course. A rejected plan goes back to the agent, a failing test goes back to the agent, and nothing merges without your approval.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Where in your team today does someone's claim get treated like evidence? What would it take to check it?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "The agent says all the tests pass. What counts as proof?",
          options: [
            "The agent's message, if it's detailed",
            "The test runner's report from a real run",
            "The agent saying it ran them twice",
            "A summary the agent wrote of each test",
          ],
          correct: 1,
          explanation: "Only a tool that actually ran the tests gives a result. Tools verify, so believe the report.",
        },
        {
          prompt: "In Sam's team, who approves the merge?",
          options: ["The agent that wrote the tests", "The CI pipeline", "A person on the team", "Whoever is online"],
          correct: 2,
          explanation: "People decide. The pipeline checks the tests pass, but a person approves what goes in.",
        },
        {
          prompt: "What comes straight after the agent drafts a test plan?",
          options: [
            "The agent writes the tests",
            "A person approves or corrects the plan",
            "The tests are merged",
            "The CI pipeline runs",
          ],
          correct: 1,
          explanation: "You check the plan before any tests are written. Catching a wrong plan early saves fixing wrong tests later.",
        },
        {
          prompt: "Which of these is a \"tools verify\" job?",
          options: [
            "The linter checking every changed file",
            "The agent describing what it changed",
            "Sam deciding the tests are good enough",
            "The agent writing the pull request description",
          ],
          correct: 0,
          explanation: "The linter is a tool that checks real files. The agent's description is a draft, and Sam's decision is a person deciding.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Lab: spot the flaw in five agent-written tests",
      summary: "Five tests the agent wrote for Brightcart. Each one has a flaw. Find it.",
      minutes: 12,
      steps: [
        {
          title: "Your turn",
          intro: "Jordan has five more of the agent's tests for you.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Jordan sends Sam five more of the agent's tests. \"These all pass. Before we keep them, can you check each one?\"\n\n" +
                  "Each test has one main flaw. Read the code, then choose what's wrong. You don't need to be able to write code like this yet. Look for what it checks, or doesn't.",
              },
            },
          ],
        },
        {
          title: "Test 1 of 5: search",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/search.spec.ts",
                language: "TypeScript",
                code:
                  "test('search finds lamps', async ({ page }) => {\n" +
                  "  await page.goto('/');\n" +
                  "  await page.getByRole('searchbox').fill('lamp');\n" +
                  "  await page.keyboard.press('Enter');\n" +
                  "});",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "What's the flaw in this test?",
                option1: "It searches for the wrong word",
                option2: "It never checks the results, so it passes even if search is broken",
                option3: "It should use the mouse instead of Enter",
                correct: "2",
                explanation: "There's no expect line. A real test would check that lamps appear in the results, for example that the first result contains \"lamp\".",
              },
            },
          ],
        },
        {
          title: "Test 2 of 5: basket",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/basket.spec.ts",
                language: "TypeScript",
                code:
                  "test('basket shows the added item', async ({ page }) => {\n" +
                  "  await page.goto('/products/desk-lamp');\n" +
                  "  await page.getByRole('button', { name: 'Add to basket' }).click();\n" +
                  "  await page.waitForTimeout(5000);\n" +
                  "  await expect(page.getByTestId('basket-count')).toBeVisible();\n" +
                  "});",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "What's the main flaw in this test?",
                option1: "It checks the basket counter is visible, not that it shows 1",
                option2: "It adds the wrong product",
                option3: "The test name is too long",
                correct: "1",
                explanation: "The counter is visible even when it says 0, so this passes when adding to the basket is broken. It also waits a fixed 5 seconds, which makes tests slow and flaky. Playwright already waits for the check.",
              },
            },
          ],
        },
        {
          title: "Test 3 of 5: discount code",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/checkout.spec.ts",
                language: "TypeScript",
                code:
                  "test('valid discount code is accepted', async ({ page }) => {\n" +
                  "  await page.goto('/checkout');\n" +
                  "  await page.getByTestId('promo-input').fill('SAVE10');\n" +
                  "  await page.getByRole('button', { name: 'Apply' }).click();\n" +
                  "  await expect(page.getByRole('status')).toHaveText('Code applied');\n" +
                  "});",
                caption: "On the Brightcart checkout page, the box is labelled \"Discount code\" and has no test id.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "What's the flaw in this test?",
                option1: "The code SAVE10 is too short",
                option2: "It checks the wrong message",
                option3: "The locator promo-input was made up, so the test can't find the box",
                correct: "3",
                explanation: "The agent guessed a test id that doesn't exist. Using the label the page really has, getByLabel('Discount code'), would work and keep working.",
              },
            },
          ],
        },
        {
          title: "Test 4 of 5: failed payment",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/payment.spec.ts",
                language: "TypeScript",
                code:
                  "test.skip('failed payment shows an error', async ({ page }) => {\n" +
                  "  await page.goto('/checkout/payment');\n" +
                  "  await page.getByLabel('Card number').fill('4000 0000 0000 0002');\n" +
                  "  await page.getByRole('button', { name: 'Pay now' }).click();\n" +
                  "  await expect(page.getByRole('alert')).toContainText('Payment declined');\n" +
                  "});",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "This test looks complete. Why doesn't it protect anything?",
                option1: "test.skip means it never runs",
                option2: "The card number is wrong",
                option3: "It should check the page title instead",
                correct: "1",
                explanation: "A skipped test is reported as skipped, not failed, so the run still looks green. Agents sometimes skip a failing test to finish the job. Always ask why a test was skipped.",
              },
            },
          ],
        },
        {
          title: "Test 5 of 5: wrong password",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/login.spec.ts",
                language: "TypeScript",
                code:
                  "test('wrong password shows an error', async ({ page }) => {\n" +
                  "  await page.goto('/login');\n" +
                  "  await page.getByLabel('Email').fill('sam@example.com');\n" +
                  "  await page.getByLabel('Password').fill('not-the-password');\n" +
                  "  await page.getByRole('button', { name: 'Log in' }).click();\n" +
                  "  try {\n" +
                  "    await expect(page.getByRole('alert')).toHaveText('Wrong email or password');\n" +
                  "  } catch {\n" +
                  "    console.log('No error message shown');\n" +
                  "  }\n" +
                  "});",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "What's the flaw in this test?",
                option1: "It uses a made-up email address",
                option2: "The try and catch swallow the failed check, so the test always passes",
                option3: "It should log in with the right password",
                correct: "2",
                explanation: "If the error message is missing, the check fails, but catch catches it and only prints a line. The test still passes. A check should be allowed to fail the test.",
              },
            },
          ],
        },
        {
          title: "What you found",
          blocks: [
            {
              kind: "glossary",
              fields: {
                title: "Five flaws to look for in every agent-written test",
                terms:
                  "No check: the test clicks through but never uses expect.\n" +
                  "A check that can't fail: it checks something is visible instead of checking it's right.\n" +
                  "A made-up locator: a test id or name the page doesn't have.\n" +
                  "A skipped test: test.skip hides it from the run, so nobody notices.\n" +
                  "A swallowed failure: try and catch stop a failed check from failing the test.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Keep this list. In Chapter 4 you'll turn it into a checklist for your own reviewer agent, and in Chapter 5 you'll prove each test fails when its bug is switched on.",
              },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "An agent's test ends with await expect(page.locator('body')).toBeVisible(). What's wrong with it?",
          options: [
            "Nothing: it checks the page loaded",
            "It's a check that can't really fail, so it proves almost nothing",
            "body isn't a real locator",
            "It should use getByTestId",
          ],
          correct: 1,
          explanation: "The page body is visible on almost any page, even an error page. A useful check looks for the specific result the test is about.",
        },
        {
          prompt: "The run says: 38 passed, 2 skipped. The agent says \"all green\". What should Sam do about the 2 skipped tests?",
          options: [
            "Ignore them: skipped isn't failed",
            "Find out why they were skipped before trusting the run",
            "Delete them",
            "Run the suite again until they pass",
          ],
          correct: 1,
          explanation: "Skipped tests protect nothing. An agent may have skipped them because they were failing. Find the reason before you call the run green.",
        },
        {
          prompt: "An agent wrapped a check in try and catch. What does that do if the check fails?",
          options: [
            "The test fails with a clearer message",
            "The test is retried",
            "The failure is caught, so the test still passes",
            "Playwright skips the test",
          ],
          correct: 2,
          explanation: "catch stops the failure from reaching the test runner, so the test passes whatever happens. Remove it, and let the check fail the test.",
        },
      ],
    },
  ],
};
