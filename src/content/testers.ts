/**
 * AI for Testers: the Deep Dive course from the course blueprint. Until it is
 * published in the lesson builder, the Deep Dive shows it as coming soon,
 * with these chapters.
 */
export const AI_FOR_TESTERS = {
  title: "AI for Testers",
  summary:
    "Run AI agents that plan, write and review Playwright tests, while you stay in charge of what gets merged. Ends with a real project you can walk through in any interview.",
  freeChapters: 1,
  chapters: [
    "Why testing is changing",
    "Set up your workbench",
    "Build a framework agents can work in",
    "Your first agent team",
    "Keep agents honest",
    "CI and pull requests",
    "Capstone, from requirement to pull request",
  ],
} as const;

/** Whether a Deep Dive course is the published AI for Testers course. */
export const isAiForTesters = (title: string) => title.trim().toLowerCase() === AI_FOR_TESTERS.title.toLowerCase();
