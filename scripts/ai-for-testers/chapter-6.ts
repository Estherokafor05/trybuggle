// AI for Testers, Chapter 6: CI and pull requests. The tests run on every
// pull request, the reports are kept, and nothing merges without a green run
// and a person's approval. Only the lab needs a computer.
import type { Chapter } from "./types";

const WORKFLOW =
  "name: Playwright tests\n" +
  "\n" +
  "on:\n" +
  "  push:\n" +
  "    branches: [main]\n" +
  "  pull_request:\n" +
  "    branches: [main]\n" +
  "\n" +
  "jobs:\n" +
  "  test:\n" +
  "    timeout-minutes: 60\n" +
  "    runs-on: ubuntu-latest\n" +
  "    steps:\n" +
  "      - uses: actions/checkout@v4\n" +
  "      - uses: actions/setup-node@v4\n" +
  "        with:\n" +
  "          node-version: lts/*\n" +
  "      - name: Install dependencies\n" +
  "        run: npm ci\n" +
  "      - name: Install Playwright browsers\n" +
  "        run: npx playwright install --with-deps\n" +
  "      - name: Run Playwright tests\n" +
  "        run: npx playwright test\n" +
  "        env:\n" +
  "          BASE_URL: ${{ secrets.BASE_URL }}\n" +
  "          TEST_USER_EMAIL: ${{ secrets.TEST_USER_EMAIL }}\n" +
  "          TEST_USER_PASSWORD: ${{ secrets.TEST_USER_PASSWORD }}\n" +
  "      - name: Keep the report and traces\n" +
  "        uses: actions/upload-artifact@v4\n" +
  "        if: ${{ !cancelled() }}\n" +
  "        with:\n" +
  "          name: playwright-report\n" +
  "          path: |\n" +
  "            playwright-report/\n" +
  "            test-results/\n" +
  "          retention-days: 30";

const PR_TEMPLATE =
  "## What changed\n" +
  "Adds tests for applying a discount code at checkout.\n" +
  "\n" +
  "## Coverage\n" +
  "- A valid code lowers the total\n" +
  "- An expired code shows an error and leaves the total alone\n" +
  "- A code typed in lower case still works\n" +
  "\n" +
  "## Gaps\n" +
  "- Two codes at once: not covered yet. The requirement doesn't say what should happen. Asked the product owner.\n" +
  "\n" +
  "## What the agents did\n" +
  "- Planner: drafted the test plan in specs/discount-code.md. I approved it after adding the lower-case case.\n" +
  "- Writer: wrote tests/discount-code.spec.ts from the approved plan.\n" +
  "- Reviewer: flagged a fixed wait in one test.\n" +
  "\n" +
  "## What I changed by hand, and why\n" +
  "- Removed the fixed wait the reviewer found.\n" +
  "- The writer had weakened the total check to toBeVisible(). I put back toHaveText, because the total must be right, not just on screen.\n" +
  "\n" +
  "## Proof\n" +
  "- CI run on this pull request: green\n" +
  "- Each test fails when its planted bug is switched on";

