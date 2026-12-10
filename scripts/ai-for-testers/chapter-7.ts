// AI for Testers, Chapter 7: Capstone, from requirement to pull request.
// Sam takes one Brightcart requirement all the way to a merged pull request
// with their agent team, then learners do the same in their own repo.
//
// Units 1 to 5 are reading and decisions, and work on phones. The capstone
// itself needs a computer.
import type { Chapter } from "./types";

export const chapter7: Chapter = {
  title: "Capstone, from requirement to pull request",
  units: [
    // -----------------------------------------------------------------------
    {
      title: "Read the requirement and agree what \"done\" means",
      summary: "Turn one vague sentence into a requirement everyone agrees on, before any agent starts work.",
      minutes: 9,
      steps: [
        {
          title: "One sentence",
          intro: "Sam's last big job of the course starts with a very short ticket.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Jordan drops a new ticket into Sam's queue. It says one thing: \"Customers can apply a discount code at checkout.\"\n\n" +
                  "\"This one's yours, start to finish,\" Jordan says. \"Use the agent team. I want a pull request I can trust by the end of the week.\"\n\n" +
                  "Sam reads the sentence again. Which codes? What if the code has expired? Can a customer use two? What does the total look like afterwards?\n\n" +
                  "Sam could hand the sentence straight to the planner. But Sam knows what would happen: the agent would fill every gap with a guess, and the guesses would end up in the tests.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "This chapter follows Sam through the whole loop once more, from requirement to merge. Then, in the capstone, you do the same in your own repo.",
              },
            },
          ],
        },
        {
          title: "Find the gaps",
          intro: "Every vague requirement hides questions. Ask them before anyone writes a test.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "Before planning, list the questions the requirement doesn't answer, and get a person who owns it to answer them.",
                body:
                  "A planner agent is good at turning a clear requirement into test ideas. It is not good at knowing what your product owner meant. If the requirement is unclear, the plan will be confidently wrong.\n\n" +
                  "So Sam reads the ticket like a tester: what could go wrong, and what would a customer try?",
                plain: "Agents fill gaps with guesses. Your job is to close the gaps first.",
                example: "\"Can a customer use two codes at once?\" The ticket doesn't say. The answer changes which tests are right.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Sam's questions for the product owner",
                steps:
                  "Which codes are valid, and where do they come from?\n" +
                  "What happens with an expired code?\n" +
                  "Does upper or lower case matter?\n" +
                  "Can a customer use more than one code?\n" +
                  "How is the discount shown, and is it taken off before or after delivery?\n" +
                  "What message does the customer see for a code that doesn't work?",
              },
            },
          ],
        },
        {
          title: "Agree what \"done\" means",
          intro: "Write the answers down as acceptance criteria.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam takes the questions to the product owner, and they agree the answers in ten minutes. Sam writes them into the ticket as acceptance criteria: short statements that are either true or false when the feature is finished.\n\n" +
                  "Now \"done\" isn't a feeling. It's a list everyone can check.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "The ticket, after Sam's questions",
                language: "Markdown",
                code:
                  "## Customers can apply a discount code at checkout\n" +
                  "\n" +
                  "Acceptance criteria\n" +
                  "- A valid code (for example SAVE10) takes 10% off the basket total.\n" +
                  "- Codes are not case sensitive: save10 works too.\n" +
                  "- An expired code shows \"This code has expired\" and changes nothing.\n" +
                  "- An unknown code shows \"We don't recognise that code\" and changes nothing.\n" +
                  "- Only one code per order. A second code replaces the first.\n" +
                  "- The discount is taken off before delivery is added.\n" +
                  "- The new total and the discount are both shown on the checkout page.",
                caption: "Each line can be checked as true or false. That's what makes it testable.",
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
                prompt: "Which of these are clear acceptance criteria, and which are still too vague to test?",
                groupA: "Clear enough to test",
                itemsA:
                  "An expired code shows \"This code has expired\"\n" +
                  "Only one code can be used per order\n" +
                  "The discount is taken off before delivery is added",
                groupB: "Too vague to test",
                itemsB: "Discount codes should work well\nThe checkout should handle bad codes properly\nThe total should look right",
                explanation: "A clear criterion says exactly what should happen, so a test can pass or fail on it. \"Work well\" and \"properly\" leave the agent to guess.",
              },
            },
            {
              kind: "choice",
              fields: {
                prompt: "The product owner is away for a week, and the ticket still doesn't say whether two codes can be used. What do you do?",
                option1: "Let the planner decide, then move on",
                response1: "The planner would guess, and its guess would become a test. If it guesses wrong, the test is wrong and nobody notices.",
                option2: "Leave that case out of the plan for now, and write it down as an open question",
                response2: "Yes. Test what is agreed, and record the gap so it isn't forgotten. Your pull request description should mention it too.",
                option3: "Pick the answer you think is most likely and test that",
                response3: "Better than letting the agent guess, but still a guess. Write it down as an open question, and ask someone who owns the requirement.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Think of the last vague ticket you tested. Which question, asked early, would have saved the most time?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why does Sam ask questions about the requirement before running the planner?",
          options: [
            "The planner can't read tickets",
            "The planner would fill the gaps with guesses, and the guesses would end up in the tests",
            "Questions make the plan shorter",
            "Jordan asked for a meeting",
          ],
          correct: 1,
          explanation: "Agents don't say \"I don't know\". They guess. Closing the gaps first means the plan, and the tests, check what the team actually agreed.",
        },
        {
          prompt: "Which of these is a good acceptance criterion?",
          options: [
            "Discount codes work properly",
            "An unknown code shows \"We don't recognise that code\" and changes nothing",
            "The checkout feels quick",
            "Customers are happy with discounts",
          ],
          correct: 1,
          explanation: "It says exactly what should happen, so a test can check it and pass or fail. The others leave \"correct\" open to guessing.",
        },
        {
          prompt: "Who should decide whether a customer can use two discount codes on one order?",
          options: ["The planner agent", "Whoever writes the first test", "The person who owns the requirement, such as the product owner", "The CI pipeline"],
          correct: 2,
          explanation: "It's a product decision, not a testing one. People decide; the tests then check what was decided.",
        },
        {
          prompt: "A question can't be answered before the deadline. What's the honest thing to do?",
          options: [
            "Test your best guess and say nothing",
            "Leave it out of the plan, note it as an open question, and mention it in the pull request",
            "Delete the ticket",
            "Ask the agent to decide",
          ],
          correct: 1,
          explanation: "Gaps are fine if they are visible. A gap written in the pull request is a decision for the team; a hidden guess is a future bug.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Plan with the planner, then approve or correct the plan",
      summary: "Let the planner draft the test plan, then read it like a reviewer before a single test is written.",
      minutes: 10,
      steps: [
        {
          title: "Ask for a plan",
          intro: "With clear criteria, Sam hands the work to the planner.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam opens the brightcart-tests project, starts Claude Code and asks the planner agent for a test plan. Sam pastes in the acceptance criteria and asks it to save the plan in the specs folder.\n\n" +
                  "The planner opens the Brightcart demo site in a real browser, clicks through checkout, tries a few codes, and writes its plan.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Start Claude Code in your project",
                commands: "cd brightcart-tests\nclaude",
                caption: "Then ask the planner for a plan, and paste in your acceptance criteria. The planner saves its plan as a Markdown file in specs/.",
              },
            },
          ],
        },
        {
          title: "Read the plan",
          intro: "Here's what the planner wrote.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "specs/discount-code.md (the planner's first draft)",
                language: "Markdown",
                code:
                  "# Test plan: discount code at checkout\n" +
                  "\n" +
                  "## 1. Valid code\n" +
                  "1. Add a desk lamp (price 50) to the basket.\n" +
                  "2. Go to checkout and enter SAVE10.\n" +
                  "3. Click Apply.\n" +
                  "Expected: the total shows 45.\n" +
                  "\n" +
                  "## 2. Expired code\n" +
                  "1. Enter OLD20 at checkout and click Apply.\n" +
                  "Expected: an error message is shown.\n" +
                  "\n" +
                  "## 3. Two codes\n" +
                  "1. Apply SAVE10, then apply WELCOME5.\n" +
                  "Expected: both discounts are applied.\n" +
                  "\n" +
                  "## 4. Checkout loads quickly\n" +
                  "Expected: the page loads in under 1 second.",
                caption: "A plan that looks tidy. Read it against the acceptance criteria before you approve it.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Approving a plan means checking it against what was agreed, not just checking it looks complete.",
                body:
                  "Sam reads the plan line by line next to the acceptance criteria. Three problems stand out.\n\n" +
                  "Case 2 only expects \"an error message\". The criteria say exactly which message, and that nothing changes. Case 3 contradicts the criteria: only one code per order. Case 4 wasn't asked for at all. And two criteria are missing: lower-case codes, and the discount being taken off before delivery.",
                plain: "The planner wrote a confident plan. Some of it was guessed.",
              },
            },
          ],
        },
        {
          title: "Correct, then approve",
          intro: "A rejected plan goes back to the planner.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Sam's corrections",
                steps:
                  "Case 2: expect the exact message \"This code has expired\", and check the total doesn't change\n" +
                  "Case 3: a second code replaces the first; only one discount is applied\n" +
                  "Remove case 4: speed wasn't in the requirement\n" +
                  "Add: save10 in lower case works\n" +
                  "Add: the discount comes off before delivery is added\n" +
                  "Add: an unknown code shows \"We don't recognise that code\"",
              },
            },
            {
              kind: "text",
              fields: {
                body:
                  "Sam sends the corrections back to the planner and asks it to update specs/discount-code.md. Sam reads the new version, checks every acceptance criterion has a case, and only then writes \"Plan approved\" in the ticket.\n\n" +
                  "The approved plan is saved in the repo. Later, anyone can see exactly what was agreed and what was tested.",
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
                prompt: "The plan says: \"Expected: an error message is shown.\" What's wrong with that?",
                option1: "Nothing, an error message is the right result",
                option2: "It's too vague: any error would pass, even the wrong one, and it doesn't check the total stays the same",
                option3: "It should say the page reloads",
                correct: "2",
                explanation: "Vague expected results lead to weak checks. Say exactly which message, and what must not change.",
              },
            },
            {
              kind: "order",
              fields: {
                prompt: "Put Sam's planning steps in order.",
                items:
                  "Agree the acceptance criteria\nAsk the planner for a plan\nRead the plan against the criteria\nSend corrections back to the planner\nApprove the updated plan",
                explanation: "The plan is checked against what was agreed, corrected, and only then approved. No tests are written until it is.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "What would you look for first when reading a test plan someone else wrote? Would that change if an agent wrote it?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "The planner's plan has a case that says both discount codes are applied. The criteria say only one code per order. What should Sam do?",
          options: [
            "Approve it: the planner checked the site",
            "Correct the case so a second code replaces the first, and send the plan back",
            "Keep both cases to be safe",
            "Delete the plan and write tests by hand",
          ],
          correct: 1,
          explanation: "The agreed criteria decide what's correct. A rejected or corrected plan goes back to the planner, and Sam approves the new version.",
        },
        {
          prompt: "The plan includes a speed check that nobody asked for. What's the best move?",
          options: [
            "Keep it: more tests are always better",
            "Remove it from this plan, and raise it separately if speed matters",
            "Make it stricter",
            "Ask the agent whether it's needed",
          ],
          correct: 1,
          explanation: "Keep the plan to the requirement. Extra tests nobody agreed to make the pull request harder to review and can fail for unrelated reasons.",
        },
        {
          prompt: "Why is the approved plan saved in the repo as specs/discount-code.md?",
          options: [
            "The planner needs it to run",
            "So anyone can see what was agreed and what was tested, and the reviewer can check the tests against it",
            "Playwright won't run without it",
            "To make the repo bigger",
          ],
          correct: 1,
          explanation: "The plan is a record of the decision. Reviewers, and interviewers later, can check the tests against it.",
        },
        {
          prompt: "When is the plan ready to approve?",
          options: [
            "When it looks long and detailed",
            "When the planner says it's finished",
            "When every acceptance criterion has a case with an exact expected result, and nothing guessed is left in",
            "When the tests pass",
          ],
          correct: 2,
          explanation: "Approval is a person's decision, made against the agreed criteria. Tests don't exist yet at this point.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Write, run, review and fix",
      summary: "The writer drafts the tests, the runner decides, the reviewer checks, and you make sure every test can fail.",
      minutes: 12,
      steps: [
        {
          title: "From plan to tests",
          intro: "With the plan approved, the writer gets to work.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam asks the writer agent to turn specs/discount-code.md into tests. It opens each page through the browser, checks every locator against the live page, and writes tests/discount-code.spec.ts using the page objects already in the project.\n\n" +
                  "After every edit, the project's hook runs the tests. Sam doesn't have to take the agent's word for anything.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "tests/discount-code.spec.ts (one of the writer's tests)",
                language: "TypeScript",
                code:
                  "test('an expired code shows a message and changes nothing', async ({ checkout }) => {\n" +
                  "  await checkout.open();\n" +
                  "  const before = await checkout.total();\n" +
                  "  await checkout.applyCode('OLD20');\n" +
                  "  await expect(checkout.message).toHaveText('This code has expired');\n" +
                  "  expect(await checkout.total()).toBe(before);\n" +
                  "});",
                caption: "Two real checks: the exact message, and the total staying the same.",
              },
            },
          ],
        },
        {
          title: "Run it, and let the runner decide",
          intro: "Only a real run counts.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Run the tests and open the report",
                commands: "npx playwright test tests/discount-code.spec.ts\nnpx playwright show-report",
                output: "Running 7 tests using 4 workers\n  6 passed\n  1 failed\n    tests/discount-code.spec.ts › lower-case code works",
                caption: "One test fails. Before anyone fixes anything, find out why.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "A failing test is information: either the test is wrong, or the app is.",
                body:
                  "Sam opens the trace. The test types save10 and clicks Apply, and the site says \"We don't recognise that code\". The test is right: the acceptance criteria say codes aren't case sensitive. This is a real bug in Brightcart.\n\n" +
                  "The healer offers to \"fix\" it. Sam says no. A healer may fix locators and waits, never assertions. Sam reports the bug to Lee instead, and marks the test as a known failure in the pull request description.",
                plain: "When the app is wrong, the test is doing its job. Don't change the test to hide it.",
              },
            },
          ],
        },
        {
          title: "Review, then prove every test can fail",
          intro: "Green isn't the finish line. A test you haven't seen fail isn't proven.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam runs the reviewer agent over the new file. It checks the team's checklist: real assertions, no fixed waits, no skipped tests, stable locators. It flags one test that checks the total is visible instead of checking its value. The writer fixes it, and the hook runs the tests again.\n\n" +
                  "Then Sam opens the bug switches page on the Brightcart demo site. One at a time, Sam switches on \"discount not applied\", \"expired code accepted\" and \"discount applied twice\", and runs the tests each time.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Sam's fail check",
                steps:
                  "Switch on one planted bug on the bug switches page\n" +
                  "Run the discount code tests\n" +
                  "Check that at least one test fails, and that it's the test you expected\n" +
                  "Switch the bug off again and check everything passes\n" +
                  "Repeat for every bug switch that touches discount codes",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "If a planted bug is switched on and every test still passes, you have a gap. Either a test is missing, or one of your tests isn't really checking anything.",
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
                prompt: "The lower-case code test fails because the site rejects save10. The healer suggests changing the test to use SAVE10 instead. What do you do?",
                option1: "Accept it: the run turns green",
                response1: "That hides a real bug. The criteria say codes aren't case sensitive, so the test is right and the app is wrong.",
                option2: "Keep the test, report the bug, and say so in the pull request",
                response2: "Yes. The test caught exactly what it should. Report it, and make the failure visible to the team.",
                option3: "Delete the test",
                response3: "Then nobody would know the bug exists. The test is doing its job.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "Sam switches on \"discount applied twice\" and every test still passes. What does that tell Sam?",
                option1: "The bug switch is broken",
                option2: "There's a gap: no test checks that only one discount is applied",
                option3: "The tests are excellent",
                correct: "2",
                explanation: "A planted bug that no test catches means a missing or weak test. Add or fix one, then check again.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "When did you last see a test fail on purpose? How sure are you that your current tests would catch the bugs they're named after?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "A new test fails. What should Sam do first?",
          options: [
            "Ask the healer to make it pass",
            "Find out whether the test is wrong or the app is wrong, using the trace",
            "Delete it",
            "Re-run it until it passes",
          ],
          correct: 1,
          explanation: "A failure is information. The trace shows what happened, so Sam can tell a wrong test from a real bug.",
        },
        {
          prompt: "Which change is the healer allowed to make?",
          options: [
            "Changing the expected total so the test passes",
            "Updating a locator after a button's label changed",
            "Removing an expect line that keeps failing",
            "Adding test.skip to a flaky test",
          ],
          correct: 1,
          explanation: "Healers may fix locators and waits. Assertions, skipped tests and expected values are decisions for a person.",
        },
        {
          prompt: "Why does Sam switch on each planted bug and run the tests?",
          options: [
            "To make the run slower",
            "To prove each test fails when the feature it checks is broken",
            "To test the bug switches page",
            "Because the reviewer asked for it",
          ],
          correct: 1,
          explanation: "A test that never fails proves nothing. Seeing it fail on a real bug is the strongest evidence it works.",
        },
        {
          prompt: "The reviewer agent says all the tests look fine. Is Sam's review finished?",
          options: [
            "Yes, the reviewer checked them",
            "No: Sam still reads the changes and runs the fail check, because people decide",
            "Yes, if the run is green",
            "No, Sam should ask a second agent",
          ],
          correct: 1,
          explanation: "The reviewer agent is a helpful draft of a review. The decision, and the proof that tests can fail, stay with Sam.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Open the pull request and record a short walkthrough",
      summary: "Write a pull request a reviewer can trust, and explain in three minutes what the agents did and what you checked.",
      minutes: 10,
      steps: [
        {
          title: "Ready to share",
          intro: "The tests are written, reviewed and proven. Now Sam has to convince a reviewer.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam's tests are ready. But Jordan won't merge anything on Sam's word, any more than Sam would merge on the agent's word. The pull request has to show its own evidence.\n\n" +
                  "Sam creates a branch, commits the plan and the tests, and pushes.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Branch, commit and push",
                commands:
                  "git checkout -b discount-code-tests\ngit add specs/discount-code.md tests/discount-code.spec.ts\ngit commit -m \"Add discount code tests from the approved plan\"\ngit push -u origin discount-code-tests",
                caption: "Then open the pull request on GitHub. The CI pipeline runs the tests on it automatically.",
              },
            },
          ],
        },
        {
          title: "A description a reviewer can trust",
          intro: "Say what's covered, what isn't, and what the agents got wrong.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "Sam's pull request description",
                language: "Markdown",
                code:
                  "## Discount code tests\n" +
                  "\n" +
                  "Tests for \"Customers can apply a discount code at checkout\",\n" +
                  "from the approved plan in specs/discount-code.md.\n" +
                  "\n" +
                  "### Covered\n" +
                  "- Valid code, lower-case code, expired code, unknown code\n" +
                  "- A second code replaces the first\n" +
                  "- Discount taken off before delivery\n" +
                  "\n" +
                  "### Proof\n" +
                  "- CI run is green, except the known failure below\n" +
                  "- Each test fails with its planted bug switched on:\n" +
                  "  discount not applied, expired code accepted, discount applied twice\n" +
                  "\n" +
                  "### Known failure\n" +
                  "- \"lower-case code works\" fails: the site rejects save10.\n" +
                  "  This is a real bug, reported to Lee. The test is correct.\n" +
                  "\n" +
                  "### Not covered (open questions)\n" +
                  "- Codes with a minimum basket total: not in the requirement yet\n" +
                  "\n" +
                  "### What the agents got wrong\n" +
                  "- The planner allowed two codes per order; corrected to one\n" +
                  "- The healer tried to change the lower-case test to pass; rejected\n" +
                  "- The writer checked the total was visible, not its value; fixed after review",
                caption: "Honest about gaps and agent mistakes. That honesty is what makes the rest believable.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "A good pull request description lets the reviewer check your work without having to redo it.",
                body: "It links the plan, lists what's covered and what isn't, points to the evidence, and owns up to what the agents got wrong. A reviewer who sees you caught the agents' mistakes trusts the rest more, not less.",
                plain: "Show your working, including the mistakes you caught.",
              },
            },
          ],
        },
        {
          title: "Record a short walkthrough",
          intro: "Three minutes, on screen, in your own words.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "A three-minute walkthrough",
                steps:
                  "The requirement, and the questions you asked about it (30 seconds)\n" +
                  "The approved plan, and what you corrected in the planner's draft (30 seconds)\n" +
                  "The tests, and one test failing with its planted bug switched on (1 minute)\n" +
                  "What the agents got wrong and what you changed by hand (30 seconds)\n" +
                  "The pull request, the CI run and what's still open (30 seconds)",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "No time to record? A written summary works too: the same five points, a few sentences each. Never show real customer data or passwords on screen.",
              },
            },
            {
              kind: "text",
              fields: {
                body:
                  "Jordan reads the description, watches Sam's walkthrough and opens the CI run. Lee confirms the lower-case bug and fixes it the next day. Jordan approves the pull request, and it's merged.\n\n" +
                  "\"Show the rest of the team how you did this on Monday,\" Jordan says. \"This is how we work with agents from now on.\"",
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
                prompt: "Which of these belong in Sam's pull request description?",
                groupA: "Belongs in it",
                itemsA: "What the tests cover\nWhat isn't covered yet, and why\nWhat the agents got wrong\nProof that each test fails with its bug switched on",
                groupB: "Leave it out",
                itemsB: "\"The agent says it's all fine\"\nThe full chat with the agent\nA test account's password",
                explanation: "A reviewer needs coverage, gaps and evidence. The agent's opinion and the full chat aren't evidence, and secrets never go in a pull request.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Would you feel comfortable listing what an agent got wrong in your own pull request? Why might it make reviewers trust you more?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why does Sam's pull request description list what the agents got wrong?",
          options: [
            "To blame the agents",
            "It shows the reviewer Sam checked the agents' work, which makes the rest easier to trust",
            "GitHub requires it",
            "To make the description longer",
          ],
          correct: 1,
          explanation: "Owning up to the mistakes you caught is evidence of real review. Reviewers trust a description that shows its working.",
        },
        {
          prompt: "One test fails because of a real bug in the site. What belongs in the pull request?",
          options: [
            "Nothing: remove the test before opening it",
            "Change the test so the CI run is green",
            "Say which test fails, that it's a real bug, and that it's been reported",
            "Mark the test as skipped",
          ],
          correct: 2,
          explanation: "Make the failure visible and explained. Hiding it, skipping it or weakening the test would hide the bug.",
        },
        {
          prompt: "What's the best evidence to point to in a pull request?",
          options: [
            "The agent's summary of what it tested",
            "The CI run on the pull request, and proof each test fails with its planted bug",
            "How long the agent worked on it",
            "The number of tests",
          ],
          correct: 1,
          explanation: "Tools verify: the CI run and the fail check are results from real runs, not claims.",
        },
        {
          prompt: "Which of these should never appear in a walkthrough video?",
          options: ["The test plan", "A failing test with its bug switched on", "Real customer data or passwords", "The pull request description"],
          correct: 2,
          explanation: "Use test accounts and the demo site only. Real data and secrets never go on screen, in prompts or in pull requests.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Explain the project in an interview",
      summary: "Tell the story of your capstone honestly: what the agents did, what you checked, and what you'd do differently.",
      minutes: 9,
      steps: [
        {
          title: "The question everyone asks",
          intro: "A few weeks later, Sam is helping Jordan interview a new tester.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Jordan asks every candidate the same question: \"Tell me about a time you used AI in your testing.\"\n\n" +
                  "Most answers are vague. \"I used it to write tests, and it saved loads of time.\" Jordan's next question is always the same: \"How did you know the tests were any good?\"\n\n" +
                  "Afterwards, Sam realises the capstone is the perfect answer. It has a requirement, a plan, real tests, proof and a pull request anyone can open.",
              },
            },
          ],
        },
        {
          title: "Tell it as a story",
          intro: "Situation, what the agents did, what you checked, what you'd do differently.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A strong answer shows your judgement, not just the tools you used.",
                body:
                  "Interviewers already know agents can write tests. What they want to know is whether they can trust you with them. So the best story puts your checks at the centre: what you questioned, what you corrected, and how you proved the tests work.",
                plain: "The agents wrote it. Your story is about how you knew it was right.",
                example: "\"The planner allowed two discount codes per order. The requirement said one. I caught it before any tests were written.\"",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Your capstone story in four parts",
                steps:
                  "Situation: the requirement, and the questions it didn't answer\n" +
                  "What the agents did: planned, wrote and reviewed the tests, with you approving each stage\n" +
                  "What you checked: the plan against the criteria, every change, and each test failing with its planted bug\n" +
                  "What you'd do differently: one honest lesson, like asking the product owner sooner",
              },
            },
          ],
        },
        {
          title: "Questions you might be asked",
          intro: "Practise these out loud with your own repo open.",
          blocks: [
            {
              kind: "glossary",
              fields: {
                title: "Interview questions, and what they're really asking",
                terms:
                  "How did you know the tests were any good?: can you prove a test fails when the feature breaks?\n" +
                  "What did the agent get wrong?: do you actually review its work?\n" +
                  "What would you never let an agent do?: do you know where the risks are?\n" +
                  "How would you use this in our team?: can you explain the loop to people who've never seen it?\n" +
                  "What isn't covered?: are you honest about gaps?",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Be honest about what you did and what the agents did. Saying \"the agent wrote the first draft and I corrected these three things\" is far stronger than pretending you wrote it all, and far stronger than letting the agent take all the credit.",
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
                prompt: "The interviewer asks: \"How did you know your tests were any good?\" Which answer do you give?",
                option1: "\"The agent checked them and said they were fine.\"",
                response1: "That's the agent's claim, not evidence. An interviewer will hear that you didn't check.",
                option2: "\"The run was green.\"",
                response2: "A green run only means nothing failed. A test with no checks is green too.",
                option3: "\"I switched on each planted bug and saw the right test fail, then reviewed every change before merging.\"",
                response3: "Yes. That's evidence, and it shows your judgement. Offer to show the CI run or the plan in your repo.",
              },
            },
            {
              kind: "order",
              fields: {
                prompt: "Put your capstone story in a good order for an interview.",
                items: "The requirement and its gaps\nWhat the agents did\nWhat you checked and corrected\nHow you proved the tests work\nWhat you'd do differently",
                explanation: "Start with the situation, put your checks at the centre, and finish with an honest lesson.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "What's the one mistake an agent made in your work that you're proudest of catching? How would you describe it in one sentence?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What do interviewers most want to hear when you talk about using agents for testing?",
          options: [
            "How many tests the agent wrote",
            "Which tools you've heard of",
            "How you checked the agents' work and proved the tests are good",
            "That you never use AI",
          ],
          correct: 2,
          explanation: "Anyone can say an agent wrote tests. Your judgement, and the evidence behind it, is what sets you apart.",
        },
        {
          prompt: "An interviewer asks what the agent got wrong. What's the best answer?",
          options: [
            "\"Nothing, it was perfect.\"",
            "A specific example, like the planner allowing two codes, and how you caught and corrected it",
            "\"I can't remember.\"",
            "\"I didn't look closely.\"",
          ],
          correct: 1,
          explanation: "A specific, honest example shows you really reviewed the work. \"Nothing\" usually means nobody checked.",
        },
        {
          prompt: "How should you describe who did what in your capstone?",
          options: [
            "Say you wrote everything yourself",
            "Say the agent did everything",
            "Be clear: the agents drafted, the tools verified, and you decided and corrected",
            "Avoid the question",
          ],
          correct: 2,
          explanation: "Agents draft, tools verify, people decide. Describing it that way is honest, and it's exactly the skill employers want.",
        },
        {
          prompt: "Why is a public repo with a pull request useful in an interview?",
          options: [
            "It proves you can use GitHub",
            "The interviewer can see the plan, the tests, the CI run and your pull request description for themselves",
            "Interviewers only read code",
            "It replaces the interview",
          ],
          correct: 1,
          explanation: "It turns your story into evidence anyone can check. Offer to walk through it.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Capstone: from requirement to pull request",
      summary: "Take one Brightcart requirement all the way to a pull request with your own agent team.",
      minutes: 20,
      computerOnly: true,
      steps: [
        {
          title: "Your brief",
          intro: "Now it's your turn to do what Sam did, in your own repo.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Your requirement: \"Customers can apply a discount code at checkout.\"\n\n" +
                  "Take it all the way to a pull request using your agent team: the planner, the writer and your reviewer. Work in your copy of the brightcart-tests repo, against the Brightcart demo site. The site's address is in the starter repo's README.\n\n" +
                  "This will take a few hours, not minutes. Take your time. When you're done, your repo becomes a portfolio piece you can show in any interview.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "The steps",
                steps:
                  "Write down the questions the requirement doesn't answer, and agree acceptance criteria (use Sam's as a guide)\n" +
                  "Ask the planner for a plan, correct it against your criteria, and save the approved plan as specs/discount-code.md\n" +
                  "Ask the writer to turn the plan into tests, with the hook running them after every edit\n" +
                  "Run your reviewer over the tests and fix what it finds\n" +
                  "Switch on each discount bug on the bug switches page and check a test fails each time\n" +
                  "Push a branch, open a pull request and check the CI run\n" +
                  "Write the pull request description and record or write your walkthrough",
              },
            },
          ],
        },
        {
          title: "What you'll have at the end",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Your capstone",
                steps:
                  "A public GitHub repo, made from the brightcart-tests template\n" +
                  "A pull request with a green CI run (or a known failure that's explained)\n" +
                  "The approved test plan, as specs/discount-code.md in the repo\n" +
                  "A short walkthrough: a 3-minute video link, or a written summary of what the agents did, what you changed by hand and why",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Before you push: run everything once more",
                commands: "npx playwright test\nnpx playwright show-report",
                caption: "Check the report yourself. Don't rely on the agent's summary of it.",
              },
            },
          ],
        },
        {
          title: "How it's marked",
          intro: "A capstone passes when all three are true.",
          blocks: [
            {
              kind: "compare",
              fields: {
                title: "Passes, and doesn't pass yet",
                leftLabel: "Passes",
                left:
                  "Every test in the pull request fails when its planted bug is switched on\n" +
                  "No assertion was removed or weakened by an agent without a written reason\n" +
                  "The pull request description explains coverage, gaps and what the agents got wrong",
                rightLabel: "Doesn't pass yet",
                right:
                  "A test still passes with its bug switched on\n" +
                  "An agent weakened a check to turn the run green, with no explanation\n" +
                  "The description only says \"added tests\", or hides a failing test",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Submitting your repo and pull request links in Buggle Learn is coming soon. Until then, finish your capstone, keep the links handy, and share your pull request in the forum's \"Show your PR\" topic for feedback.",
              },
            },
          ],
        },
        {
          title: "Before you submit",
          intro: "Check your own work the way a reviewer would.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Your self-check",
                steps:
                  "Every acceptance criterion has at least one test\n" +
                  "I've seen every test fail with its planted bug switched on\n" +
                  "I've read every line the agents changed, and no check was weakened without a written reason\n" +
                  "No test is skipped without a reason in the pull request\n" +
                  "The pull request description lists what's covered, what isn't and what the agents got wrong\n" +
                  "There are no passwords, keys or real customer data anywhere in the repo\n" +
                  "My walkthrough explains what I checked, not just what the agents did",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Look back at the forty green tests from Chapter 1. What would you do differently with them now?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Your CI run is green, but one test still passes when its planted bug is switched on. Does your capstone pass?",
          options: [
            "Yes: the run is green",
            "No: every test must fail when its planted bug is switched on",
            "Yes, if the agent says the test is fine",
            "Only if you delete that bug switch",
          ],
          correct: 1,
          explanation: "A test that passes with its bug switched on isn't checking anything. Fix or replace it, then check again.",
        },
        {
          prompt: "The writer changed toHaveText('45.00') to toBeVisible() to get a test passing. What does your capstone need?",
          options: [
            "Nothing: the run is green now",
            "Put the real check back, or write down why it was changed",
            "Mark the test as skipped",
            "Ask the reviewer agent to approve it",
          ],
          correct: 1,
          explanation: "No assertion may be removed or weakened without a written reason. Usually the right fix is to restore the check and find out why it failed.",
        },
        {
          prompt: "Your pull request description says only \"Added discount code tests.\" What's missing?",
          options: [
            "Nothing, short is best",
            "What's covered, what isn't, and what the agents got wrong",
            "The full chat with the agents",
            "A list of every file in the repo",
          ],
          correct: 1,
          explanation: "A reviewer needs coverage, gaps and the agents' mistakes to trust the work. That's one of the three pass criteria.",
        },
        {
          prompt: "Which of these is the most important thing to show in your walkthrough?",
          options: [
            "How fast the agents worked",
            "What you checked and changed, and a test failing with its planted bug",
            "Every prompt you typed",
            "Your screen settings",
          ],
          correct: 1,
          explanation: "Agents draft, tools verify, people decide. Your walkthrough should show the deciding: your checks and your evidence.",
        },
      ],
    },
  ],
};
