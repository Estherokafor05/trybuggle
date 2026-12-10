// AI for Testers, Chapter 2: Set up your workbench. The units read on any
// screen; the lab needs a computer.
//
// The story: Jordan wants Sam running the agent by Friday, and Sam's new
// laptop has nothing on it yet.
import type { Chapter } from "./types";

export const chapter2: Chapter = {
  title: "Set up your workbench",
  units: [
    // -----------------------------------------------------------------------
    {
      title: "Install Node, VS Code, Git and Playwright",
      summary: "The four tools every Playwright tester needs, and what each one is for.",
      minutes: 10,
      steps: [
        {
          title: "An empty laptop",
          intro: "Jordan wants Sam running the agent by Friday. Sam's laptop has nothing on it.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Tuesday, Jordan stops by Sam's desk. \"Could you have the agent writing tests by Friday? The checkout work starts next week.\"\n\n" +
                  "Sam opens the new work laptop. A browser, an email app, and not much else.\n\n" +
                  "Before any agent can write a test, Sam needs a place for tests to live and a way to run them. That's the workbench, and it takes four tools.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "You only set this up once. After this chapter, every lab in the course starts from the same workbench.",
              },
            },
          ],
        },
        {
          title: "Four tools, four jobs",
          intro: "Each tool does one thing. Together they let you write and run tests.",
          blocks: [
            {
              kind: "glossary",
              fields: {
                title: "Your workbench",
                terms:
                  "Node.js: runs JavaScript and TypeScript on your computer. Playwright and Claude Code both need it. Install the LTS (long-term support) version from nodejs.org.\n" +
                  "VS Code: a free code editor, where you read and change test files.\n" +
                  "Git: keeps a history of every change to your files, so you can see what changed and undo it.\n" +
                  "Playwright: opens real browsers, clicks through your app and checks what happens. It's the test runner for this course.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Git matters even more with agents, because it shows you exactly what the agent changed.",
                body:
                  "When an agent edits ten files, you need to see every line it touched. Git shows you the difference between before and after, and lets you undo it in one step.\n\n" +
                  "That's how you'll catch an assertion that was quietly weakened, like the one in Chapter 1.",
                plain: "Git is the undo button and the receipt for every change.",
              },
            },
          ],
        },
        {
          title: "Check what you have",
          intro: "Some tools may already be on your computer.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Open a terminal and type these",
                commands: "node --version\ngit --version",
                output: "v22.12.0\ngit version 2.47.1",
                caption: "Your numbers will differ. Any number means it's installed. \"Command not found\" means you need to install it.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "If something is missing",
                steps:
                  "Node.js: download the LTS version from nodejs.org and run the installer\n" +
                  "Git: download it from git-scm.com and run the installer\n" +
                  "VS Code: download it from code.visualstudio.com\n" +
                  "Close and reopen your terminal, then check the versions again",
              },
            },
          ],
        },
        {
          title: "Add Playwright",
          intro: "One command makes a Playwright project, with a sample test.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Make a project and run the sample test",
                commands: "npm init playwright@latest\nnpx playwright test",
                output: "Running 6 tests using 4 workers\n  6 passed (8.1s)",
                caption: "The first command asks a few questions. Choose TypeScript and the tests folder, and say yes to installing browsers.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "npm init playwright@latest makes the folders, a config file and a sample test, and installs the browsers.",
                body:
                  "You'll get a tests folder, a playwright.config.ts file that sets how tests run, and an example test. Running npx playwright test runs every test in the tests folder in Chromium, Firefox and WebKit, the engines behind most browsers.\n\n" +
                  "In the lab, you'll start from the course's starter repo instead, which already has this set up for Brightcart.",
                plain: "One command, and you have a working test project.",
              },
            },
            {
              kind: "question",
              fields: {
                prompt: "Sam types node --version and sees \"command not found\". What should Sam do first?",
                option1: "Install Playwright",
                option2: "Install the LTS version of Node.js, then reopen the terminal",
                option3: "Install VS Code again",
                correct: "2",
                explanation: "Playwright needs Node.js to run, so Node comes first. Reopening the terminal lets it find the new install.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Which of the four tools have you used before? Which one feels least familiar, and what would help you get comfortable with it?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why is Git especially useful when an agent edits your tests?",
          options: [
            "It makes the tests run faster",
            "It shows exactly what the agent changed, and lets you undo it",
            "It stops the agent from making mistakes",
            "It writes the tests for you",
          ],
          correct: 1,
          explanation: "Git shows every line that changed. That's how you spot a removed or weakened check, and undo it if needed.",
        },
        {
          prompt: "Sam runs npx playwright test and gets \"6 passed\". What has that shown?",
          options: [
            "Brightcart's checkout works",
            "The workbench is set up: Playwright can run tests on this computer",
            "The agent is ready to write tests",
            "Every browser on the computer is up to date",
          ],
          correct: 1,
          explanation: "The sample tests check Playwright's own example page. Passing them proves the tools work, not that Brightcart does.",
        },
        {
          prompt: "Which version of Node.js should Sam install?",
          options: ["The newest test release", "The LTS version", "Any version from a few years ago", "Whichever version the agent suggests"],
          correct: 1,
          explanation: "LTS means long-term support. It's the stable version that tools like Playwright are tested against.",
        },
        {
          prompt: "Sam installed Git, but the terminal still says \"command not found\". What's the most likely fix?",
          options: [
            "Restart the whole project from scratch",
            "Close and reopen the terminal",
            "Install Playwright again",
            "Ask the agent to install Git",
          ],
          correct: 1,
          explanation: "A terminal that was open before the install doesn't know about the new tool yet. A fresh terminal does.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Install Claude Code and connect the Playwright MCP server",
      summary: "Put an agent in your project, and give it a real browser to look at.",
      minutes: 10,
      steps: [
        {
          title: "An agent with no eyes",
          intro: "Sam's first try with the agent goes slightly wrong.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "With Playwright working, Sam installs Claude Code, the agent tool the team uses, and asks it to write a test for Brightcart's search box.\n\n" +
                  "The test looks tidy. But it clicks a button called \"search-submit\", and Brightcart has no such button. The agent never looked at the page. It guessed.\n\n" +
                  "Sam needs two things: the agent working inside the project, and a way for it to see the real site.",
              },
            },
          ],
        },
        {
          title: "Install Claude Code",
          intro: "Claude Code runs in your terminal, inside your project folder.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Install Claude Code on a Mac or Linux, then start it in your project",
                commands: "curl -fsSL https://claude.ai/install.sh | bash\nclaude --version\ncd brightcart-tests\nclaude",
                caption: "On Windows, run irm https://claude.ai/install.ps1 | iex in PowerShell instead. Never use sudo. The first time, it asks you to sign in. Claude Code needs a paid Claude plan or API account. You pay for it yourself; Buggle Learn doesn't include it.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Start Claude Code inside your project folder, so it works on your tests and nothing else.",
                body:
                  "Claude Code reads and edits files in the folder you start it in. Starting it in brightcart-tests keeps it focused on your test project.\n\n" +
                  "It asks before it edits a file or runs a command, unless you've allowed that action. You'll set those rules in the safe setup unit.",
                plain: "Open the agent where the work is, and nowhere else.",
              },
            },
          ],
        },
        {
          title: "Give it a browser: Playwright MCP",
          intro: "MCP lets the agent use tools, like a real browser.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "The Playwright MCP server gives the agent a real browser it can open, click through and read.",
                body:
                  "MCP (Model Context Protocol) is a standard way to plug tools into an AI agent. The Playwright MCP server is one of those tools: through it, the agent can open a page, click things and read what's on screen.\n\n" +
                  "That means it can look at the real search box before writing a test for it, instead of guessing.",
                plain: "MCP is the agent's hands and eyes.",
                example: "With Playwright MCP connected, Sam asks the agent to open Brightcart's search page and list the buttons it can see. It reports the real button name: \"Search\".",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Connect Playwright MCP to Claude Code",
                commands: "claude mcp add playwright -- npx @playwright/mcp@latest\nclaude mcp list",
                caption: "claude mcp list should show playwright. Inside a Claude Code session, /mcp shows the same.",
              },
            },
          ],
        },
        {
          title: "Looking is not testing",
          intro: "An important line to keep clear.",
          blocks: [
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "When the agent clicks through the site with MCP, that is exploring, not testing. Nothing it clicks is saved as a test, and nothing it says it saw counts as a result. Only test files run by Playwright count. Agents draft, tools verify, people decide.",
              },
            },
            {
              kind: "sort",
              fields: {
                prompt: "Which of these are the agent exploring, and which are a real test result?",
                groupA: "Exploring",
                itemsA: "The agent clicks through checkout using MCP\nThe agent says the search box \"looks fine\"\nThe agent lists the buttons it saw on a page",
                groupB: "A real test result",
                itemsB: "npx playwright test reports 4 passed\nThe HTML report shows a failed step and a screenshot\nA CI run fails on a pull request",
                explanation: "Exploring helps the agent write better tests. Only the test runner's results tell you whether the app works.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Sam's first agent-written test clicked a button that didn't exist. How would you have spotted that before running it?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why did the agent's first test click a button that doesn't exist?",
          options: [
            "Brightcart removed the button",
            "The agent couldn't see the page, so it guessed a likely name",
            "Playwright renamed the button",
            "Sam typed the wrong command",
          ],
          correct: 1,
          explanation: "Without a browser to look through, the agent invents names that sound right. Playwright MCP lets it look first.",
        },
        {
          prompt: "Where should Sam start Claude Code?",
          options: [
            "In their home folder, so it can see everything",
            "Inside the brightcart-tests project folder",
            "In any folder; it doesn't matter",
            "In the folder where Node.js is installed",
          ],
          correct: 1,
          explanation: "Claude Code works on the folder it starts in. Starting it inside the project keeps it on your tests and away from everything else.",
        },
        {
          prompt: "The agent used MCP to click through checkout and says, \"Checkout works.\" What does that tell Sam?",
          options: [
            "Checkout works, so no test is needed",
            "Nothing yet: exploring isn't testing, and only a test run counts",
            "The checkout tests have passed",
            "The agent has saved a new test",
          ],
          correct: 1,
          explanation: "What the agent sees while exploring is a claim. A test file run by Playwright gives the evidence.",
        },
        {
          prompt: "Sam types /mcp in Claude Code and playwright isn't listed. What's the likely cause?",
          options: [
            "The Playwright MCP server hasn't been added to Claude Code yet",
            "Node.js isn't installed",
            "Brightcart's site is down",
            "The tests folder is empty",
          ],
          correct: 0,
          explanation: "/mcp lists the servers Claude Code is connected to. If playwright is missing, add it with claude mcp add playwright -- npx @playwright/mcp@latest, then start claude again.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Write a project memory file (CLAUDE.md)",
      summary: "Teach the agent your team's testing rules once, so it follows them every time.",
      minutes: 9,
      steps: [
        {
          title: "Same mistake, every morning",
          intro: "The agent forgets everything between sessions.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Wednesday, the agent writes a test with a fixed five-second wait. Sam explains that the team never uses fixed waits. The agent fixes it.\n\n" +
                  "On Thursday, a new session, the agent writes another fixed wait.\n\n" +
                  "Each new session starts fresh. If Sam wants the agent to follow the team's rules every time, the rules need to live somewhere it reads every time.",
              },
            },
          ],
        },
        {
          title: "What CLAUDE.md is",
          intro: "A plain Markdown file the agent reads at the start of every session.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "CLAUDE.md is a file at the root of your project that Claude Code reads every time it starts.",
                body:
                  "Put your project's rules there: how tests are organised, which locators to use, what must never be done. The agent reads it before doing anything, so you don't have to repeat yourself.\n\n" +
                  "Typing /init in Claude Code drafts a first version from your project. Treat that as a draft: read it and add your team's own rules.",
                plain: "CLAUDE.md is the note you'd leave for a new teammate on their first day.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "CLAUDE.md",
                language: "Markdown",
                code:
                  "# Brightcart tests\n\n" +
                  "Playwright + TypeScript tests for the Brightcart demo site.\n\n" +
                  "## How to run\n" +
                  "- Run all tests: npx playwright test\n" +
                  "- The site address is BASE_URL in .env. Never hard-code it.\n\n" +
                  "## Where things go\n" +
                  "- Tests: tests/   Page objects: pages/   Test plans: specs/\n\n" +
                  "## Testing rules\n" +
                  "- Find elements by role, label or data-testid. Never by CSS class.\n" +
                  "- Every test must have at least one expect that checks the result.\n" +
                  "- Never use page.waitForTimeout. Playwright waits for you.\n" +
                  "- Never skip, remove or weaken an assertion to make a test pass.\n" +
                  "  If a test fails, report why and stop.\n" +
                  "- Never put real customer data or passwords in tests. Use the test\n" +
                  "  accounts in .env.\n",
                caption: "A short CLAUDE.md for brightcart-tests. Short and specific beats long and vague.",
              },
            },
          ],
        },
        {
          title: "Good rules, weak rules",
          intro: "A rule the agent can't act on won't change what it does.",
          blocks: [
            {
              kind: "compare",
              fields: {
                title: "Write rules the agent can follow",
                leftLabel: "Weak",
                left: "Write good tests\nUse sensible locators\nBe careful with waits\nDon't cheat",
                rightLabel: "Strong",
                right:
                  "Every test must have at least one expect\n" +
                  "Use getByRole, getByLabel or getByTestId\n" +
                  "Never use page.waitForTimeout\n" +
                  "Never remove or weaken an assertion to make a test pass",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "CLAUDE.md guides the agent, but it isn't a guarantee. Agents sometimes ignore a rule. In Chapter 5 you'll add tools that check the rules after every edit, because tools verify.",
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
                prompt: "The agent keeps finding buttons by CSS class, like .btn-primary, and the tests break every time the design changes. What do you add to CLAUDE.md?",
                option1: "Write better locators",
                response1: "Too vague. The agent already thinks its locators are fine. Tell it exactly what to use.",
                option2: "Find elements by role, label or data-testid. Never by CSS class.",
                response2: "Yes. It's specific, it says what to do and what not to do, and you can check a test against it.",
                option3: "Nothing: fix each test by hand when it breaks",
                response3: "You'd be fixing the same mistake forever. A rule in CLAUDE.md stops it at the source.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Think of three testing rules your team follows but has never written down. How would you phrase each one so an agent could follow it?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why did the agent write a fixed wait again on Thursday, after Sam corrected it on Wednesday?",
          options: [
            "It was being stubborn",
            "Each session starts fresh, and the rule wasn't written anywhere it reads",
            "Fixed waits are the right choice",
            "Sam's correction was wrong",
          ],
          correct: 1,
          explanation: "The agent doesn't remember past sessions. A rule in CLAUDE.md is read at the start of every one.",
        },
        {
          prompt: "Which of these is the strongest rule for CLAUDE.md?",
          options: [
            "Write good tests",
            "Be careful with assertions",
            "Never remove or weaken an assertion to make a test pass",
            "Try your best",
          ],
          correct: 2,
          explanation: "A strong rule is specific and checkable. You can look at a change and see whether it broke this rule.",
        },
        {
          prompt: "Sam typed /init and Claude Code drafted a CLAUDE.md. What should Sam do next?",
          options: [
            "Use it as it is: the agent knows the project best",
            "Read it, fix anything wrong, and add the team's own testing rules",
            "Delete it and start from nothing",
            "Ask the agent to approve it",
          ],
          correct: 1,
          explanation: "The draft is a starting point. Only Sam's team knows its own rules, so a person reviews and finishes it.",
        },
        {
          prompt: "CLAUDE.md says \"never use page.waitForTimeout\", but the agent used it anyway. What does that tell Sam?",
          options: [
            "CLAUDE.md doesn't work at all",
            "Rules guide the agent but don't guarantee anything, so changes still need checking",
            "The rule should be deleted",
            "The agent is broken",
          ],
          correct: 1,
          explanation: "CLAUDE.md makes mistakes rarer, not impossible. That's why reviews and tools still check every change.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Safe setup: permissions, secrets and test accounts",
      summary: "Four rules that keep customer data, passwords and the live site out of the agent's reach.",
      minutes: 10,
      steps: [
        {
          title: "A real customer in a prompt",
          intro: "A shortcut that could have gone badly.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "On Thursday afternoon, Lee shows Sam a prompt from earlier that day. To reproduce a checkout bug, Lee pasted in a real customer's order: their name, email address and home address.\n\n" +
                  "\"It worked,\" Lee says. \"The agent found the bug.\"\n\n" +
                  "Sam winces. The bug is found, but that customer's details have been sent to an outside AI service, and they never agreed to that.",
              },
            },
          ],
        },
        {
          title: "Four safety rules",
          intro: "Set these up before the agent does any real work.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Safe setup",
                steps:
                  "No real customer data in prompts. Use made-up test data instead.\n" +
                  "No secrets in prompts or test files. Passwords and keys live in .env, which Git ignores.\n" +
                  "Test accounts only. The agent logs in with accounts made for testing, never a real person's.\n" +
                  "Never point an agent at a live site. It works on a test site, like the Brightcart demo site.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Anything you paste into a prompt leaves your computer.",
                body:
                  "Your prompt, and any files the agent reads, are sent to the AI service so it can answer. Treat a prompt like an email to someone outside your company: no customer details, no passwords.\n\n" +
                  "And an agent clicking through a live shop could place real orders or change real accounts. On a test site, the worst it can do is break test data.",
                plain: "If you wouldn't email it to a stranger, don't paste it into a prompt.",
              },
            },
          ],
        },
        {
          title: "Keep secrets in .env",
          intro: "The site address and test passwords live in one file that never leaves your computer.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: ".env",
                language: "Text",
                code: "BASE_URL=<the demo site address from the starter repo's README>\nTEST_USER_EMAIL=tester@example.com\nTEST_USER_PASSWORD=<the test account password from the README>",
                caption: "Only test accounts go here. The file is listed in .gitignore, so Git never uploads it.",
              },
            },
            {
              kind: "code",
              fields: {
                title: ".gitignore",
                language: "Text",
                code: "node_modules/\nplaywright-report/\ntest-results/\n.env",
              },
            },
          ],
        },
        {
          title: "Permissions: what the agent may do",
          intro: "Claude Code asks before acting, unless you allow it.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "Permissions decide which commands the agent can run without asking, and which it can never run.",
                body:
                  "In .claude/settings.json you can allow safe, everyday actions, like running the tests, and deny risky ones, like reading .env. Anything not listed, the agent asks you about first.\n\n" +
                  "Start strict. You can always allow more once you trust a step.",
                plain: "Allow the routine, deny the dangerous, ask about the rest.",
              },
            },
            {
              kind: "code",
              fields: {
                title: ".claude/settings.json",
                language: "JSON",
                code:
                  "{\n" +
                  "  \"permissions\": {\n" +
                  "    \"allow\": [\"Bash(npx playwright test *)\"],\n" +
                  "    \"deny\": [\"Read(./.env)\", \"Bash(git push *)\"]\n" +
                  "  }\n" +
                  "}",
                caption: "The agent may run the tests without asking, but may never read .env or push to GitHub.",
              },
            },
            {
              kind: "sort",
              fields: {
                prompt: "Which of these are safe to give the agent, and which should never reach it?",
                groupA: "Safe",
                itemsA: "A made-up customer called Test Shopper\nThe test account in .env, used by the tests\nThe Brightcart demo site",
                groupB: "Never",
                itemsB: "A real customer's order details\nYour own work password\nThe live Brightcart shop",
                explanation: "Test data, test accounts and test sites are made for this. Real people's data, your own passwords and live sites are not.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Has anyone on your team ever pasted real data into an AI tool to save time? What would you suggest instead?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "To reproduce a bug, Lee pasted a real customer's name, email and address into a prompt. What should Lee have done instead?",
          options: [
            "Pasted only the email address",
            "Recreated the bug with a made-up test customer",
            "Asked the agent to delete the data afterwards",
            "Nothing: the bug got found",
          ],
          correct: 1,
          explanation: "Real customer data shouldn't leave your systems. Made-up test data reproduces the bug just as well.",
        },
        {
          prompt: "Where should the test account password go?",
          options: [
            "In the test file, so it's easy to find",
            "In CLAUDE.md, so the agent knows it",
            "In .env, which is listed in .gitignore",
            "In the prompt each time",
          ],
          correct: 2,
          explanation: ".env keeps secrets on your computer, and .gitignore stops Git from uploading them.",
        },
        {
          prompt: "Lee suggests letting the agent explore the live Brightcart shop, because it has more real products. Why is that a bad idea?",
          options: [
            "The live shop is slower",
            "The agent could place real orders or change real accounts",
            "The live shop has no products",
            "Playwright doesn't work on live sites",
          ],
          correct: 1,
          explanation: "An agent clicks real buttons. On a live site, those clicks affect real customers and real money. Keep it on the test site.",
        },
        {
          prompt: "Sam's settings.json denies Read(./.env). What does that do?",
          options: [
            "Deletes the .env file",
            "Stops the agent from reading the file that holds the secrets",
            "Stops Playwright from using .env",
            "Hides .env from Sam",
          ],
          correct: 1,
          explanation: "The deny rule keeps the agent away from the secrets. The tests can still use them when they run.",
        },
        {
          prompt: "Sam isn't sure whether to allow a new command. What's the safest starting point?",
          options: [
            "Allow everything, then take things away if they go wrong",
            "Leave it out, so the agent has to ask first",
            "Let the agent decide",
            "Turn permissions off",
          ],
          correct: 1,
          explanation: "Start strict. Anything not allowed makes the agent ask you first, and you can allow it later once you trust it.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Lab: one Playwright test running on your machine",
      summary: "Set up the brightcart-tests repo and run your first test against the Brightcart demo site.",
      minutes: 15,
      computerOnly: true,
      steps: [
        {
          title: "Your turn",
          intro: "By the end of this lab, one real test runs on your computer.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "It's Friday. Jordan asks Sam for a quick demo: one Brightcart test, running on Sam's own laptop.\n\n" +
                  "You'll do the same. You need Node.js, Git and VS Code from the first unit. Claude Code can wait until the next chapter: this test you'll run yourself.",
              },
            },
          ],
        },
        {
          title: "1. Get the starter repo",
          intro: "The course's starter repo is a GitHub template called brightcart-tests.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Make your own copy",
                steps:
                  "Open the brightcart-tests template on GitHub (the link is in the course resources)\n" +
                  "Click \"Use this template\", then \"Create a new repository\"\n" +
                  "Name it brightcart-tests and make it public, so it can become your portfolio\n" +
                  "Copy your new repository's address from the green Code button",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Copy it to your computer and install everything",
                commands: "git clone <your repository's address>\ncd brightcart-tests\nnpm install\nnpx playwright install",
                caption: "Replace <your repository's address> with the address you copied. npx playwright install downloads the browsers.",
              },
            },
          ],
        },
        {
          title: "2. Add your .env",
          intro: "Tell the tests where the Brightcart demo site is.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Set up .env",
                steps:
                  "Open the brightcart-tests folder in VS Code\n" +
                  "Make a file called .env in the top folder\n" +
                  "Copy the BASE_URL and test account lines from the README into it\n" +
                  "Check .env is listed in .gitignore, so it never gets uploaded",
              },
            },
          ],
        },
        {
          title: "3. Run the test",
          intro: "The starter repo has one test: the Brightcart home page loads.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/home.spec.ts",
                language: "TypeScript",
                code:
                  "import { test, expect } from '@playwright/test';\n\n" +
                  "test('home page shows the shop name', async ({ page }) => {\n" +
                  "  await page.goto('/');\n" +
                  "  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Brightcart');\n" +
                  "});",
                caption: "page.goto('/') opens BASE_URL, because playwright.config.ts sets baseURL from .env.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Run it, then open the report",
                commands: "npx playwright test\nnpx playwright show-report",
                output: "Running 3 tests using 3 workers\n  3 passed (4.6s)",
                caption: "One test in three browsers: Chromium, Firefox and WebKit. That's why it says 3.",
              },
            },
          ],
        },
        {
          title: "4. Prove it can fail",
          intro: "A test you've never seen fail is a test you can't trust yet.",
          blocks: [
            {
              kind: "text",
              fields: {
                body: "In tests/home.spec.ts, change 'Brightcart' to 'Brightkart' and run the tests again. They should fail, and the report should show what the page really said. Then change it back and run them once more.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "With the misspelt name",
                commands: "npx playwright test",
                output: "  3 failed\n    Expected: \"Brightkart\"\n    Received: \"Brightcart\"",
                caption: "Shortened. A failure like this is good news: the check really looks at the page.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Save your work with Git: git add, then git commit -m \"First test runs\", then git push. Your repo is the start of your capstone portfolio.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "What did you see in the report when the test failed? How would that help you if a real test failed tomorrow?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Your run says \"3 passed\" for one test file with one test. Why 3?",
          options: [
            "The test ran three times by mistake",
            "It ran once in each of the three browsers: Chromium, Firefox and WebKit",
            "Three tests are hidden in the file",
            "Playwright counts the setup steps",
          ],
          correct: 1,
          explanation: "The config runs every test in three browser projects, so one test gives three results.",
        },
        {
          prompt: "Your first run fails with \"BASE_URL is not set\" or can't open the page. What's the most likely cause?",
          options: [
            "The test is wrong",
            "The .env file is missing or in the wrong folder",
            "Playwright isn't installed",
            "The browsers are out of date",
          ],
          correct: 1,
          explanation: "The tests read the site address from .env. Check it's in the top folder of brightcart-tests and has the BASE_URL line from the README.",
        },
        {
          prompt: "Why change 'Brightcart' to 'Brightkart' on purpose?",
          options: [
            "To test the spell checker",
            "To prove the check really looks at the page, because it fails when the text is wrong",
            "Because the shop's name changed",
            "To make the test faster",
          ],
          correct: 1,
          explanation: "A test that can't fail proves nothing. Seeing it fail on wrong text shows it's really checking.",
        },
        {
          prompt: "You're about to push your repo to GitHub. Which file must not go with it?",
          options: ["tests/home.spec.ts", "playwright.config.ts", ".env", "package.json"],
          correct: 2,
          explanation: ".env holds the test account password. .gitignore keeps it on your computer.",
        },
      ],
    },
  ],
};
