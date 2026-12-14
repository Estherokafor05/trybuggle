// The Career Visibility Playbook's words, taken from
// content/career-visibility-playbook.md (the source; edit it there first).
// tests/playbook-content.test.mjs checks that every sentence here appears in
// that file, so the app never says something the playbook doesn't.
import type { Area, Tool } from "@/lib/playbook/schema";

export const BASE = "/career-visibility-playbook";

export const meta = {
  title: "Career Visibility Playbook",
  from: "A free playbook from Buggle Learn",
  credit: "Original concept and method by estyet.",
};

export const welcome = {
  promise:
    "This playbook walks you through 9 steps that make your work visible to the people who hire, promote and refer you, and to the AI tools they now use to find candidates. Fill it in and you will have a clear positioning statement, a proof-of-work portfolio, an online presence that humans and AI both understand, and a 90-day plan to launch it.",
  whoFor: {
    label: "Who it is for.",
    text: "Intermediate and senior professionals (roughly 5+ years of experience) whose work is good but known only inside their team or company. It also works for people changing roles, returning to work, or preparing to go independent.",
  },
  why: [
    "Recruiters increasingly search with AI sourcing tools, and hiring managers ask ChatGPT, Gemini, Perplexity or Copilot about candidates. If your expertise is not written down clearly in public, those tools cannot surface you, however good you are.",
    "Most senior roles are filled through referrals and warm introductions before they are ever advertised, so build your network before you need it.",
  ],
  how: [
    "Do a rough first pass of every step in one afternoon (about 3 hours). Rough is fine.",
    "Pick the two steps where you are weakest and spend one week on each.",
    "Follow the 90-day posting plan in Step 6 and review your progress with Step 9.",
  ],
  coreIdea: {
    label: "The core idea.",
    text: "Visibility is not self-promotion. It is making it easy for the right people to understand three things: what problems you solve, the proof that you solve them, and how to reach you. Every step below serves one of those three.",
  },
};

export type StepInfo = { n: number; title: string; intro: string };

export const steps: StepInfo[] = [
  { n: 1, title: "Audit your visibility today", intro: "Paste what people find when they look you up. Get two ways to make your work easier to find and understand." },
  {
    n: 2,
    title: "Define your positioning and narrative",
    intro:
      "Your positioning is the one sentence everything else repeats. Without it, your profile, posts and conversations each say something slightly different, and neither people nor AI tools can work out what you are known for.",
  },
  {
    n: 3,
    title: "Build your proof-of-work portfolio",
    intro:
      "Claims are cheap and AI makes polished claims cheaper still, so proof is now what sets you apart. Aim for 3 to 5 public case studies that show how you think, not only what you achieved.",
  },
  {
    n: 4,
    title: "Set up your LinkedIn and online presence",
    intro:
      "Your profiles are your shopfront: when someone hears your name, this is where they check you. Get LinkedIn right first, then add one place on the web that you own.",
  },
  {
    n: 5,
    title: "Make yourself findable by AI",
    intro:
      "In plain terms: when a recruiter or hiring manager asks an AI tool to find or describe someone like you, you want the AI to name you and describe you correctly.",
  },
  {
    n: 6,
    title: "Build a sustainable content engine",
    intro:
      "This is where visibility really happens. Updated profiles make you findable; showing up consistently and talking about what you know is what makes people remember you.",
  },
  {
    n: 7,
    title: "Grow your network on purpose",
    intro:
      "Build real connections with people in your domain, especially managers and peers, and with the companies you want to work for.",
  },
  {
    n: 8,
    title: "Earn external credibility through speaking and media",
    intro:
      "Being chosen by someone else (an event, a podcast, a publication) is the strongest visibility signal there is. It tells humans you are trusted, and it creates the third-party mentions that AI tools rely on (Step 5.2).",
  },
  {
    n: 9,
    title: "Measure and review",
    intro:
      "Track a few signals that show whether the right people are finding you, not vanity numbers. Record them at the start (Day 0) and every 30 days, then review every quarter.",
  },
];

