// AI for Testers, Chapter 4: Your first agent team. Sam splits one
// do-everything agent into a planner, a writer and a reviewer, each with its
// own job, tools and rules. Only the lab needs a computer.
import type { Chapter } from "./types";

export const chapter4: Chapter = {
  title: "Your first agent team",
  units: [
    // -----------------------------------------------------------------------
    {
      title: "What a subagent is",
      summary: "A Markdown file that gives an agent one role, the tools it may use and the rules it must follow.",
      minutes: 8,
      steps: [
        {
          title: "One agent, too many jobs",
          intro: "Sam asks one agent to do everything at once.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam types one long request into Claude Code: \"Test the new wishlist feature on Brightcart.\"\n\n" +
                  "Ten minutes later the agent is done. It looked around the site, decided what to test, wrote six tests, ran them, changed two that failed and reported: \"All done, all green.\"\n\n" +
                  "Jordan asks a simple question. \"Which tests did it plan, and which did it change to make them pass?\"\n\n" +
                  "Sam can't tell. The planning, the writing and the fixing all happened in one long run, mixed together. If something went wrong, there's no single place to look.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "The fix isn't a cleverer agent. It's a team of smaller ones, each with one job, so you can check each step on its own. That's what this chapter builds.",
              },
            },
          ],
        },
        {
          title: "A subagent is a file",
          intro: "Each member of the team is a short Markdown file in your repo.",
          blocks: [
            {
              kind: "explain",
              fields: {
                idea: "A subagent is a Markdown file that gives an agent one role, the tools it may use and the rules it must follow.",
                body:
                  "In Claude Code, subagents live in the .claude/agents folder of your project. Each one is a Markdown file: you can create it yourself, or ask Claude to. The top of the file, between two lines of dashes, is called front matter. It must hold the agent's name and a description of when to use it. It can also list which tools it may use, separated by commas.\n\n" +
                  "Everything below the front matter is the agent's instructions, written in plain words. Because it's a file in your repo, the whole team can read it, review it and improve it, just like a test.",
                plain: "A subagent is a job description that the agent reads before it starts work.",
                example: "A reviewer subagent might be told: read tests, never edit them, and report every test that has no real check.",
              },
            },
            {
              kind: "code",
              fields: {
                title: ".claude/agents/reviewer.md",
                language: "Markdown",
                code:
                  "---\n" +
                  "name: reviewer\n" +
                  "description: Reviews Playwright tests against the Brightcart checklist. Use after tests are written or changed.\n" +
                  "tools: Read, Grep, Glob\n" +
                  "---\n" +
                  "\n" +
                  "You review test files in tests/. You never edit them.\n" +
                  "\n" +
                  "For each test, report anything on the checklist in CLAUDE.md.\n" +
                  "Name the file and the line. If a test is fine, say so.",
                caption: "A small subagent. The front matter says who it is and what it may use; the rest is its rules.",
              },
            },
          ],
        },
        {
          title: "Why roles help",
          intro: "Smaller jobs are easier to check.",
          blocks: [
            {
              kind: "compare",
              fields: {
                title: "One big agent or a team",
                leftLabel: "One agent does it all",
                left:
                  "Plans, writes and fixes in one long run\n" +
                  "Can change a test and its plan at the same time\n" +
                  "Hard to see where a mistake started\n" +
                  "Marks its own homework",
                rightLabel: "A team of subagents",
                right:
                  "Each step has its own agent and its own output\n" +
                  "You approve the plan before any test is written\n" +
                  "A mistake shows up in one place\n" +
                  "A separate reviewer checks the writer's work",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Limit each agent's tools to what its job needs.",
                body:
                  "The tools line in the front matter is a safety rail. A reviewer only needs to read files, so it gets Read, Grep and Glob, and can't change a test even by accident. A writer needs to edit files and run tests, so it gets more.\n\n" +
                  "If you leave the tools line out, the subagent can use the same tools as the main agent. That's fine for trying things out, but a team works better when each member can only do its own job.",
                plain: "Give each agent the keys it needs, and no more.",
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
                prompt: "Sam wants an agent that checks tests but must never change them. What's the best way to make sure?",
                option1: "Write \"please don't edit anything\" in the request",
                option2: "Give it only reading tools in its front matter",
                option3: "Watch it closely while it runs",
                correct: "2",
                explanation: "A rule in plain words helps, but an agent without editing tools can't edit at all. Use both: the rule explains why, the tools line enforces it.",
              },
            },
            {
              kind: "sort",
              fields: {
                prompt: "Which of these belong in a subagent's front matter, and which in the instructions below it?",
                groupA: "Front matter",
                itemsA: "The agent's name\nWhen to use it\nWhich tools it may use",
                groupB: "Instructions below",
                itemsB: "Never edit test files\nName the file and line for each problem\nSay so when a test is fine",
                explanation: "Front matter is short, fixed information about the agent. The instructions are its rules, written as plainly as you'd write them for a new colleague.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "If you split your own testing work into three roles, what would they be? Which one would you least want an agent to do without you checking?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What is a subagent in Claude Code?",
          options: [
            "A second paid account",
            "A Markdown file in .claude/agents that gives an agent a role, tools and rules",
            "A plugin you download from a shop",
            "A test that runs another test",
          ],
          correct: 1,
          explanation: "A subagent is just a Markdown file in your project. Its front matter names it and lists its tools; the text below is its instructions.",
        },
        {
          prompt: "Sam's single agent planned, wrote and fixed tests in one run, then said \"all green\". What was the main problem?",
          options: [
            "It was too slow",
            "Nobody could see which step went wrong, or check the plan before tests were written",
            "It wrote too many tests",
            "It used the wrong language",
          ],
          correct: 1,
          explanation: "With everything mixed in one run, there's no point where a person approves the plan, and no clear place to look when something's wrong.",
        },
        {
          prompt: "Why give a reviewer agent only Read, Grep and Glob?",
          options: [
            "Those tools are cheaper",
            "So it can check tests but can't change them, even by accident",
            "Because reviewers can't use any other tools",
            "To make it run faster",
          ],
          correct: 1,
          explanation: "A reviewer that can edit might \"fix\" what it finds and hide the problem. Reading tools let it report without touching anything.",
        },
        {
          prompt: "Why is it useful that subagents are files in the repo?",
          options: [
            "Files are harder to change",
            "The team can read, review and improve them like any other code",
            "Agents only work with files",
            "It hides them from other testers",
          ],
          correct: 1,
          explanation: "An agent's rules are part of your test setup. Keeping them in the repo means they get reviewed and versioned like your tests.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Playwright MCP: give the agent a real browser",
      summary: "Connect a browser the agent can open, click through and read, so it plans from the real app instead of guessing.",
      minutes: 9,
      steps: [
        {
          title: "Guessing in the dark",
          intro: "Remember the made-up locator from Chapter 1?",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "In Chapter 1, the agent wrote getByTestId('apply-discount-btn'). The real button was called apply-code. The agent had never seen the page, so it guessed.\n\n" +
                  "Lee has a suggestion. \"Why not let it look? There's a way to give it a real browser.\"",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "MCP lets an agent use outside tools, and Playwright MCP gives it a real browser.",
                body:
                  "MCP stands for Model Context Protocol. It's a standard way to plug extra tools into an AI agent. The Playwright MCP server is one of those tools: it lets the agent open a browser, go to a page, click, type and read what's on the screen.\n\n" +
                  "It reads the page's accessibility tree, the same structure screen readers use, with roles, labels and names. So the agent sees \"a button named Apply\" rather than guessing from a picture.",
                plain: "MCP is a plug socket for tools. Playwright MCP plugs in a browser.",
                example: "Before writing a test for the discount box, the agent opens the checkout page and reads that the box is labelled \"Discount code\".",
              },
            },
          ],
        },
        {
          title: "Connect it",
          intro: "One command adds it to Claude Code.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "In your brightcart-tests folder",
                commands: "claude mcp add playwright -- npx @playwright/mcp@latest",
                caption: "This tells Claude Code how to start the Playwright MCP server when it needs it.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Check it's connected",
                steps:
                  "Start Claude Code in the project folder by typing claude\n" +
                  "Type /mcp to see the connected MCP servers\n" +
                  "Look for playwright in the list\n" +
                  "Ask: \"Open the Brightcart demo site and tell me what's on the home page\"\n" +
                  "Approve the browser actions when Claude Code asks",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "Only point the agent at the Brightcart demo site or your own test environment. Never at a live shop with real customers: an agent that can click can also place orders, change settings or delete things.",
              },
            },
          ],
        },
        {
          title: "What the agent sees",
          intro: "Roles and names, not pixels.",
          blocks: [
            {
              kind: "ai_reply",
              fields: {
                tool: "AI agent",
                asker: "Sam",
                prompt: "Open the checkout page and list the form fields and buttons.",
                reply:
                  "I opened the checkout page. I can see:\n- a text box labelled \"Discount code\"\n- a button named \"Apply\"\n- a text showing the order total, with test id order-total\n- a button named \"Pay now\"",
                note: "Because it read the real page, these names match what a test should use: getByLabel('Discount code'), getByRole('button', { name: 'Apply' }).",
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
                prompt: "Why does Playwright MCP make made-up locators less likely?",
                option1: "It writes the tests for you",
                option2: "The agent can read the real labels and roles on the page before choosing a locator",
                option3: "It deletes any locator that doesn't work",
                correct: "2",
                explanation: "An agent that has looked at the page can use the names that are really there, instead of guessing likely ones.",
              },
            },
            {
              kind: "choice",
              fields: {
                prompt: "Lee suggests pointing the agent at the live Brightcart shop, \"so it sees the real thing\". What do you say?",
                option1: "Good idea, it's the most accurate version",
                response1: "Accurate, but risky. An agent that can click can place real orders or change real data. Use the demo site or a test environment.",
                option2: "Use the demo site or a test environment instead",
                response2: "Yes. You get a real browser and real pages, with no real customers or money involved.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "What could go wrong if an agent with a browser was pointed at a site where you can't undo things?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What does MCP do for an AI agent?",
          options: [
            "It makes the agent's answers shorter",
            "It's a standard way to plug extra tools, like a browser, into the agent",
            "It stores the agent's passwords",
            "It turns tests into reports",
          ],
          correct: 1,
          explanation: "MCP, the Model Context Protocol, connects tools to an agent. Playwright MCP is the tool that gives it a browser.",
        },
        {
          prompt: "How does the agent \"see\" a page through Playwright MCP?",
          options: [
            "As a photo it has to guess from",
            "Through the page's accessibility tree: roles, labels and names",
            "By reading the server's database",
            "It doesn't see it, it only clicks",
          ],
          correct: 1,
          explanation: "It reads the same structure screen readers use, so it can find \"a button named Apply\", which also makes for good, stable locators.",
        },
        {
          prompt: "Which site should Sam's agent explore through MCP?",
          options: [
            "The live shop, to see real data",
            "The Brightcart demo site or a test environment",
            "Any site it finds useful",
            "A competitor's shop",
          ],
          correct: 1,
          explanation: "An agent that can click can change things. Keep it on sites built for testing, never on a live site with real customers.",
        },
        {
          prompt: "After adding the MCP server, how can Sam check it's connected in Claude Code?",
          options: ["Type /mcp", "Restart the computer", "Run npx playwright show-report", "Open the CLAUDE.md file"],
          correct: 0,
          explanation: "/mcp lists the MCP servers Claude Code is connected to. Playwright should be in the list.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "MCP exploring is not testing",
      summary: "What the agent clicks through a browser proves nothing on its own: only test files run by the test runner count.",
      minutes: 7,
      steps: [
        {
          title: "\"I checked it, it works\"",
          intro: "The agent clicks through checkout and calls it tested.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam asks the agent to check the discount code feature. It opens the demo site through MCP, types SAVE10, clicks Apply and watches the total drop. \"Tested: the discount works.\"\n\n" +
                  "Jordan isn't convinced. \"Will it check that again tomorrow? And next week, after Lee changes the checkout?\"\n\n" +
                  "No. The agent clicked through once. Nothing was saved that can run again.",
              },
            },
          ],
        },
        {
          title: "Exploring vs testing",
          intro: "Both use a browser. Only one leaves something behind.",
          blocks: [
            {
              kind: "compare",
              fields: {
                title: "Two ways an agent uses a browser",
                leftLabel: "Exploring through MCP",
                left:
                  "The agent clicks around once\n" +
                  "Good for learning what's on the page\n" +
                  "Leaves no file behind\n" +
                  "The agent reports what it saw",
                rightLabel: "A real test",
                right:
                  "A spec file in tests/\n" +
                  "Runs again every time, the same way\n" +
                  "The test runner reports pass or fail\n" +
                  "Fails when the feature breaks",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "Only spec files run by the test runner count as tests.",
                body:
                  "Exploring through MCP is how the agent learns the app: the pages, the labels, the flows. That's useful for planning and writing.\n\n" +
                  "But the agent's description of what it clicked is a claim. A test is a file in tests/ that npx playwright test runs, and that fails when the feature is broken. That's the evidence.",
                plain: "Exploring is looking. Testing is a check that runs every time.",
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
                prompt: "Which of these is exploring, and which is a real test?",
                groupA: "Exploring",
                itemsA: "The agent clicks through checkout and describes it\nThe agent reads the labels on the login page\nThe agent says \"the discount worked when I tried it\"",
                groupB: "A real test",
                itemsB: "tests/checkout.spec.ts, run by npx playwright test\nA CI run that runs every spec file\nA spec file that fails when the discount bug is switched on",
                explanation: "If it can't run again on its own and fail when the feature breaks, it isn't a test.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "When has someone on your team said \"I checked it, it works\" after trying something once? What would have made it a real check?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "The agent clicked through checkout using MCP and says the discount works. What does Sam have?",
          options: ["A passing test", "A claim from one run, with nothing that can run again", "A test report", "A CI result"],
          correct: 1,
          explanation: "Exploring leaves no test behind. It's useful information, but it's the agent's claim, not evidence from the test runner.",
        },
        {
          prompt: "What is MCP exploring good for?",
          options: [
            "Replacing the test suite",
            "Learning the real pages, labels and flows before planning or writing tests",
            "Proving a release is safe",
            "Approving pull requests",
          ],
          correct: 1,
          explanation: "Exploring helps the agent plan and write from the real app. The tests themselves still have to be spec files.",
        },
        {
          prompt: "Which of these counts as evidence that the discount feature works?",
          options: [
            "The agent's summary of what it clicked",
            "A spec file in tests/ that passes when run by npx playwright test",
            "A screenshot the agent described",
            "The agent saying it tried three codes",
          ],
          correct: 1,
          explanation: "Tools verify. A spec file run by the test runner is evidence, and it can run again tomorrow.",
        },
        {
          prompt: "Why does a real test matter more next week than the agent's click-through today?",
          options: [
            "It doesn't: they're the same",
            "The test runs again after every change and fails if the feature breaks",
            "Tests are faster than agents",
            "The agent forgets how to click",
          ],
          correct: 1,
          explanation: "Features break when code changes. A test that runs every time catches it; a one-off click-through can't.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Playwright's planner, generator and healer",
      summary: "One command adds three ready-made test agents to your project.",
      minutes: 8,
      steps: [
        {
          title: "Don't start from scratch",
          intro: "Playwright already ships agents for testing.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam is about to write three subagents from an empty file. Lee stops them. \"Playwright comes with test agents now. One command adds them.\"\n\n" +
                  "Recent versions of Playwright include three agent definitions made for testing: a planner, a generator and a healer.",
              },
            },
            {
              kind: "glossary",
              fields: {
                title: "Playwright's three test agents",
                terms:
                  "Planner: explores the app and writes a Markdown test plan in the specs folder.\n" +
                  "Generator: turns a test plan into Playwright test files in the tests folder. In this course we call it the writer.\n" +
                  "Healer: runs failing tests, works out why, and changes the test until it passes.",
              },
            },
          ],
        },
        {
          title: "Add them",
          intro: "Run this in your brightcart-tests folder.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Add Playwright's agents for Claude Code",
                commands: "npx playwright init-agents --loop=claude",
                output: "🤖 .claude/agents/playwright-test-generator.md - agent definition\n🤖 .claude/agents/playwright-test-healer.md - agent definition\n🤖 .claude/agents/playwright-test-planner.md - agent definition\n🔧 .mcp.json - mcp configuration\n✅ Done.",
                caption: "The --loop=claude part sets the agents up for Claude Code. It also adds a specs folder, a seed test and an .mcp.json file that gives the agents their own Playwright browser tools. Run it again whenever you update Playwright.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Then check what was added",
                steps:
                  "Look in the .claude/agents folder: you'll see playwright-test-planner.md, playwright-test-generator.md and playwright-test-healer.md\n" +
                  "Open each one and read its description and rules\n" +
                  "Start Claude Code and ask: \"Which subagents do you have?\"\n" +
                  "Commit the new files, so the team gets them too",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "The files are yours. You can read them, change their rules and review those changes like any other code. Reading them first is the best way to learn what each agent will do.",
              },
            },
          ],
        },
        {
          title: "How this course uses them",
          intro: "Two of Playwright's, plus one of our own.",
          blocks: [
            {
              kind: "steps",
              fields: {
                title: "Sam's agent team",
                steps:
                  "Planner (from Playwright): explores and writes the test plan\n" +
                  "Writer (Playwright's generator): turns the approved plan into tests\n" +
                  "Reviewer (our own): checks the tests against the Brightcart checklist",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "The healer is useful, but it needs firm limits, so it gets its own unit in Chapter 5.",
                body: "A healer that fixes a broken locator saves time. A healer that weakens an assertion hides a bug. You'll set exactly what it may and may not touch in Chapter 5, when you learn to keep agents honest.",
                plain: "Fixing a locator is fine. Fixing the check is not.",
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
                prompt: "Put Sam's agent team in the order they do their work.",
                items: "Planner writes the test plan\nSam approves the plan\nWriter turns the plan into tests\nReviewer checks the tests",
                explanation: "Each agent works on what the one before it produced, and a person approves the plan before any test is written.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Why might it be safer to start from Playwright's agents and change them, rather than writing your own from nothing?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What does npx playwright init-agents --loop=claude do?",
          options: [
            "Runs all the tests",
            "Adds Playwright's planner, generator and healer agent definitions to the project",
            "Installs Claude Code",
            "Deletes old tests",
          ],
          correct: 1,
          explanation: "It adds three ready-made agent files, set up for Claude Code, that you can read and change.",
        },
        {
          prompt: "Which agent turns an approved test plan into test files?",
          options: ["The planner", "The generator, which we call the writer", "The healer", "The reviewer"],
          correct: 1,
          explanation: "The planner writes the plan; the generator (our writer) turns it into tests in tests/.",
        },
        {
          prompt: "Why does the healer need firm limits?",
          options: [
            "It's slow",
            "It might \"fix\" a failing test by weakening the check, hiding a real bug",
            "It can't read test files",
            "It only works at night",
          ],
          correct: 1,
          explanation: "Healing a broken locator is helpful. Removing or weakening an assertion to turn a run green is exactly the mistake from Chapter 1.",
        },
        {
          prompt: "Sam ran init-agents. What should they do before using the new agents?",
          options: [
            "Nothing: they're ready and correct",
            "Read each agent file to see what it will do",
            "Delete the healer",
            "Turn off the test runner",
          ],
          correct: 1,
          explanation: "The agent files are your team's rules. Read them first, so you know what each agent may do before it touches your project.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "The planner: from requirement to test plan",
      summary: "The planner explores the app and writes a Markdown test plan, which you approve or correct before any test is written.",
      minutes: 10,
      steps: [
        {
          title: "A plan first",
          intro: "Jordan has a new requirement for Sam.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Jordan forwards a requirement: \"Customers can apply one discount code at checkout. Valid codes lower the total. Expired or unknown codes show an error.\"\n\n" +
                  "This time Sam doesn't ask for tests. Sam asks the planner for a plan.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "A test plan in plain words is the cheapest place to catch a mistake.",
                body:
                  "The planner reads the requirement, explores the demo site through MCP and writes a Markdown file in specs/. Each scenario has its steps and what should happen.\n\n" +
                  "You can read a plan in two minutes. If something's missing or wrong, you fix one line of text, not five test files.",
                plain: "Fix the recipe before anyone starts cooking.",
              },
            },
          ],
        },
        {
          title: "Ask the planner",
          intro: "Give it the requirement and where to look.",
          blocks: [
            {
              kind: "ai_reply",
              fields: {
                tool: "AI agent",
                asker: "Sam",
                prompt: "Use the playwright-test-planner agent. Requirement: customers can apply one discount code at checkout; valid codes lower the total; expired or unknown codes show an error. Explore checkout on the demo site and save the plan in specs/discount-code.md.",
                reply: "I explored the checkout page and saved a plan with 4 scenarios in specs/discount-code.md: valid code, expired code, unknown code, and removing a code.",
                note: "The plan is a draft. Nothing is tested yet. Sam reads it next.",
              },
            },
            {
              kind: "code",
              fields: {
                title: "specs/discount-code.md",
                language: "Markdown",
                code:
                  "# Discount code at checkout\n" +
                  "\n" +
                  "## 1. A valid code lowers the total\n" +
                  "1. Add the desk lamp to the basket and go to checkout\n" +
                  "2. Type SAVE10 in \"Discount code\" and click Apply\n" +
                  "Expected: \"Code applied\" shows, and the total drops by 10%\n" +
                  "\n" +
                  "## 2. An expired code shows an error\n" +
                  "1. Go to checkout with an item in the basket\n" +
                  "2. Type OLD20 and click Apply\n" +
                  "Expected: \"This code has expired\", and the total doesn't change\n" +
                  "\n" +
                  "## 3. An unknown code shows an error\n" +
                  "1. Type NOTACODE and click Apply\n" +
                  "Expected: \"We don't recognise that code\", total unchanged\n" +
                  "\n" +
                  "## 4. Removing a code restores the total\n" +
                  "1. Apply SAVE10, then click Remove\n" +
                  "Expected: the total goes back to the full price",
                caption: "The planner's draft. Read it like a colleague's work.",
              },
            },
          ],
        },
        {
          title: "Review the plan",
          intro: "What's missing?",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "Sam reads the plan against the requirement. Four good scenarios. But the requirement says \"one discount code\". What happens if a customer tries a second code? The plan doesn't say.\n\n" +
                  "Sam adds a fifth scenario, asks Jordan what should happen, and writes the answer in: the second code replaces the first. Then Sam approves the plan.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Questions to ask of every plan",
                steps:
                  "Does every sentence of the requirement have a scenario?\n" +
                  "Is there a scenario for each error, not just the happy path?\n" +
                  "Is every \"Expected\" line something a test can check?\n" +
                  "Are the steps using real labels from the page?\n" +
                  "Is anything in the plan not in the requirement? Ask about it",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "If the requirement is unclear, don't let the planner decide. It will pick an answer and write it as if it were fact. Ask the person who owns the requirement, then write their answer into the plan.",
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
                prompt: "A plan scenario says: \"Expected: the checkout works properly.\" What's wrong with it?",
                option1: "Nothing, it's clear enough",
                option2: "A test can't check \"works properly\": it needs a specific result, like a message or a total",
                option3: "It's too short",
                correct: "2",
                explanation: "Every \"Expected\" line should be something a test can assert, such as \"Code applied\" showing or the total dropping by 10%.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Think of a bug that reached customers in a project you know. Would it have been caught by reading a plan before the tests were written?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Where does the planner save its test plan in Sam's project?",
          options: ["In tests/", "In specs/, as a Markdown file", "In CLAUDE.md", "It doesn't save it"],
          correct: 1,
          explanation: "Plans are Markdown files in specs/, so you can read, correct and approve them before any test is written.",
        },
        {
          prompt: "Why approve the plan before the writer starts?",
          options: [
            "It's a company rule with no real reason",
            "Fixing a line of plan is much cheaper than fixing wrong tests later",
            "The writer can't read plans",
            "Plans run faster than tests",
          ],
          correct: 1,
          explanation: "A wrong or missing scenario is quick to fix in plain words. Once it's spread across test files, it's slower to find and fix.",
        },
        {
          prompt: "The requirement says \"one discount code\" but the plan has no scenario for trying a second one. What should Sam do?",
          options: [
            "Approve it: the planner knows best",
            "Ask the requirement's owner what should happen, then add a scenario",
            "Let the writer decide when it writes the tests",
            "Remove \"one\" from the requirement",
          ],
          correct: 1,
          explanation: "Gaps in the requirement are a person's decision. Ask, write the answer down, then add it to the plan.",
        },
        {
          prompt: "Which is a good \"Expected\" line for a test plan?",
          options: [
            "Everything looks fine",
            "The total drops by 10% and \"Code applied\" shows",
            "The customer is happy",
            "No problems",
          ],
          correct: 1,
          explanation: "A good expected result is specific enough for a test to check with an assertion.",
        },
        {
          prompt: "What did the planner use to write its steps with real labels, like \"Discount code\"?",
          options: ["It guessed", "It explored the demo site through Playwright MCP", "It read the database", "Lee told it"],
          correct: 1,
          explanation: "The planner explores the real pages through MCP, so the plan uses labels and buttons that actually exist.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "The writer: from plan to test files",
      summary: "The writer turns the approved plan into Playwright tests, checking each locator against the live page.",
      minutes: 10,
      steps: [
        {
          title: "Only from the approved plan",
          intro: "The writer's job is narrow on purpose.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "With the plan approved, Sam asks the writer to turn specs/discount-code.md into tests.\n\n" +
                  "The writer has one job: write tests for what the plan says. Not more scenarios, not fewer. If it thinks the plan is missing something, it should say so, not quietly add it.",
              },
            },
            {
              kind: "explain",
              fields: {
                idea: "The writer works from the approved plan and checks every locator in the live page.",
                body:
                  "As it writes each step, the writer uses MCP to look at the real page and pick a stable locator: a role and name, a label, or a data-testid. It follows the house style in CLAUDE.md and uses your page objects.\n\n" +
                  "Then it runs the new tests with npx playwright test, so the result comes from the test runner, not from the agent.",
                plain: "Write what was agreed, using what's really on the page.",
              },
            },
          ],
        },
        {
          title: "What the writer produces",
          intro: "One scenario from the plan, as a test.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "tests/discount-code.spec.ts",
                language: "TypeScript",
                code:
                  "import { test, expect } from '@playwright/test';\n" +
                  "\n" +
                  "// Plan: specs/discount-code.md, scenario 2\n" +
                  "test('an expired code shows an error and keeps the total', async ({ page }) => {\n" +
                  "  await page.goto('/products/desk-lamp');\n" +
                  "  await page.getByRole('button', { name: 'Add to basket' }).click();\n" +
                  "  await page.goto('/checkout');\n" +
                  "  const total = page.getByTestId('order-total');\n" +
                  "  const before = await total.textContent();\n" +
                  "\n" +
                  "  await page.getByLabel('Discount code').fill('OLD20');\n" +
                  "  await page.getByRole('button', { name: 'Apply' }).click();\n" +
                  "\n" +
                  "  await expect(page.getByRole('alert')).toHaveText('This code has expired');\n" +
                  "  await expect(total).toHaveText(before ?? '');\n" +
                  "});",
                caption: "Real locators from the page, a comment linking back to the plan, and two checks that match the plan's \"Expected\" line.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Ask the writer to name the plan scenario in a comment above each test. Then anyone can check that every scenario has a test, and every test has a scenario.",
              },
            },
          ],
        },
        {
          title: "Run it yourself",
          intro: "The writer says it passed. Check.",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "Run just the new tests",
                commands: "npx playwright test tests/discount-code.spec.ts",
                output: "Running 5 tests using 5 workers\n  5 passed (6.1s)",
                caption: "The test runner's result is the evidence. The agent's summary is not.",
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
                prompt: "The plan has 5 scenarios. The writer produced 7 tests and says: \"I added two extra cases I thought were useful.\" What do you do?",
                option1: "Keep them all: more tests is better",
                response1: "Not without checking. Extra tests that aren't in the plan haven't been approved, and may test things nobody agreed on.",
                option2: "Look at the two extras, and add them to the plan if they're right",
                response2: "Yes. If they're good ideas, update the plan and approve them. The plan and the tests should always match.",
                option3: "Delete the whole file and start again",
                response3: "Too much. The five planned tests may be fine. Just decide about the two extras.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Why is a narrow job, \"write only what the plan says\", safer for an agent than a broad one like \"test the checkout\"?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "What should the writer work from?",
          options: ["Its own ideas about the app", "The approved plan in specs/", "The last test it wrote", "Lee's code"],
          correct: 1,
          explanation: "The writer turns what was agreed into tests. Anything new goes back into the plan for approval first.",
        },
        {
          prompt: "Why does the writer check each locator in the live page through MCP?",
          options: [
            "To make the test slower",
            "So it uses labels, roles and test ids that really exist, instead of guessing",
            "To take screenshots",
            "Because the plan has no steps",
          ],
          correct: 1,
          explanation: "Checking the real page avoids made-up locators, the first failure mode from Chapter 1.",
        },
        {
          prompt: "The writer says \"all 5 tests pass\". What makes that believable?",
          options: [
            "The agent sounds confident",
            "Running npx playwright test and reading the test runner's result",
            "The tests have good names",
            "The plan was approved",
          ],
          correct: 1,
          explanation: "Tools verify. The test runner's output is the evidence.",
        },
        {
          prompt: "Why put a comment naming the plan scenario above each test?",
          options: [
            "Comments make tests run faster",
            "So anyone can match tests to scenarios and spot gaps or extras",
            "Playwright needs it",
            "To hide the test from the reviewer",
          ],
          correct: 1,
          explanation: "Matching tests to the plan makes it easy to see a missing scenario or an unplanned test.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "The reviewer: your own checklist agent",
      summary: "Write a reviewer agent that checks every test for the flaws you found in Chapter 1.",
      minutes: 10,
      steps: [
        {
          title: "A second pair of eyes",
          intro: "The writer shouldn't mark its own homework.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "The tests pass. But in Chapter 1, forty tests passed too, and test 12 checked nothing.\n\n" +
                  "Sam wants every new test checked for the same flaws, every time, before a person reviews it. That's the reviewer's job. Playwright doesn't ship one, so Sam writes it.",
              },
            },
          ],
        },
        {
          title: "The checklist",
          intro: "Straight from the Chapter 1 lab.",
          blocks: [
            {
              kind: "glossary",
              fields: {
                title: "What the reviewer looks for",
                terms:
                  "No check: the test never uses expect.\n" +
                  "A check that can't fail: it checks something is visible, not that it's right.\n" +
                  "A made-up locator: a test id or name the page doesn't have.\n" +
                  "A skipped test: test.skip or test.fixme with no written reason.\n" +
                  "A swallowed failure: try and catch around a check.\n" +
                  "A fixed wait: page.waitForTimeout instead of waiting for something real.\n" +
                  "A fragile locator: long CSS or XPath paths instead of roles, labels or test ids.",
              },
            },
          ],
        },
        {
          title: "Write the reviewer",
          intro: "One file in .claude/agents.",
          blocks: [
            {
              kind: "code",
              fields: {
                title: ".claude/agents/reviewer.md",
                language: "Markdown",
                code:
                  "---\n" +
                  "name: reviewer\n" +
                  "description: Reviews Playwright tests for the Brightcart checklist. Use after the writer adds or changes tests, before a person reviews them.\n" +
                  "tools: Read, Grep, Glob\n" +
                  "---\n" +
                  "\n" +
                  "You review test files. You never edit them.\n" +
                  "\n" +
                  "Check every test against this list:\n" +
                  "\n" +
                  "1. It has at least one expect that checks the result the test is about.\n" +
                  "2. No check that can't fail, such as only checking the page body is visible.\n" +
                  "3. Every locator uses a role, label, text or data-testid that exists on the page.\n" +
                  "4. No test.skip or test.fixme without a written reason.\n" +
                  "5. No try and catch around an expect.\n" +
                  "6. No page.waitForTimeout.\n" +
                  "7. No long CSS or XPath locators.\n" +
                  "8. A comment names the plan scenario in specs/ that the test covers.\n" +
                  "\n" +
                  "Report each problem as: file, line, checklist number, what to change.\n" +
                  "End with a count: tests reviewed, tests with problems.\n" +
                  "If a test has no problems, say so. Never say a test passes: only the test runner decides that.",
                caption: "Read-only tools, a numbered checklist and a fixed way to report.",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "warning",
                body: "The reviewer helps you, it doesn't replace you. It can miss things, and it can't tell whether the plan was right. You still read the tests and approve the merge: people decide.",
              },
            },
          ],
        },
        {
          title: "Try it yourself",
          blocks: [
            {
              kind: "spot",
              fields: {
                prompt: "This is part of a reviewer's instructions. Tap the 2 rules that would make it a worse reviewer.",
                text:
                  "Check every test against the checklist. [If you find a problem, fix it in the test file.|A reviewer that edits can hide problems instead of reporting them. It should report and leave the fixing to the writer or a person.] Report each problem with the file and line. [If the tests passed when you ran them, mark the review as approved.|Passing isn't the reviewer's call, and approving is a person's job. The reviewer only reports against the checklist.]",
                explanation: "Keep the reviewer read-only and report-only. Agents draft, tools verify, people decide.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "What's one more item your own team would add to the reviewer's checklist?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "Why does Sam want a separate reviewer instead of asking the writer to check its own tests?",
          options: [
            "The writer is too slow",
            "An agent checking its own work tends to miss its own mistakes",
            "Reviewers are free",
            "The writer can't read files",
          ],
          correct: 1,
          explanation: "A separate reviewer with a fixed checklist gives a second, independent look before a person reviews.",
        },
        {
          prompt: "A test uses page.waitForTimeout(3000). Which checklist item does that break?",
          options: ["No check", "A fixed wait", "A skipped test", "A made-up locator"],
          correct: 1,
          explanation: "Fixed waits make tests slow and flaky. Playwright already waits for elements and for expect checks.",
        },
        {
          prompt: "The reviewer finds a test with no expect. What should it do?",
          options: [
            "Add an expect itself",
            "Report the file, line and checklist number, and leave the test unchanged",
            "Delete the test",
            "Mark it as passed",
          ],
          correct: 1,
          explanation: "The reviewer reports; it never edits. That's why it only has reading tools.",
        },
        {
          prompt: "The reviewer reports \"no problems found\". Can Sam merge?",
          options: [
            "Yes, the reviewer approved it",
            "Not yet: the tests must pass in the test runner, and a person still reviews and approves",
            "Only if Lee agrees",
            "Yes, if it's Friday",
          ],
          correct: 1,
          explanation: "The reviewer is one check, not the decision. Tools verify, and people decide.",
        },
      ],
    },

    // -----------------------------------------------------------------------
    {
      title: "Lab: run your agent team on one Brightcart feature",
      summary: "Add the planner, writer and reviewer to your repo and take one feature from requirement to reviewed tests.",
      minutes: 15,
      computerOnly: true,
      steps: [
        {
          title: "What you'll do",
          intro: "Your turn to run the team Sam built.",
          blocks: [
            {
              kind: "text",
              fields: {
                body:
                  "In this lab you'll take one Brightcart feature, the discount code at checkout, from requirement to reviewed tests, using three agents. You'll need your brightcart-tests repo from Chapter 3, Claude Code, and the Brightcart demo site's address from the starter repo's README.\n\n" +
                  "Keep the Buggle rule in front of you: agents draft, tools verify, people decide. You approve the plan, the test runner says pass or fail, and you read the review.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "The plan for this lab",
                steps:
                  "Connect Playwright MCP and add Playwright's agents\n" +
                  "Add your own reviewer agent\n" +
                  "Ask the planner for a plan, then review and approve it\n" +
                  "Ask the writer for tests, then run them yourself\n" +
                  "Ask the reviewer to check them, and act on what it finds",
              },
            },
          ],
        },
        {
          title: "1. Set up the team",
          blocks: [
            {
              kind: "terminal",
              fields: {
                title: "In your brightcart-tests folder",
                commands: "claude mcp add playwright -- npx @playwright/mcp@latest\nnpx playwright init-agents --loop=claude",
                caption: "The first adds the browser. The second adds Playwright's planner, generator and healer.",
              },
            },
            {
              kind: "text",
              fields: {
                body: "Now create .claude/agents/reviewer.md and paste in the reviewer from the previous unit. Add the checklist to your CLAUDE.md too, so the writer knows the rules it will be reviewed against.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Check before you go on",
                steps:
                  "Start Claude Code by typing claude\n" +
                  "Type /mcp and check playwright is listed (or run claude mcp list from the terminal)\n" +
                  "Ask \"Which subagents do you have?\" and check you see the planner, the generator and your reviewer",
              },
            },
          ],
        },
        {
          title: "2. Plan, and approve the plan",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "Your request to Claude Code",
                language: "Text",
                code:
                  "Use the playwright-test-planner agent.\n" +
                  "Requirement: customers can apply one discount code at checkout.\n" +
                  "Valid codes lower the total. Expired or unknown codes show an error.\n" +
                  "Explore checkout on the demo site (BASE_URL in .env).\n" +
                  "Save the plan in specs/discount-code.md.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Review the plan",
                steps:
                  "Open specs/discount-code.md\n" +
                  "Check every part of the requirement has a scenario\n" +
                  "Check every \"Expected\" line is specific enough to test\n" +
                  "Add anything missing, like trying a second code\n" +
                  "Only then move on: you've approved the plan",
              },
            },
          ],
        },
        {
          title: "3. Write, then run",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "Your request to Claude Code",
                language: "Text",
                code:
                  "Use the playwright-test-generator agent to write tests for specs/discount-code.md.\n" +
                  "Write only the scenarios in the plan.\n" +
                  "Put a comment naming the scenario above each test.\n" +
                  "Save them in tests/discount-code.spec.ts.",
              },
            },
            {
              kind: "terminal",
              fields: {
                title: "Run the tests yourself",
                commands: "npx playwright test tests/discount-code.spec.ts",
                output: "Running 5 tests using 5 workers\n  5 passed (6.1s)",
                caption: "Your numbers may differ. What matters is that the result comes from the test runner.",
              },
            },
          ],
        },
        {
          title: "4. Review",
          blocks: [
            {
              kind: "code",
              fields: {
                title: "Your request to Claude Code",
                language: "Text",
                code: "Use the reviewer agent to review tests/discount-code.spec.ts.",
              },
            },
            {
              kind: "steps",
              fields: {
                title: "Act on the review",
                steps:
                  "Read every problem the reviewer reports\n" +
                  "Check each one yourself in the test file\n" +
                  "Ask the writer to fix real problems, then run the tests again\n" +
                  "Read the final tests yourself before you commit them",
              },
            },
            {
              kind: "tip",
              fields: {
                tone: "tip",
                body: "Commit the agent files, the plan and the tests together. In Chapter 5 you'll switch on the discount bug on the bug switches page and prove these tests catch it.",
              },
            },
          ],
        },
        {
          title: "Think about it",
          blocks: [
            {
              kind: "reflection",
              fields: { prompt: "Where did you change the agents' work: the plan, the tests or the review? What does that tell you about where to look most carefully next time?" },
            },
          ],
        },
      ],
      check: [
        {
          prompt: "You ask Claude Code which subagents it has, and your reviewer isn't listed. What's the most likely cause?",
          options: [
            "Claude Code doesn't support reviewers",
            "The file isn't in .claude/agents, or its front matter is missing or broken",
            "The tests haven't run yet",
            "Playwright MCP isn't connected",
          ],
          correct: 1,
          explanation: "Subagents are found by their files in .claude/agents. Check the file's location and the front matter between the two lines of dashes.",
        },
        {
          prompt: "The planner's plan has no scenario for an expired code. What do you do before asking the writer for tests?",
          options: [
            "Nothing: the writer will add it",
            "Add the scenario to the plan, then approve it",
            "Ask the reviewer to fix the plan",
            "Skip expired codes",
          ],
          correct: 1,
          explanation: "You approve the plan before tests are written. Missing scenarios go into the plan, not into the writer's imagination.",
        },
        {
          prompt: "The writer says \"5 tests written, all passing\". What's your next step?",
          options: [
            "Commit them straight away",
            "Run npx playwright test yourself and read the result",
            "Ask the writer if it's sure",
            "Delete the plan",
          ],
          correct: 1,
          explanation: "The test runner decides whether tests pass, not the agent.",
        },
        {
          prompt: "The reviewer reports a page.waitForTimeout(5000) in one test. What should happen?",
          options: [
            "The reviewer fixes it",
            "You check it, ask the writer to replace it with a real wait, then run the tests again",
            "Ignore it: the test passes",
            "Make the wait longer",
          ],
          correct: 1,
          explanation: "The reviewer reports, the writer fixes, the test runner verifies and you decide. Playwright's expect already waits for the right thing.",
        },
      ],
    },
  ],
};