export const chapter6: Chapter = {
  title: "CI and pull requests",
  units: [
    // -----------------------------------------------------------------------
    {
      title: "A GitHub Actions workflow for Playwright",
      summary: "Make the tests run by themselves on every change, not just on your laptop.",
      minutes: 10,
      steps: [
        {
          title: "It passed on my machine",
          intro: "Checkout breaks, and every test was green.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Tuesday morning, customers can't finish an order at Brightcart. The Pay button does nothing.\n\n" +
                  "Sam is confused. The checkout tests all passed on Sam's laptop on Monday.\n\n" +
                  "Then Sam sees why. On Monday evening, Lee merged a small change to the payment page. Nobody ran the tests after that. Sam's tests passed on the old code, and they never saw Lee's change.\n\n" +
                  "Jordan sighs. \"The tests were fine. We just didn't run them at the right moment.\"",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Tests only protect you when they run on every change, before it's merged. In this chapter you'll make that happen by itself, so nobody has to remember.",
              },
            },
          ],
        },
        {
          title: "What CI means",
          intro: "A robot that runs your tests every time someone changes the code.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "CI runs your tests automatically on every change, on a clean computer, before anything is merged.",
                body:
                  "CI stands for continuous integration. Every time someone pushes code or opens a pull request, a fresh computer in the cloud downloads the project, installs everything and runs the tests.\n\n" +
                  "Because the computer is fresh each time, \"it works on my machine\" stops being an excuse. If the tests pass there, they pass for everyone.",
                plain: "CI is a test run that nobody can forget to do.",
                example: "If CI had been set up at Brightcart, Lee's change would have started a test run. The checkout tests would have failed before the change was merged.",
              },
            },
            {
              kind: "glossary",
              fields: {
                title: "Words you'll meet",
                terms:
                  "GitHub Actions: GitHub's own CI service. It's free for public repos.\n" +
                  "Workflow: a file that tells GitHub Actions what to run and when.\n" +
                  "Job: one set of steps that runs on one fresh computer.\n" +
                  "Step: a single command in a job, like installing or running the tests.\n" +
                  "Secret: a password or address kept safely on GitHub, not written in the code.",
              },
            },
          ],
        },
        {
          title: "The workflow file",
          intro: "One file, saved in your repo, does all of this.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: ".github/workflows/playwright.yml",
                language: "YAML",
                code: WORKFLOW,
                caption: "The whole workflow. GitHub finds it because it sits in .github/workflows.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "What it says, in plain words",
                steps:
                  "on: run it when someone pushes to main, or opens or updates a pull request into main\n" +
                  "runs-on: use a fresh Linux computer from GitHub\n" +
                  "checkout and setup-node: download the repo and install Node\n" +
                  "npm ci: install the exact packages listed in package-lock.json\n" +
                  "playwright install --with-deps: install the browsers and what they need\n" +
                  "playwright test: run the tests, with the site address and test account from GitHub secrets\n" +
                  "upload-artifact: keep the report and traces, even when tests fail",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Never write the test account's password, or any real password, in the workflow file. The file is part of your repo, and anyone who can see the repo can read it. Keep them in GitHub secrets, and read them with ${{ secrets.NAME }}.",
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
                prompt: "Lee opens a pull request that changes the payment page. With this workflow in the repo, what happens?",
                option1: "Nothing, until someone runs the tests by hand",
                option2: "GitHub Actions runs the Playwright tests on a fresh computer",
                option3: "The change is merged straight away",
                correct: "2",
                explanation: "The workflow runs on every pull request into main. The tests run on Lee's change before anyone merges it.",
              },
            },
            {
              kind: "order",
              fields: {
                prompt: "Put the workflow's steps in the order they run.",
                items: "Download the repo\nInstall Node\nInstall the packages with npm ci\nInstall the browsers\nRun the tests\nKeep the report",
                explanation: "Each step needs the one before it: you can't run tests before the browsers are installed, or keep a report before the tests have run.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "In your team today, when do the tests run? Who has to remember to run them, and what happens when they forget?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why did Sam's checkout tests miss Lee's bug?",
          options: [
            "The tests were badly written",
            "They ran before Lee's change, and nobody ran them after it",
            "Playwright can't test payment pages",
            "Lee's change was too small to test",
          ],
          correct: 1,
          explanation: "The tests were fine. They just didn't run on Lee's change. CI fixes that by running them on every change automatically.",
        },
        {
          prompt: "What's the main benefit of running tests on a fresh computer in CI, rather than on your own laptop?",
          options: [
            "It's faster than any laptop",
            "It proves the tests pass from a clean start, not just with whatever is on your machine",
            "It lets you skip writing tests",
            "It means you don't need a test account",
          ],
          correct: 1,
          explanation: "A fresh computer has nothing left over from earlier work. If the tests pass there, they pass because the code works.",
        },
        {
          prompt: "Where should the test account's password go?",
          options: [
            "In the workflow file, so CI can read it",
            "In a code comment next to the login test",
            "In a GitHub repository secret, read with ${{ secrets.NAME }}",
            "In the pull request description",
          ],
          correct: 2,
          explanation: "Anything in the repo can be read by anyone who sees the repo. Secrets are stored safely by GitHub and only given to the workflow when it runs.",
        },
        {
          prompt: "How does CI fit the Buggle rule: agents draft, tools verify, people decide?",
          options: [
            "CI is a tool that verifies: it gives a real test result on every change",
            "CI replaces the people who decide",
            "CI is an agent that drafts tests",
            "CI has nothing to do with the rule",
          ],
          correct: 0,
          explanation: "CI is \"tools verify\" made automatic. It runs the real tests, so nobody has to take anyone's word, or an agent's word, that they pass.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Keep reports and traces from every run",
      summary: "When a test fails in CI, have everything you need to see why, without running it again.",
      minutes: 9,
      steps: [
        {
          title: "Failed, but why?",
          intro: "A red run with nothing to look at.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "CI is running now. On Wednesday, a pull request turns red: one checkout test failed.\n\n" +
                  "Sam runs the same test on their laptop. It passes.\n\n" +
                  "So what went wrong in CI? The fresh computer is gone the moment the run ends. Unless the run kept its report, Sam has only one line of log to go on.",
              },
            },
          ],
        },
        {
          title: "Reports, traces and artifacts",
          intro: "What to keep from every run.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "An artifact is a file a CI run saves before its computer is thrown away, like the test report and traces.",
                body:
                  "Playwright's HTML report shows every test, what passed and what failed, with the error for each failure.\n\n" +
                  "A trace goes further. It records the test step by step: each action, what the page looked like, the network calls and the console. You can replay a failed test from start to finish, as if you'd been watching.\n\n" +
                  "The last step of the workflow uploads both folders as an artifact, so you can download them from the run's page on GitHub.",
                plain: "A trace is a recording of the test you can rewind.",
                example: "In the trace of Wednesday's failure, Sam sees the Pay button was still greyed out when the test clicked it. The page was slower in CI than on Sam's laptop.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "playwright.config.ts (part)",
                language: "TypeScript",
                code:
                  "export default defineConfig({\n" +
                  "  retries: process.env.CI ? 2 : 0,\n" +
                  "  reporter: 'html',\n" +
                  "  use: {\n" +
                  "    baseURL: process.env.BASE_URL,\n" +
                  "    trace: 'on-first-retry',\n" +
                  "  },\n" +
                  "});",
                caption: "In CI, a failed test is tried again, and the retry is recorded as a trace.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "The upload step has if: ${{ !cancelled() }}. Without it, the step is skipped when a test fails, which is exactly when you need the report most.",
              },
            },
          ],
        },
        {
          title: "Opening a trace",
          intro: "From the GitHub run to the replay.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Find out why a CI test failed",
                steps:
                  "Open the pull request and click the failed check\n" +
                  "On the run's summary page, download the playwright-report artifact and unzip it\n" +
                  "Open index.html in playwright-report to see which test failed and its error\n" +
                  "For the trace, find trace.zip in the test-results folder\n" +
                  "Open it with the command below, or drop it on trace.playwright.dev",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Replay a trace on your computer",
                commands: "npx playwright show-trace test-results/checkout-pay-retry1/trace.zip",
                caption: "Your folder name will be different: it's named after the test that failed.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "A test that fails, then passes on retry, is flaky. CI marks it as flaky in the report. Don't ignore it: it often means a real timing problem, like Wednesday's slow Pay button.",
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
                prompt: "Which of these can tell Sam why a CI test failed, and which can't?",
                groupA: "Shows why it failed",
                itemsA: "The trace of the failed test\nThe HTML report with the error\nA screenshot taken when it failed",
                groupB: "Doesn't show why",
                itemsB: "The red cross on the pull request\nThe agent saying \"probably a timing issue\"\nRunning it again on Sam's laptop, where it passes",
                explanation: "The red cross only says that it failed. A guess, even a good one, isn't evidence. The report and the trace show what actually happened in that run.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Think of the last test failure you investigated. How long did you spend trying to make it happen again? What would a trace have saved you?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why does the workflow upload the report as an artifact?",
          options: [
            "To make the tests run faster",
            "Because the CI computer is thrown away when the run ends, and the report would be lost",
            "So the agent can read it",
            "Because GitHub requires it",
          ],
          correct: 1,
          explanation: "Everything on the CI computer disappears after the run. Artifacts are the files you choose to keep.",
        },
        {
          prompt: "What does if: ${{ !cancelled() }} on the upload step do?",
          options: [
            "Uploads the report only when every test passes",
            "Uploads the report even when tests fail, unless the run was cancelled",
            "Cancels the run if the upload fails",
            "Skips the upload on pull requests",
          ],
          correct: 1,
          explanation: "Without it, a failed step stops the steps after it. The report would be missing exactly when you need it.",
        },
        {
          prompt: "A test fails in CI but passes on Sam's laptop. What should Sam look at first?",
          options: [
            "The trace from the CI run",
            "The test name",
            "Sam's laptop settings",
            "Nothing: it passes locally, so it's fine",
          ],
          correct: 0,
          explanation: "The trace shows what happened in that run, on that computer. Passing locally doesn't prove the CI failure was wrong.",
        },
        {
          prompt: "A test failed, then passed on retry. The report marks it as flaky. What should the team do?",
          options: [
            "Nothing, because it passed in the end",
            "Turn off retries so it always fails",
            "Look at the trace and fix the cause, such as a timing problem",
            "Delete the test",
          ],
          correct: 2,
          explanation: "Flaky tests usually point to something real: a slow page, a race between two actions, or shared test data. Retries buy time to fix it, not a reason to ignore it.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Branch rules: tests must pass and a person must approve",
      summary: "Turn \"please run the tests and get a review\" into rules GitHub enforces for you.",
      minutes: 8,
      steps: [
        {
          title: "Red, and merged anyway",
          intro: "CI only helps if someone listens to it.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Thursday, Lee is in a hurry. The pull request's check is red, but Lee is sure it's \"just a flaky test\". The Merge button still works, so Lee clicks it.\n\n" +
                  "It wasn't flaky. The order total was wrong for every customer using a discount code.\n\n" +
                  "Jordan doesn't blame Lee. \"If the button works, people will use it. Let's make the rules part of the repo.\"",
              },
            },
          ],
        },
        {
          title: "What branch rules do",
          intro: "GitHub can refuse to merge until the rules are met.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "Branch rules make GitHub refuse to merge into main until the tests pass and a person has approved.",
                body:
                  "A branch is a separate line of work. People make changes on their own branch, then open a pull request: a request to merge those changes into main.\n\n" +
                  "Branch rules protect main. With them on, nobody can push straight to main, the CI check must be green, and at least one other person must approve the pull request. The Merge button stays grey until all three are true.",
                plain: "The rules turn \"you should\" into \"you can't until\".",
                example: "With branch rules on, Lee's red pull request on Thursday couldn't have been merged at all.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Rules to switch on for main",
                steps:
                  "Require a pull request before merging, so nobody changes main directly\n" +
                  "Require at least one approval from someone other than the author\n" +
                  "Require status checks to pass, and choose the Playwright test job\n" +
                  "Require branches to be up to date before merging, so the tests run on the latest code",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "You'll find these in your repo's Settings, under Branches or Rules. A check only appears in the list once it has run at least once, so push your workflow first.",
              },
            },
          ],
        },
        {
          title: "Agents and branch rules",
          intro: "The rules apply to agents too.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "Branch rules are where \"people decide\" stops being a promise and becomes a lock.",
                body:
                  "An agent can write tests, push a branch and even open a pull request. With branch rules on, it still can't merge on its own. The tests must pass in CI, and a person must approve.\n\n" +
                  "That's the Buggle rule, built into the repo: agents draft, tools verify, people decide.",
                plain: "The agent can knock, but only a person can open the door.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Approving isn't a formality. If you approve without reading the changes, the rule protects nothing. You'll learn what to look for in the next unit.",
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
                prompt: "Branch rules are on. The agent opens a pull request with new checkout tests. CI is green. What happens next?",
                option1: "It merges automatically, because CI is green",
                response1: "Not with these rules. A green run is needed, but so is a person's approval.",
                option2: "Sam reads the changes, then approves or asks for changes",
                response2: "Yes. The tools have verified the tests pass. Now a person decides whether they're good enough to keep.",
                option3: "The agent approves its own pull request",
                response3: "The author can't approve their own pull request. A person has to review it.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "Why turn on \"require branches to be up to date before merging\"?",
                option1: "It makes CI run faster",
                option2: "So the tests run on the pull request combined with the latest main, not an old copy",
                option3: "It stops people opening pull requests",
                correct: "2",
                explanation: "Two changes can each pass on their own and still break when combined. Testing against the latest main catches that.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Which rule in your team is a \"please remember to\" that could become a branch rule? What would stop working if it did?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "The CI check on a pull request is red. With branch rules switched on, what can the author do?",
          options: [
            "Merge it anyway",
            "Fix the problem and push again until the check is green",
            "Ask the agent to merge it",
            "Turn off CI for that pull request",
          ],
          correct: 1,
          explanation: "The Merge button stays locked until the required check passes. The way forward is to fix the cause.",
        },
        {
          prompt: "Which rule makes sure a person looks at every change before it reaches main?",
          options: [
            "Require status checks to pass",
            "Require at least one approval",
            "Require branches to be up to date",
            "Keep reports for 30 days",
          ],
          correct: 1,
          explanation: "Status checks are the tools verifying. Required approval is the person deciding.",
        },
        {
          prompt: "An agent pushes a branch and opens a pull request. Branch rules are on. Can it merge its own work?",
          options: [
            "Yes, if CI is green",
            "Yes, if it writes a good description",
            "No: a person still has to approve it",
            "Only on weekends",
          ],
          correct: 2,
          explanation: "Agents draft, tools verify, people decide. Branch rules make the last part impossible to skip.",
        },
        {
          prompt: "Why can't Sam choose the Playwright check in the branch rules yet?",
          options: [
            "The check has never run, so GitHub doesn't know about it yet",
            "Playwright checks can't be required",
            "Only Lee can choose checks",
            "The repo is public",
          ],
          correct: 0,
          explanation: "GitHub only lists checks that have run at least once. Push the workflow, let it run, then add the rule.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Write a pull request description a reviewer can trust",
      summary: "Tell the reviewer what changed, what's covered, what isn't, and what the agents did.",
      minutes: 9,
      steps: [
        {
          title: "\"Added tests\"",
          intro: "Jordan has to approve, but what exactly?",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "With branch rules on, Jordan now approves Sam's pull requests. The first one says only: \"Added tests\".\n\n" +
                  "Jordan has 300 lines to read and no idea what they're meant to cover, what was left out, or which parts the agents wrote.\n\n" +
                  "\"I can approve this,\" Jordan says, \"or I can trust it. Right now I can only do the first one.\"",
              },
            },
          ],
        },
        {
          title: "What a reviewer needs",
          intro: "A good description answers the reviewer's questions before they ask.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A pull request description tells the reviewer what changed, how far the tests go, and what the agents did.",
                body:
                  "A reviewer is the person who decides. To decide well, they need to know what the change is for, what the tests cover, and what they don't.\n\n" +
                  "When agents helped, the reviewer also needs to know which parts they drafted and what you changed by hand. That shows where to look hardest.",
                plain: "Say what you did, what you didn't, and what the agent did.",
              },
            },
            {
              kind: "compare",
              fields: {
                title: "Two descriptions of the same change",
                leftLabel: "Hard to trust",
                left: "Added tests\nAll passing\nFixed some issues",
                rightLabel: "Easy to trust",
                right:
                  "What changed: tests for discount codes\n" +
                  "Coverage: valid, expired and lower-case codes\n" +
                  "Gaps: two codes at once, waiting on the product owner\n" +
                  "Agents: planner drafted the plan, writer wrote the tests\n" +
                  "By hand: put back a total check the writer weakened",
              },
            },
          ],
        },
        {
          title: "A template to copy",
          intro: "Use the same headings every time.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "Pull request description",
                language: "Markdown",
                code: PR_TEMPLATE,
                caption: "Copy the headings into every pull request. Ask your agent to draft it, then check every line yourself.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "An agent can draft this description, but it can be wrong about its own work. It might say all cases are covered when one is missing. Check the coverage list against the actual tests before you open the pull request.",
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
                prompt: "Which line in a pull request description helps a reviewer most to decide where to look hardest?",
                option1: "\"All tests passing\"",
                option2: "\"The writer weakened the total check. I put back toHaveText.\"",
                option3: "\"Small change, should be fine\"",
                correct: "2",
                explanation: "It tells the reviewer exactly where an agent made a risky change and what you did about it. \"All tests passing\" is already shown by CI.",
              },
            },
            {
              kind: "sort",
              fields: {
                prompt: "Which of these belong in the description, and which don't help a reviewer?",
                groupA: "Belongs in it",
                itemsA: "A case you didn't cover, and why\nWhat the planner agent drafted\nA check you changed by hand\nA link to the green CI run",
                groupB: "Doesn't help",
                itemsB: "\"Trust me, it works\"\nThe agent's whole chat history\n\"Fixed stuff\"",
                explanation: "Reviewers need facts they can check: coverage, gaps, who did what and the proof. Long histories and vague claims only slow them down.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Think of a pull request or change you reviewed recently. What did you wish the author had told you?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why should a pull request description list the gaps, not just what's covered?",
          options: [
            "It makes the description longer",
            "So the reviewer knows what isn't tested and can decide if that's acceptable",
            "Because GitHub requires it",
            "To show the tests are finished",
          ],
          correct: 1,
          explanation: "The reviewer decides. They can only decide well if they know what the tests don't check.",
        },
        {
          prompt: "Why say which parts the agents drafted?",
          options: [
            "To give the agent credit",
            "So the reviewer knows where to look hardest",
            "Because agent-written code can't be merged",
            "It isn't needed",
          ],
          correct: 1,
          explanation: "Agents make particular mistakes, like weakened checks and made-up locators. Knowing which parts they wrote tells the reviewer where to look for them.",
        },
        {
          prompt: "Your agent drafts the description and says \"covers every discount code case\". What do you do?",
          options: [
            "Keep it: the agent wrote the tests, so it knows",
            "Check the claim against the tests before opening the pull request",
            "Delete the coverage section",
            "Ask the agent to say it more confidently",
          ],
          correct: 1,
          explanation: "What the agent says about its own work is a claim. Check it against the tests before a reviewer relies on it.",
        },
        {
          prompt: "Which is the most useful \"Proof\" section?",
          options: [
            "\"Tested it, works.\"",
            "\"The agent confirmed all tests pass.\"",
            "\"CI run on this pull request: green. Each test fails when its planted bug is switched on.\"",
            "\"Should be fine.\"",
          ],
          correct: 2,
          explanation: "A green CI run and tests that fail when their bug is switched on are evidence from tools. The others are claims.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Lab: a green CI run on a pull request",
      summary: "Add the workflow to your brightcart-tests repo, open a pull request and get a green run.",
      minutes: 15,
      computerOnly: true,
      steps: [
        {
          title: "What you'll do",
          intro: "By the end, every change to your repo is tested automatically.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Jordan asks Sam to set CI up for the team's test repo, so Thursday never happens again.\n\n" +
                  "You'll do the same in your own brightcart-tests repo. You'll add the workflow on a new branch, add the secrets, open a pull request and watch the tests run. Then you'll download the report and switch on the branch rules.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "You need your brightcart-tests repo on GitHub, with tests that pass on your computer. The Brightcart demo site's address is in the starter repo's README.",
              },
            },
          ],
        },
        {
          title: "1. Start a branch and add the workflow",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "In your brightcart-tests folder",
                commands: "git checkout main\ngit pull\ngit checkout -b add-ci",
                output: "Switched to a new branch 'add-ci'",
              },
            },
            {
              kind: "text",
              fields: {
                body: "Create the folder .github/workflows and, inside it, a file called playwright.yml. Paste in the workflow below. If your starter repo already has this file, open it and check it matches.",
              },
            },
            {
              kind: "code",
              fields: {
                title: ".github/workflows/playwright.yml",
                language: "YAML",
                code: WORKFLOW,
              },
            },
          ],
        },
        {
          title: "2. Add the secrets",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "On GitHub, in your brightcart-tests repo",
                steps:
                  "Open Settings, then Secrets and variables, then Actions\n" +
                  "Click New repository secret\n" +
                  "Add BASE_URL: the Brightcart demo site's address, from the starter repo's README\n" +
                  "Add TEST_USER_EMAIL and TEST_USER_PASSWORD: your test account, the same ones in your .env file",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Use your test account only, never a real one. Your .env file stays on your computer: check it's listed in .gitignore before you commit.",
              },
            },
          ],
        },
        {
          title: "3. Push and open the pull request",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Commit and push the branch",
                commands: "git add .github/workflows/playwright.yml\ngit commit -m \"Run the Playwright tests in CI\"\ngit push -u origin add-ci",
                output: "branch 'add-ci' set up to track 'origin/add-ci'.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Open the pull request",
                steps:
                  "On GitHub, click Compare & pull request for add-ci\n" +
                  "Write a short description using the template from the last unit\n" +
                  "Click Create pull request\n" +
                  "Scroll down to the checks: the Playwright tests start within a minute",
              },
            },
          ],
        },
        {
          title: "4. Read the result",
          intro: "Wait for the run to finish. It usually takes a few minutes.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Check your run",
                steps:
                  "A green tick next to the check means every test passed\n" +
                  "Click Details, then Summary, and find the playwright-report artifact\n" +
                  "Download it, unzip it and open index.html\n" +
                  "Check the number of tests matches what you have in your tests folder",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Red? Good practice. Open the report, find the failed test and read its error. The two most common causes are a missing secret and a BASE_URL with a typo. Fix it, commit and push again: the check runs again on its own.",
              },
            },
          ],
        },
        {
          title: "5. Switch on the branch rules",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Protect main",
                steps:
                  "Open Settings, then Branches or Rules, and add a rule for main\n" +
                  "Require a pull request before merging, with at least one approval\n" +
                  "Require status checks to pass, and choose the Playwright test job\n" +
                  "Save, then check that your pull request now shows these requirements",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Working alone? Required approval means you can't merge your own pull requests. Ask a friend or someone from the Buggle forum to review it, or leave approvals off for now and switch them on when you work with others.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Your tests now run on every change. What's one test you'd add next, now that you know it will run every time?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Here is the end of a CI log: \"Running 12 tests using 2 workers … 11 passed, 1 failed\". Did the run pass?",
          options: [
            "Yes: most tests passed",
            "No: one test failed, so the check is red",
            "The tests never ran",
            "It depends on the agent",
          ],
          correct: 1,
          explanation: "One failed test makes the whole check fail. Open the report to see which one and why.",
        },
        {
          prompt: "The log ends with \"Error: Process completed with exit code 1\" straight after npm ci, and there's no line about running tests. What happened?",
          options: [
            "Every test passed",
            "The tests failed",
            "The tests never ran, because installing the packages failed",
            "The report was uploaded",
          ],
          correct: 2,
          explanation: "The run stopped at the install step, before any test ran. A red check doesn't always mean a test failed. Read where it stopped.",
        },
        {
          prompt: "Your check is red and the report says page.goto failed with an invalid URL. What's the most likely cause?",
          options: [
            "The BASE_URL secret is missing or has a typo",
            "Playwright doesn't work in CI",
            "The tests are too slow",
            "Branch rules are on",
          ],
          correct: 0,
          explanation: "In CI, the site address comes from the BASE_URL secret. If it's missing or wrong, every page.goto fails.",
        },
        {
          prompt: "Your pull request is green, and branch rules need one approval. What's the right next step?",
          options: [
            "Turn off the rule and merge",
            "Ask someone to review the changes and approve them",
            "Push an empty commit to re-run the check",
            "Ask the agent to approve it",
          ],
          correct: 1,
          explanation: "Tools have verified. Now a person decides. That's the rule working as it should.",
        },
      ],
    },
  ],
};