export const stepOne = {
  areas: [
    { id: "positioning", label: "Positioning", target: "A stranger can say what you do and for whom after reading one line" },
    { id: "proof", label: "Proof of work", target: "3+ public, specific examples of results you delivered" },
    { id: "linkedin", label: "LinkedIn profile", target: "Complete, keyword-rich, recent activity, recommendations" },
    { id: "online", label: "Other online presence", target: "A personal site, portfolio, GitHub, Substack or similar that you own" },
    { id: "ai", label: "AI findability", target: "ChatGPT or Perplexity describes you accurately when asked" },
    { id: "content", label: "Content", target: "You publish something useful at least twice a month" },
    { id: "network", label: "Network", target: "People outside your company would refer you without being asked" },
    { id: "speaking", label: "Speaking and media", target: "You have spoken, been quoted or appeared on a podcast in the last 12 months" },
  ] satisfies { id: Area; label: string; target: string }[],
  searchTest: {
    label: "Run the search test.",
    question: "Who is [your name], [your role] in [your city]?",
  },
  tools: [
    { id: "google", name: "Google", search: "https://www.google.com/search?q=" },
    { id: "linkedin", name: "LinkedIn", search: "https://www.linkedin.com/search/results/all/?keywords=" },
    { id: "chatgpt", name: "ChatGPT", open: "https://chatgpt.com/" },
    { id: "gemini", name: "Gemini", open: "https://gemini.google.com/app" },
    { id: "perplexity", name: "Perplexity", open: "https://www.perplexity.ai/" },
    { id: "copilot", name: "Copilot", open: "https://copilot.microsoft.com/" },
  ] satisfies ({ id: Tool; name: string } & ({ search: string } | { open: string }))[],
  yourAnswer: "Your answer",
  searchAnswer: "What did the search test show? What was missing or wrong?",
  stuck: {
    label: "If you are stuck, ask yourself:",
    questions: [
      "When someone was last hired or promoted ahead of you, what did people know about them that they did not know about you?",
      "If a recruiter had 30 seconds to understand you, what would they find?",
      "Who outside your current employer could describe your best work?",
    ],
  },
};

export const stepTwo = {
  problem: {
    label: "2.1 Your problem and audience.",
    text: "Which problem do you solve, and for whom? Be narrower than feels comfortable. \"Product manager\" is a job title; \"I take B2B fintech products from pilot to first $1M in revenue\" is a position.",
  },
  evidence: {
    label: "2.2 Your evidence.",
    text: "List the 3 to 5 results you are proudest of. Add a number to each where you can (money, time, users, people, risk).",
  },
  advantage: {
    label: "2.3 Your unfair advantage.",
    text: "What combination of experience, industry, geography or skill do few others have? Senior professionals often find their edge in a mix, such as \"engineer who now leads compliance\" or \"HR leader who built AI hiring tools\".",
  },
  statement: {
    label: "2.4 Your positioning statement.",
    text: "Fill in the blanks:",
    template: "I help [audience] to [outcome] by [how you do it]. I have done this at [proof].",
  },
  topics: {
    label: "2.5 Your 3 core topics.",
    text: "Pick the three themes you want to be known for. Every post, talk and profile section should map to one of them. These also become the keywords AI tools associate with you.",
  },
  story: {
    label: "2.6 Your career story in 60 seconds.",
    text: "Write the short version you would say at an event: where you started, the turning point, what you do now, and where you are heading.",
  },
  stuck: {
    label: "If you are stuck, ask yourself:",
    questions: [
      "What do colleagues come to you for that they don't go to others for?",
      "Which problems would you happily work on for free?",
      "What would your best former manager say is your superpower? Ask them.",
    ],
  },
};

