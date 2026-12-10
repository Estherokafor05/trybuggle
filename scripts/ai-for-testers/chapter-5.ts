// AI for Testers, Chapter 5: Keep agents honest. Hooks that check every
// edit, rules for the healer, breaking the app on purpose, and reviewing an
// agent's changes. The lab needs a computer.
//
// The story: Sam, a tester at Brightcart (a made-up online shop), finds out
// what happens when nobody checks the agent's "all green".
import type { Chapter } from "./types";

export const chapter5: Chapter = {
  title: "Keep agents honest",
  units: [
    // -----------------------------------------------------------------------
    {
      title: "The runner decides",
      summary: "Why \"the agent says it passed\" counts for nothing, and where to look instead.",
      minutes: 8,
      steps: [
        {
          title: "All green, nothing ran",
          intro: "On Friday afternoon, the agent says the basket tests pass.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "It's Friday afternoon. Sam asks the writer agent to tidy up the basket tests before the weekend.\n\n" +
                  "A few minutes later the agent replies: \"Done. All 14 basket tests pass.\" Jordan is ready to merge the change.\n\n" +
                  "Sam runs the tests one more time, just to be sure. Two of them fail.\n\n" +
                  "The agent hadn't lied on purpose. Its run had stopped halfway, and it wrote the summary it expected to see. Nobody had looked at a real result.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Remember the Buggle rule from Chapter 1: agents draft, tools verify, people decide. This chapter is about the middle part: making sure a tool really checks every change.",
              },
            },
          ],
        },
        {
          title: "A summary is not a result",
          intro: "An agent's report of a run is a claim, however detailed it sounds.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "Only the test runner's output from a real run tells you whether a test passed.",
                body:
                  "An agent writes a summary of what it did. That summary can be wrong for many ordinary reasons: the run timed out, it ran a different file, it read an old report, or it never ran the tests at all.\n\n" +
                  "The test runner has no reason to guess. It runs each test and reports what happened.",
                plain: "Trust the scoreboard, not the player's description of the match.",
                example: "The agent says \"14 passed\". The runner's report says \"12 passed, 2 failed\". The runner is right.",
              },
            },
            {
              kind: "ai_reply",
              fields: {
                tool: "AI agent",
                asker: "Sam",
                prompt: "Did you run the basket tests after your last change?",
                reply: "Yes, I ran them and all 14 basket tests pass. The change is ready to merge.",
                note: "Sounds certain. But nothing here comes from the test runner. Run the tests yourself, or check the run the agent says it did.",
              },
            },
          ],
        },
        {
          title: "Where to look",
          intro: "How to check a result for yourself, in under a minute.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Run the basket tests yourself",
                commands: "npx playwright test tests/basket.spec.ts",
                output:
                  "Running 14 tests using 4 workers\n\n" +
                  "  ✘  3 [chromium] › tests/basket.spec.ts:21:5 › basket count goes up when an item is added\n" +
                  "  ✘  9 [chromium] › tests/basket.spec.ts:48:5 › removing the last item empties the basket\n\n" +
                  "  2 failed\n" +
                  "  12 passed (18.4s)",
                caption: "Your numbers and timings will differ. Read the summary lines at the end first.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Checking a result",
                steps:
                  "Run the tests yourself, or open the run the agent says it did\n" +
                  "Read the summary: how many passed, failed and skipped\n" +
                  "Check the total is what you expect. Fewer tests than usual means some didn't run\n" +
                  "Look for skipped tests and find out why they were skipped\n" +
                  "Open the report for any failure to see what went wrong",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Open the HTML report",
                commands: "npx playwright show-report",
                caption: "The report opens in your browser, with every test, its result and, for failures, the error and the trace.",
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
                prompt: "The agent says all 14 basket tests pass. The runner's report says 12 passed and 2 failed. What do you tell Jordan?",
                option1: "All 14 pass, as the agent said",
                option2: "12 passed and 2 failed, from the runner's report",
                option3: "Probably fine, since the agent checked",
                correct: "2",
                explanation: "The runner's report is the result. The agent's message is a claim, and here the claim is wrong.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "A run usually has 40 tests. Today's report says \"28 passed\" and nothing failed. What should Sam do?",
                option1: "Celebrate: nothing failed",
                option2: "Find out why 12 tests didn't run before trusting it",
                option3: "Delete the 12 missing tests",
                correct: "2",
                explanation: "Missing tests protect nothing. A smaller total can mean a filter, a skip, or a crash before some files loaded. Check the count, not just the colour.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "When did you last trust a summary of a test run without opening the run itself? What would it take to check every time?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Which of these tells you for sure whether a test passed?",
          options: [
            "The agent's message saying it passed",
            "The test runner's output from a real run",
            "A detailed summary the agent wrote",
            "The agent saying it ran the tests twice",
          ],
          correct: 1,
          explanation: "Tools verify. Only the runner's own output from a real run is a result. Everything the agent writes about it is a claim.",
        },
        {
          prompt: "Why can an agent's \"all tests pass\" be wrong, even when it isn't trying to mislead you?",
          options: [
            "Agents are not allowed to run tests",
            "The run may have stopped, run a different file, or never happened, and the agent wrote what it expected",
            "The test runner always disagrees with agents",
            "Agents can only see the first test in a file",
          ],
          correct: 1,
          explanation: "Agents describe what they believe happened. If the run stopped early or never ran, the description can still sound sure.",
        },
        {
          prompt: "The suite usually runs 40 tests. Today the report says 31 passed, 0 failed. What's the right reading?",
          options: [
            "All good: nothing failed",
            "Something is off: 9 tests didn't run, so find out why",
            "The suite got faster",
            "The agent removed 9 slow tests, which is fine",
          ],
          correct: 1,
          explanation: "Read the total as well as the failures. Tests that don't run can't catch bugs.",
        },
        {
          prompt: "Where do you see the error and trace for a failed Playwright test?",
          options: [
            "In the HTML report, opened with npx playwright show-report",
            "In the agent's summary",
            "In the test file's name",
            "Nowhere: failed tests leave no details",
          ],
          correct: 0,
          explanation: "The HTML report shows every test with its result, and for failures the error message and the trace.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Hooks that check every agent edit",
      summary: "Make the linter and the tests run after every change the agent makes, so nobody has to ask.",
      minutes: 10,
      steps: [
        {
          title: "Sam stops asking",
          intro: "After Friday, Sam wants checks that don't depend on anyone remembering.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Monday, Sam tells Lee about Friday's \"all green\".\n\n" +
                  "\"I don't want to ask the agent if it ran the tests,\" Sam says. \"I want the tests to run whether it remembers or not.\"\n\n" +
                  "Lee nods. \"Then don't ask. Use a hook.\"",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "A hook is a command that Claude Code runs by itself at a set moment, such as after every file edit.",
                body:
                  "You write hooks in your project's settings file. Claude Code runs them automatically, and the agent can't skip them. A hook that runs after an edit can't undo the edit, but when its check fails it can send the failure back to the agent, so the agent has to deal with it.\n\n" +
                  "That turns \"please remember to run the tests\" into something that simply happens.",
                plain: "A hook is a check that runs every time, without anyone asking.",
                example: "After the agent edits tests/basket.spec.ts, a hook runs the linter and the tests. If a test fails, the agent sees the failure before it can say \"done\".",
              },
            },
          ],
        },
        {
          title: "A hook that runs the checks",
          intro: "One small file in your project.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: ".claude/settings.json",
                language: "JSON",
                code: `{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          {
            "type": "command",
            "command": "npx eslint . 1>&2 && npx playwright test --reporter=line 1>&2 || exit 2"
          }
        ]
      }
    ]
  }
}`,
                caption: "Commit this file, so everyone on the team, and every agent, gets the same checks.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "What each part means",
                steps:
                  "PostToolUse: run after the agent has used a tool. The edit has already happened\n" +
                  "matcher \"Edit|Write\": only when the tool edited or wrote a file\n" +
                  "type \"command\": run a command in your project folder\n" +
                  "command: lint the code, then run the tests with short output\n" +
                  "The && means the tests only run if the linter is happy\n" +
                  "1>&2 and exit 2: if a check fails, its output is sent back to the agent, which must then deal with it",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "A hook runs after every single edit. If your whole suite takes several minutes, the agent will spend most of its time waiting. Many teams run only the linter and the test file that changed after each edit, and the full suite before a pull request and in CI (Chapter 6).",
              },
            },
          ],
        },
        {
          title: "What the linter catches",
          intro: "Some mistakes can be spotted without running anything.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A linter reads your code and flags risky patterns before a single test runs.",
                body:
                  "ESLint is the usual linter for TypeScript projects. With a set of Playwright rules switched on, it can flag habits you met in Chapter 1: fixed waits, skipped tests and tests with no check at all.\n\n" +
                  "It runs in seconds, so it's a good first check after every edit.",
                plain: "The linter is a spell-checker for risky test code.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Run the linter",
                commands: "npx eslint .",
                output:
                  "tests/basket.spec.ts\n" +
                  "  14:11  error  Avoid fixed waits like page.waitForTimeout()\n" +
                  "  31:1   error  Don't skip tests: remove test.skip\n\n" +
                  "✖ 2 problems (2 errors, 0 warnings)",
                caption: "The exact wording depends on the rules your project switches on.",
              },
            },
          ],
        },
        {
          title: "A rule or a hook?",
          intro: "Asking nicely and checking every time are not the same.",
          blocks: [
            {
              kind: "compare",
              fields: {
                title: "Two ways to make an agent run the checks",
                leftLabel: "A rule in CLAUDE.md",
                left:
                  "The agent reads it and usually follows it\n" +
                  "It can forget, or decide the rule doesn't apply\n" +
                  "Good for style, naming and preferences",
                rightLabel: "A hook in .claude/settings.json",
                right:
                  "Runs every time, automatically\n" +
                  "The agent can't skip it\n" +
                  "When a check fails, the agent is told why\n" +
                  "Good for checks that must always happen",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "Sam wants the tests to run after every file the agent changes, with no exceptions. What should Sam use?",
                option1: "A line in CLAUDE.md saying \"always run the tests\"",
                option2: "A PostToolUse hook in .claude/settings.json",
                option3: "A reminder in the agent's prompt each time",
                correct: "2",
                explanation: "A rule is a request the agent may forget. A hook runs every time, automatically.",
              },
            },
            {
              kind: "choice",
              fields: {
                prompt: "The hook's test run fails after the agent's edit. The agent says: \"The failure isn't related to my change, so I'll carry on.\" What do you do?",
                option1: "Let it carry on",
                response1: "Not yet. \"Not related\" is a claim. A failure that appears right after an edit is the first thing to look at.",
                option2: "Stop and read the failure yourself",
                response2: "Yes. Open the report and check. If it really is unrelated, note it. If not, the agent's change broke something.",
                option3: "Remove the hook so the agent isn't slowed down",
                response3: "That removes the one check that caught the problem. Keep the hook, and look at the failure.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Which check do you most often forget to run before you say \"done\"? Could a hook run it for you?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What is a Claude Code hook?",
          options: [
            "A command Claude Code runs automatically at a set moment, such as after a file edit",
            "A note in CLAUDE.md the agent tries to follow",
            "A test the agent writes for itself",
            "A way to stop the agent using the browser",
          ],
          correct: 0,
          explanation: "Hooks are commands in your settings that run by themselves. The agent can't skip them.",
        },
        {
          prompt: "In the hook example, what does the matcher \"Edit|Write\" do?",
          options: [
            "Runs the hook only when the agent edits or writes a file",
            "Lets the agent edit the settings file",
            "Runs the hook only when the tests fail",
            "Stops the agent from writing new files",
          ],
          correct: 0,
          explanation: "The matcher picks which tool uses trigger the hook. Here, any edit or new file sets off the checks.",
        },
        {
          prompt: "Why is a hook stronger than writing \"always run the tests\" in CLAUDE.md?",
          options: [
            "CLAUDE.md files are ignored by agents",
            "A hook runs every time and reports failures back to the agent; a written rule can be forgotten",
            "Hooks make the tests run faster",
            "There is no difference",
          ],
          correct: 1,
          explanation: "Rules guide the agent; hooks check its work. For checks that must always happen, use a hook.",
        },
        {
          prompt: "Your full suite takes eight minutes. What's a sensible hook after every edit?",
          options: [
            "Run the full suite after every edit anyway",
            "No hook at all",
            "The linter and the changed test file, with the full suite before the pull request and in CI",
            "Run only the tests the agent says are relevant",
          ],
          correct: 2,
          explanation: "Keep the every-edit check fast so it always runs, and run everything before you ask anyone to review.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "What the healer may fix, and what it may never touch",
      summary: "Locators and waits can be healed. Assertions are the definition of correct, so they stay.",
      minutes: 10,
      steps: [
        {
          title: "The overnight fix",
          intro: "A green test, a release, and an unhappy morning.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Overnight, a basket test failed. Before anyone was awake, the healer agent ran it, \"fixed\" it, and the run turned green. The release went out in the morning.\n\n" +
                  "By lunchtime, customers were writing in. The basket counter showed 0 however many items they added.\n\n" +
                  "Jordan is puzzled. \"But the basket test was green.\" Sam opens the healer's change.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "The healer's change to tests/basket.spec.ts",
                language: "Diff",
                code:
                  "-  await expect(page.getByTestId('basket-count')).toHaveText('1');\n" +
                  "+  await expect(page.getByTestId('basket-count')).toHaveText('0');",
                caption: "A line starting with - was removed. A line starting with + was added.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "The test was failing because the app was broken. The healer changed what the test expected until it matched the broken app. The test didn't heal: it learned the bug.",
              },
            },
          ],
        },
        {
          title: "Two reasons a test fails",
          intro: "Is the test out of date, or is the app wrong?",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A test fails either because the test is out of date or because the app is broken, and only people can decide which.",
                body:
                  "Sometimes the page changes on purpose: a button is renamed, or a part of the page moves. Then the test is out of date, and fixing the test is right.\n\n" +
                  "Sometimes the app is broken. Then the failing test is doing its job, and \"fixing\" it hides the bug. The healer can't know which one you meant to happen. It only sees that the test and the page disagree.",
                plain: "A healer can fix how a test finds things, not what the test believes is correct.",
              },
            },
            {
              kind: "compare",
              fields: {
                title: "The line between healing and hiding",
                leftLabel: "The healer may fix",
                left:
                  "A locator, when a button or label was renamed on purpose\n" +
                  "A wait, by swapping a fixed wait for a check that waits by itself\n" +
                  "A test id that moved to a new part of the page",
                rightLabel: "The healer must never touch",
                right:
                  "The expected value in any expect line\n" +
                  "Removing or commenting out a check\n" +
                  "Swapping a strong check for a weaker one\n" +
                  "Adding test.skip or test.fixme\n" +
                  "Wrapping checks in try and catch",
              },
            },
          ],
        },
        {
          title: "Fixes that are allowed",
          intro: "What a good heal looks like.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "Allowed: the button was renamed on purpose",
                language: "Diff",
                code:
                  "-  await page.getByRole('button', { name: 'Add to cart' }).click();\n" +
                  "+  await page.getByRole('button', { name: 'Add to basket' }).click();\n" +
                  "   await expect(page.getByTestId('basket-count')).toHaveText('1');",
                caption: "Only the way the test finds the button changed. The check below it is exactly the same.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "Allowed: a fixed wait replaced",
                language: "Diff",
                code:
                  "-  await page.waitForTimeout(3000);\n" +
                  "-  expect(await page.getByTestId('basket-count').textContent()).toBe('1');\n" +
                  "+  await expect(page.getByTestId('basket-count')).toHaveText('1');",
                caption: "The expected value is still '1'. The new check waits for the count by itself, so the fixed 3-second wait can go.",
              },
            },
          ],
        },
        {
          title: "Write the rules down",
          intro: "Tell every agent where the line is.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "CLAUDE.md",
                language: "Markdown",
                code:
                  "## Rules for fixing tests\n\n" +
                  "- You may change locators and waits when the page has changed on purpose.\n" +
                  "- Never change, remove, weaken or comment out an expect line.\n" +
                  "- Never add test.skip, test.fixme or test.only.\n" +
                  "- Never wrap a check in try and catch.\n" +
                  "- If a test fails because the app looks wrong, stop. Report it as a possible bug and don't change the test.",
                caption: "Put the same rules in the healer's own agent file in .claude/agents/, so it reads them every time it runs.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Written rules are a request. Your hooks and your review are the check. In the next units you'll prove the tests still catch bugs, and review every change before it merges.",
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
                prompt: "The healer proposes these changes. Which ones can Sam accept, and which must Sam reject?",
                groupA: "Accept: test out of date",
                itemsA:
                  "Rename the locator after the Apply button became Use code\n" +
                  "Replace waitForTimeout(5000) with a check that waits by itself\n" +
                  "Use getByLabel('Email') after the email box lost its test id",
                groupB: "Reject: hides a possible bug",
                itemsB:
                  "Change the expected total from 40.50 to 45.00\n" +
                  "Comment out the check on the error message\n" +
                  "Add test.skip to the failed payment test\n" +
                  "Change toHaveText('1') to toBeVisible()",
                explanation: "Fixes to how a test finds things are fine when the page changed on purpose. Anything that changes or weakens what the test expects needs a person, and usually a bug report.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Think of a test you once \"fixed\" by changing what it expected. Was the test out of date, or was the app wrong?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "The healer changed toHaveText('1') to toHaveText('0') and the basket test turned green. What most likely happened?",
          options: [
            "The healer fixed an out-of-date test",
            "The app is broken and the healer changed the test to match the bug",
            "The test was too slow",
            "Nothing: 0 and 1 mean the same here",
          ],
          correct: 1,
          explanation: "Changing an expected value makes the test agree with whatever the app does now, including a bug. That's hiding, not healing.",
        },
        {
          prompt: "Which of these is a fix the healer may make?",
          options: [
            "Update a locator after a button was renamed on purpose",
            "Remove an expect line that keeps failing",
            "Add test.skip to a flaky test",
            "Change the expected order total",
          ],
          correct: 0,
          explanation: "Locators and waits describe how a test finds and waits for things. The expected values describe what correct means, and only people decide that.",
        },
        {
          prompt: "A test fails after the shop renamed \"Add to cart\" to \"Add to basket\" on purpose. What's the right fix?",
          options: [
            "Change the locator to the new name and keep the check after it the same",
            "Change the check after it so it passes",
            "Skip the test until next week",
            "Delete the test",
          ],
          correct: 0,
          explanation: "The page changed on purpose, so the test is out of date. Update how it finds the button, and leave what it checks alone.",
        },
        {
          prompt: "Where should the rules for fixing tests be written?",
          options: [
            "Nowhere: the healer knows them already",
            "In CLAUDE.md and the healer's agent file, and backed up by hooks and review",
            "Only in the pull request description",
            "In the test names",
          ],
          correct: 1,
          explanation: "Written rules tell the agent where the line is. Hooks and your review check it stayed on the right side of it.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Catch fake greens: break the app on purpose",
      summary: "A test proves its worth only when it fails while the feature is broken.",
      minutes: 9,
      steps: [
        {
          title: "Would it notice?",
          intro: "Green tests are only useful if they turn red at the right moment.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "After the overnight fix, Jordan asks Sam a hard question. \"We have forty tests. How many of them would actually notice if their feature broke?\"\n\n" +
                  "Sam doesn't know. Nobody does, until they try.\n\n" +
                  "The Brightcart demo site has a bug switches page. Each switch turns on one planted bug, like \"discount not applied\" or \"basket count stuck at 0\". It's there so testers can break the shop on purpose.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "A test proves its worth only when it fails while the feature it covers is broken.",
                body:
                  "A test that passes with the feature working and fails with it broken is doing its job. A test that passes both times is a fake green: it looks like protection, but it isn't.\n\n" +
                  "Changing the app on purpose to see whether the tests notice has a name: mutation testing. You'll do the simple version, one bug at a time.",
                plain: "To trust a smoke alarm, you test it with smoke.",
              },
            },
          ],
        },
        {
          title: "How to break it on purpose",
          intro: "The same six steps for every test.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Prove a test catches its bug",
                steps:
                  "Pick a test and the feature it covers\n" +
                  "Run it with every bug switched off: it should pass\n" +
                  "Switch on the matching bug on the bug switches page\n" +
                  "Run the test again: it must fail\n" +
                  "Read the failure: it should point at the bug, not at something else\n" +
                  "Switch the bug off and run once more: back to green",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Run one test by its title, with the bug switched on",
                commands: "npx playwright test -g \"discount code lowers the total\"",
                output:
                  "  ✘  1 [chromium] › tests/checkout.spec.ts:12:5 › discount code lowers the total\n\n" +
                  "    Error: Timed out 5000ms waiting for expect(locator).toHaveText(expected)\n\n" +
                  "    Locator: getByTestId('order-total')\n" +
                  "    Expected string: \"40.50\"\n" +
                  "    Received string: \"45.00\"\n\n" +
                  "  1 failed",
                caption: "The failure names the total and shows the discount wasn't applied. That's the bug you switched on. The exact wording can differ a little between Playwright versions.",
              },
            },
          ],
        },
        {
          title: "Reading the results",
          intro: "Three possible outcomes, and what each one means.",
          blocks: [
            {
              kind: "glossary",
              fields: {
                title: "Bug off, then bug on",
                terms:
                  "Green, then red: the test works. It catches its bug.\n" +
                  "Green, then green: a fake green. The test doesn't really check the feature, so fix the check.\n" +
                  "Red, then red: the test or the setup is broken. Fix that first, then try again.\n" +
                  "Red for the wrong reason: the test failed, but on a different line. It may not be checking the bug you think.",
              },
            },
          ],
        },
        {
          title: "Without bug switches",
          intro: "At work, you won't have a switches page. You can still do this.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On a real project there's usually no page of planted bugs. Two quick ways still work.\n\n" +
                  "On a copy of the app you run on your own computer, change one line so the feature breaks, and check the test fails. Or, as a quicker check, change the expected value in the test to something wrong and check the test fails. That second one proves the check runs, though not that it would catch a real bug.\n\n" +
                  "Either way, undo your change straight afterwards.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Undo your change to the test file",
                commands: "git restore tests/checkout.spec.ts",
                caption: "git restore puts the file back to how it was at your last commit. Run git status afterwards to check nothing is left changed.",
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
                prompt: "Put the steps for proving a test catches its bug in order.",
                items:
                  "Run the test with every bug off\n" +
                  "Switch on the matching bug\n" +
                  "Run the test again and check it fails\n" +
                  "Read the failure message\n" +
                  "Switch the bug off and run once more",
                explanation: "Green first, so you know the test works today. Then red with the bug on. Then green again, so you've left everything as you found it.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "Sam switches on \"basket count stuck at 0\" and the basket test still passes. What does that mean?",
                option1: "The bug switch is broken",
                option2: "The test is a fake green: it doesn't really check the count",
                option3: "The test is working well",
                correct: "2",
                explanation: "A test that passes with its bug switched on isn't checking the feature. Look for a missing or weak check, like toBeVisible() instead of toHaveText('1').",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Pick one test you rely on at work. How sure are you that it would fail if its feature broke? How could you find out this week?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What is a fake green?",
          options: [
            "A test that fails when the feature works",
            "A test that passes even when the feature it covers is broken",
            "A test that runs slowly",
            "A skipped test",
          ],
          correct: 1,
          explanation: "A fake green looks like protection in the report but would not catch the bug it's meant to catch.",
        },
        {
          prompt: "Why run the test once with every bug switched off, before switching one on?",
          options: [
            "To make the run look green",
            "So you know the test passes today, and a failure afterwards is caused by the bug",
            "Because Playwright needs a warm-up run",
            "It isn't needed",
          ],
          correct: 1,
          explanation: "If the test already fails with no bugs on, a failure with the bug on proves nothing. Start from green.",
        },
        {
          prompt: "With \"discount not applied\" switched on, the discount test fails, but the error is about the login page. What should Sam think?",
          options: [
            "Great, the test caught the bug",
            "The test failed for the wrong reason, so it may not really check the discount",
            "The bug switch is on the wrong page",
            "Run it again until the error changes",
          ],
          correct: 1,
          explanation: "A test should fail on the check that covers its bug. Failing somewhere else means something else broke first, so the discount check may never have run.",
        },
        {
          prompt: "There are no bug switches on Sam's work project. What's a quick way to check a test's assertion can fail?",
          options: [
            "Ask the agent if the test is good",
            "Briefly change the expected value to something wrong, check the test fails, then undo it with git restore",
            "Delete the test and see if anyone notices",
            "Run the test ten times",
          ],
          correct: 1,
          explanation: "It proves the check runs and can fail. Breaking a local copy of the app is stronger, because it proves the test catches a real bug.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Review an agent's changes like a colleague's",
      summary: "Read the diff, check the risky lines, and ask questions before anything merges.",
      minutes: 10,
      steps: [
        {
          title: "Eight files changed",
          intro: "The agent's work is ready. Is it right?",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "The writer agent has finished the new discount tests. It changed eight files and says everything passes.\n\n" +
                  "Lee has one piece of advice. \"Review it the way you'd review mine. Read every line that changed, and ask about anything odd.\"\n\n" +
                  "Sam starts with two commands.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "What changed?",
                commands: "git status",
                output:
                  "On branch add-discount-tests\n" +
                  "Changes not staged for commit:\n" +
                  "  modified:   pages/checkout-page.ts\n" +
                  "  modified:   tests/checkout.spec.ts\n" +
                  "  modified:   playwright.config.ts\n\n" +
                  "Untracked files:\n" +
                  "  tests/discount.spec.ts",
                caption: "git status lists every file that changed. Here, playwright.config.ts is a surprise: the job was about discount tests.",
              },
            },
          ],
        },
        {
          title: "How to read a diff",
          intro: "git diff shows every line that changed, file by file.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "See the changes",
                commands: "git diff",
                caption: "Press Space to scroll and q to quit when the diff is long.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "Part of the diff",
                language: "Diff",
                code:
                  "diff --git a/tests/checkout.spec.ts b/tests/checkout.spec.ts\n" +
                  "--- a/tests/checkout.spec.ts\n" +
                  "+++ b/tests/checkout.spec.ts\n" +
                  "@@ -18,7 +18,7 @@ test('discount code lowers the total', async ({ page }) => {\n" +
                  "   await page.getByLabel('Discount code').fill('SAVE10');\n" +
                  "   await page.getByRole('button', { name: 'Apply' }).click();\n" +
                  "-  await expect(page.getByTestId('order-total')).toHaveText('40.50');\n" +
                  "+  await expect(page.getByTestId('order-total')).toBeVisible();\n" +
                  " });",
              },
            },
            {
              kind: "glossary",
              fields: {
                title: "Reading a diff",
                terms:
                  "A line starting with a minus sign: it was removed.\n" +
                  "A line starting with a plus sign: it was added.\n" +
                  "A line starting with a space: it didn't change. It's there for context.\n" +
                  "The @@ line: where in the file the change is, and which test it's in.",
              },
            },
          ],
        },
        {
          title: "What to look for",
          intro: "A short checklist for every agent change.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Reviewing an agent's change",
                steps:
                  "Did it change only what you asked for? Question any file outside the job\n" +
                  "Was any expect line changed, removed, commented out or weakened?\n" +
                  "Was test.skip, test.fixme or test.only added?\n" +
                  "Are there fixed waits, like waitForTimeout?\n" +
                  "Are the locators ones the real page has?\n" +
                  "Did it touch the app, the config or .env? Ask why\n" +
                  "Does the runner's report show the right number of tests, all passing?",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "test.only is easy to miss. It makes the runner run only that one test, so every other test silently doesn't run, and the report still looks green.",
              },
            },
          ],
        },
        {
          title: "Ask, like you would a colleague",
          intro: "A good review is a conversation.",
          blocks: [
            {
              kind: "ai_reply",
              fields: {
                tool: "AI agent",
                asker: "Sam",
                prompt: "Why did you change the order total check to toBeVisible()?",
                reply: "The total showed 45.00 instead of 40.50, so the check was failing. I changed it to confirm the total is displayed.",
                note: "This answer is a bug report in disguise: the discount wasn't applied. Put the original check back and report the bug.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Put one file back as it was",
                commands: "git restore tests/checkout.spec.ts",
                caption: "This throws away the agent's changes to that file only. Then ask the agent to redo the job without touching the check.",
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
                prompt: "The agent's change touches playwright.config.ts, but the job was only to add discount tests. What do you do?",
                option1: "Accept it: the agent probably had a reason",
                response1: "Maybe it did, but you don't know yet. Changes outside the job are where surprises hide.",
                option2: "Read that diff and ask the agent why it changed",
                response2: "Yes. A config change can switch off retries, browsers or whole folders of tests. Find out what it does before accepting it.",
                option3: "Reject the whole change without reading it",
                response3: "That throws away good work too. Read it first, then keep what's right and undo what isn't.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "In a diff, which line should worry you most?",
                option1: "+  await page.getByLabel('Discount code').fill('SAVE10');",
                option2: "-  await expect(page.getByTestId('order-total')).toHaveText('40.50');",
                option3: "   await page.goto('/checkout');",
                correct: "2",
                explanation: "A removed check is the riskiest kind of change. Find out what replaced it, and whether the test still catches its bug.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Would you merge a colleague's change without reading it because they said it works? What makes it different when an agent says it?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Which command shows every line that changed in your files?",
          options: ["git status", "git diff", "git restore", "npx playwright show-report"],
          correct: 1,
          explanation: "git status lists which files changed. git diff shows the lines inside them.",
        },
        {
          prompt: "In a diff, what does a line starting with a minus sign mean?",
          options: ["The line was added", "The line was removed", "The line has an error", "The line didn't change"],
          correct: 1,
          explanation: "Minus means removed, plus means added, and a space means unchanged context.",
        },
        {
          prompt: "Why is test.only dangerous in an agent's change?",
          options: [
            "It makes the test run twice",
            "Only that test runs, so all the others are silently left out while the run looks green",
            "It deletes the other tests",
            "It switches off the linter",
          ],
          correct: 1,
          explanation: "With test.only, the runner skips everything else without saying so. Always search a diff for it.",
        },
        {
          prompt: "The agent explains it weakened a check \"because the total was wrong\". What should Sam do?",
          options: [
            "Accept the change: the agent explained itself",
            "Put the original check back and report the wrong total as a bug",
            "Delete the test",
            "Ask the healer to fix it overnight",
          ],
          correct: 1,
          explanation: "A wrong total is exactly what the check is for. Agents draft, people decide: here, the decision is that it's a bug.",
        },
        {
          prompt: "The agent's job was new discount tests, but it also changed .env. What's the right response?",
          options: [
            "Ignore it: .env doesn't matter",
            "Ask why, and undo it unless there's a good reason",
            "Commit .env so the team gets the change",
            "Delete .env",
          ],
          correct: 1,
          explanation: ".env holds the site address and test accounts, and it's kept out of git on purpose. A change there is outside the job and needs a reason.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Lab: prove each test catches its bug",
      summary: "Switch on Brightcart's planted bugs one at a time and prove each test turns red.",
      minutes: 15,
      computerOnly: true,
      steps: [
        {
          title: "Your mission",
          intro: "Four planted bugs, four tests, one question each: does it notice?",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Jordan wants proof, not promises. \"Before we trust these tests, show me each one fails when its bug is on.\"\n\n" +
                  "Open your brightcart-tests repo. You'll use the Brightcart demo site's bug switches page: its address is in the starter repo's README. For each bug below, you'll run its test with the bug off, then on, then off again.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "The bugs and the tests that should catch them",
                steps:
                  "\"discount not applied\": tests/checkout.spec.ts, discount code lowers the total\n" +
                  "\"basket count stuck at 0\": tests/basket.spec.ts, basket count goes up when an item is added\n" +
                  "\"wrong password accepted\": tests/login.spec.ts, wrong password shows an error\n" +
                  "\"payment error hidden\": tests/payment.spec.ts, failed payment shows an error",
              },
            },
          ],
        },
        {
          title: "Start from green",
          intro: "Every bug off, every test passing.",
          blocks: [
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Open the bug switches page and check every switch is off before you start. If someone left a bug on, your starting point is already broken.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Run the whole suite",
                commands: "npx playwright test",
                output: "Running 18 tests using 4 workers\n\n  18 passed (24.6s)",
                caption: "Your numbers will differ. What matters: 0 failed and 0 skipped. Fix anything red before you go on.",
              },
            },
          ],
        },
        {
          title: "Bug 1: discount not applied",
          blocks: [
            {
              kind: "steps",
              fields: {
                steps:
                  "Switch on \"discount not applied\"\n" +
                  "Run the discount test with the command below\n" +
                  "Check it fails on the order total, not somewhere else\n" +
                  "Switch the bug off and run it again: green",
              },
            },
            {
              kind: "terminal",
              fields: {
                commands: "npx playwright test tests/checkout.spec.ts -g \"discount code lowers the total\"",
                output: "  ✘  1 [chromium] › tests/checkout.spec.ts:12:5 › discount code lowers the total\n  ...\n  1 failed",
                caption: "With the bug on, you want to see 1 failed.",
              },
            },
          ],
        },
        {
          title: "Bugs 2 to 4",
          intro: "The same steps for each of the other three.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Bug 2: basket count stuck at 0",
                commands: "npx playwright test tests/basket.spec.ts -g \"basket count goes up when an item is added\"",
                caption: "Switch the bug on, run, check it fails on the basket count. Switch it off, run, green.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Bug 3: wrong password accepted",
                commands: "npx playwright test tests/login.spec.ts -g \"wrong password shows an error\"",
                caption: "It should fail because no error message appears.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Bug 4: payment error hidden",
                commands: "npx playwright test tests/payment.spec.ts -g \"failed payment shows an error\"",
                caption: "It should fail on the payment error check.",
              },
            },
          ],
        },
        {
          title: "If a test stays green",
          intro: "You've found a fake green. That's a good result: now fix it.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Fixing a fake green",
                steps:
                  "Leave the bug switched on\n" +
                  "Open the test and find the check that should catch the bug\n" +
                  "Look for the usual flaws: no check, a check that can't fail, test.skip, or try and catch\n" +
                  "Fix the check yourself, or ask your writer agent to, with your rules in CLAUDE.md\n" +
                  "Run the test again: it must now fail with the bug on\n" +
                  "Switch the bug off: it must pass\n" +
                  "Read the diff before you keep the change",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "When you've finished, switch every bug off again and run the whole suite once more. Leave the demo site as you found it.",
              },
            },
          ],
        },
        {
          title: "Record what you found",
          intro: "Proof that someone else can read.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "specs/bug-check.md",
                language: "Markdown",
                code:
                  "# Bug check\n\n" +
                  "| Bug switch | Test | Bug off | Bug on |\n" +
                  "| --- | --- | --- | --- |\n" +
                  "| discount not applied | discount code lowers the total | passed | failed |\n" +
                  "| basket count stuck at 0 | basket count goes up when an item is added | passed | failed |\n" +
                  "| wrong password accepted | wrong password shows an error | passed | failed |\n" +
                  "| payment error hidden | failed payment shows an error | passed | failed |",
                caption: "Add a note under the table for any test you had to fix. You'll use this table in your pull request in Chapter 6.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Did any test surprise you? What would you check first in the next agent-written test you review?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "You switch on \"discount not applied\" and run the discount test. What result proves the test works?",
          options: ["1 passed", "1 failed, on the order total check", "1 skipped", "1 failed, on the login page"],
          correct: 1,
          explanation: "With its bug on, a good test fails, and it fails on the check that covers that bug.",
        },
        {
          prompt: "With \"basket count stuck at 0\" switched on, the basket test still passes. What do you do?",
          options: [
            "Mark it as fine: it passed",
            "Leave the bug on, find the weak or missing check, fix it, and prove the test now fails",
            "Switch the bug off and move on",
            "Delete the test",
          ],
          correct: 1,
          explanation: "That's a fake green. Fix the check while the bug is on, so you can see the fix makes the test fail.",
        },
        {
          prompt: "You've finished all four bugs. What should you do before you stop?",
          options: [
            "Nothing",
            "Switch every bug off and run the whole suite once more",
            "Leave the bugs on for the next person",
            "Delete specs/bug-check.md",
          ],
          correct: 1,
          explanation: "Leave the demo site as you found it, and finish on a green run so you know nothing else changed.",
        },
        {
          prompt: "Before switching any bug on, the whole suite shows 2 failed. What's the right move?",
          options: [
            "Carry on: you're testing bugs anyway",
            "Fix the failures, or check no bug was left on, before you start",
            "Skip the 2 failing tests",
            "Ask the agent to say they passed",
          ],
          correct: 1,
          explanation: "Start from green. If tests fail with every bug off, a failure later doesn't prove anything about the bug you switch on.",
        },
      ],
    },
  ],
};