/** Short wording for the app, from the "App text" section of the playbook file. */
export const ui = {
  audit: {
    evidence: "What did you find?",
    help: "How do I find my results?",
    hint: "Paste a search result, your LinkedIn About section or an AI assistant’s answer. One example is enough.",
    example: "For example, Google shows my old job title and a talk I gave in 2023.",
    privacy: "When you select Analyse my visibility, Buggle sends only the text in this box to Anthropic’s Claude. Remove private details first.",
    guide: "Look up your name and role, then paste the text you find here. If nothing comes up, tell us where you searched.",
    busy: "Analysing your visibility…",
    heading: "Two areas to improve",
    edit: "Edit my results",
    manual: "Continue without AI",
    manualHint: "Write one thing you want people to find more easily.",
    failed: "We couldn’t analyse your results. Your text is still here. Try again or continue without AI.",
    retry: "Retry saving",
    signIn: "Your session has expired. Sign in again to analyse your results.",
    tooLong: "Shorten your text to 20,000 characters or fewer.",
    prior: "Your previous notes",
    ready: "Your analysis is ready.",
  },
  ai: {
    action2: "Second area and next action",
    action1: "First area and next action",
    label: "Optional AI help",
    position: "Turn your results into a career story",
    positionHint: "Use your answers above to draft your positioning statement, three core topics and a 60-second story.",
    positionNeed: "Add your problem and audience in 2.1 and at least one result in 2.2 first.",
    privacy: "Generating a draft sends the answers listed here to Anthropic’s Claude. Remove names and private details from your text first. You can finish this step without AI.",
    preview: "Review what you’ll share",
    busy: "Writing your draft…",
    review: "Review your draft",
    check: "Check every detail. Edit the suggestions and select what to use. Existing answers start unchecked.",
    apply: "Use selected answers",
    dismiss: "Discard draft",
    done: "Selected answers added. You can edit them in the form.",
    failed: "AI help is unavailable right now. Your answers are unchanged. Try again later or keep writing.",
    limit: "You’ve reached the hourly AI limit. You can keep writing and try again later.",
    changed: "Your answers have changed. Generate a fresh draft to use the new details.",
    story: "Career story",
    problem: "Problem and audience",
    advantage: "Your advantage",
    existing: "Current answer",
    use: "Use suggestion",
    long: "Shorten your answers before generating a draft.",
    intro: "Get two areas to improve from your search results, then draft your career story.",
    first: "Analyse my visibility",
    second: "Draft my story and statement",
    proofHint: "Add a real organisation or setting for your proof.",
    again: "Generate again",
    step1: "See what people find",
    step2: "Put your work into words",
    example: "Example",
    sample1: "Your search results show your old role. Update the headline on your public profile first.",
    sample2: "I help payments teams release with confidence by testing the riskiest customer journeys first.",
  },
  whyHeading: "Why visibility matters now",
  howHeading: "How the app works",
  howMilestones:
    "9 milestones. Each step unlocks when you finish the one before, and you can always go back to change a finished step.",
  howSaving: "Your answers save as you type. You decide whether to share them for AI help.",
  start: "Start Step 1",
  continue: "Continue my playbook",
  signUp: "Create a free account to start",
  logIn: "Already have an account? Log in",
  milestones: "Your 9 milestones",
  stepOf: "Step [n] of 9",
  complete: "Complete",
  open: "Open",
  locked: "Locked",
  doneOf: "[done] of 9 steps complete",
  saving: "Saving…",
  saved: "Saved",
  offline: "You're offline. Your changes are saved on this device and will sync when you're back online.",
  saveFailed: "We couldn't save your last change. We'll keep trying.",
  details: "Your details",
  detailsHint: "These fill in the questions across the playbook. Only you can see them.",
  name: "Your name",
  role: "Your role",
  city: "Your city",
  searchTool: "Search [tool]",
  openTool: "Open [tool]",
  copyQuestion: "Copy the question",
  copied: "Copied",
  result: "Result [n]",
  topic: "Topic [n]",
  blanks: { audience: "Audience", outcome: "Outcome", how: "How you do it", proof: "Proof" },
  yourStatement: "Your statement",
  statementWaiting: "Fill in all four blanks to see your statement.",
  markComplete: "Mark step complete",
  stillToDo: "Still to do before you can finish this step:",
  stepComplete: "Step [n] complete. Step [next] is now open.",
  goTo: "Go to Step [next]",
  previous: "Previous step",
  next: "Next step",
  lockedText: "Finish Step [n] to unlock this step.",
  comingSoon: "This step opens in the next update of the app.",
  dashboard: "My playbook",
  nextAction: "Next action",
  continueStep: "Continue Step [n]: [title]",
  progress: "Your progress",
};

/** What a "Done when" rule says is missing, in the playbook's words. */
export const missingText = {
  proofItem: "Give one project a title and describe what you did and the result.",
  profile: "Review your headline and About draft, then choose a home base.",
  mirror: "Record one result and flag anything to fix.",
  ideas: "Save three ideas with topics and formats.",
  schedule: "Choose a channel, posting time and first date.",
  contact: "Add one person and how you’ll reconnect.",
  ask: "Review your introduction request.",
  talk: "Add a talk title and a short description.",
  pitch: "Choose your next speaking opportunity and add five outlets.",
  measure: "Record at least one starting figure for this cycle.",
  review: "Write one thing you want to change or keep doing.",

  search: "Paste a search result or profile.",
  searchAnswer: "Analyse your visibility or add your own observation.",
  problem: "Answer 2.1: your problem and audience",
  evidence: "List at least 3 results",
  advantage: "Answer 2.3: your unfair advantage",
  statement: "Fill in all four blanks of your positioning statement",
  topics: "Name your 3 core topics",
  story: "Answer 2.6: your career story in 60 seconds",
} as const;

/** Fills "[n]"-style blanks. Unknown blanks are left as they are. */
export function fill(text: string, values: Record<string, string | number>) {
  return text.replace(/\[([a-z ]+)\]/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

export const actions=["Choose a result you’re proud of and show how you achieved it.", "Review your profile drafts and choose where to share your work.", "Check how a search or AI tool describes you. Turn a missing detail into a task.", "Choose a channel, save three ideas and set a date to start.", "Pick one person to reconnect with and make your request clear.", "Plan one talk and find five audiences for it.", "Record a starting point today. Return in 30 days to see what changed."];
