// The help centre: common questions, in plain words. Keep answers true to
// how Buggle Learn works today, and update them when something changes.
import { ORGANISATIONS_OPEN, POINTS_COURSES_OPEN, STRICT_LESSON_ORDER } from "@/lib/features";

export type HelpTopic = {
  id: string;
  title: string;
  icon: string;
  questions: { q: string; a: string; link?: { label: string; href: string } }[];
};

const TOPICS: HelpTopic[] = [
  {
    id: "start",
    title: "Getting started",
    icon: "🚀",
    questions: [
      {
        q: "What is Buggle Learn?",
        a: "An online place to learn what AI is and how to use it safely and well, through short stories, activities and checks. It's for anyone aged 15 and over, with no technical background needed.",
      },
      {
        q: "What's free?",
        a: "The Essentials (every module, with its certificate), the first chapter of \"What is AI\", the forum, points and badges, and Ask Buggle explanations. The Deep Dive courses after that are paid.",
        link: { label: "See prices", href: "/pricing" },
      },
      {
        q: "Do I need an account?",
        a: "You need a free account to learn, so your progress, check results and certificates are saved. If you tried something before signing up on the same device, it moves into your account when you log in.",
        link: { label: "Sign up free", href: "/sign-up" },
      },
    ],
  },
  {
    id: "account",
    title: "Account and logging in",
    icon: "🔑",
    questions: [
      {
        q: "I didn't get the email to confirm my account.",
        a: "Check your spam or junk folder, and that the address is spelled right. The link works for one hour; you can ask for a new one. If it still doesn't come, send us a request below.",
        link: { label: "Send a new link", href: "/sign-up/check-email" },
      },
      {
        q: "I forgot my password.",
        a: "On the log-in page choose \"Forgot your password?\" and we'll email you a link to set a new one. If you signed up with Google, log in with Google instead.",
        link: { label: "Reset my password", href: "/forgot-password" },
      },
      {
        q: "How do I change my name, photo, language or dark mode?",
        a: "Open Settings from the menu at the top. Your name and photo are under Profile, language under Language, and light or dark mode under Appearance.",
        link: { label: "Open Settings", href: "/account" },
      },
      {
        q: "How do I delete my account?",
        a: "In Settings, at the bottom, choose to delete your account. This deletes your progress, results, certificates, forum posts and support requests, and can't be undone.",
      },
    ],
  },
  {
    id: "learning",
    title: "Lessons, checks and certificates",
    icon: "🎓",
    questions: [
      {
        q: "Can I take lessons in any order?",
        a: STRICT_LESSON_ORDER
          ? "Essentials lessons open in order: pass a lesson's knowledge check to open the next one, and pass a module's final assessment to open the next module. Lessons you've passed stay open to revisit. You don't need to finish the Essentials to start the Deep Dive: \"What is AI\" is open to everyone, and the other AI courses open after it."
          : "Yes. Log in and choose any available Essentials lesson. The order shown is our recommendation. You don't need to finish the Essentials to start the Deep Dive: \"What is AI\" is open to everyone, and the other AI courses open after it.",
      },
      {
        q: "I didn't pass a check. Can I try again?",
        a: "Each check tells you how many tries you have. After a try, you can review your answers and the feedback. Ask Buggle explains any answer.",
      },
      {
        q: "How do I get a certificate?",
        a: "Finish every module of the Essentials, including each final check, for the Essentials certificate. Each Deep Dive course gives its own certificate when you finish every unit. You can download it as a PDF and add it to LinkedIn.",
        link: { label: "Your certificate", href: "/certificate" },
      },
      {
        q: "How can someone check my certificate is real?",
        a: "Every certificate has a code. Anyone can type it on our check page to see who it was given to, and for what.",
        link: { label: "Check a certificate", href: "/verify" },
      },
      {
        q: "How do points and the leaderboard work?",
        a: `You earn points for passing checks, finishing units, helping in the forum and inviting friends. Points rank you on the leaderboard and never change your results.${POINTS_COURSES_OPEN ? " Some Deep Dive courses can be opened with points: spending them doesn't change your place on the leaderboard." : ""} You can hide yourself from the leaderboard in Settings.`,
        link: { label: "See the leaderboard", href: "/leaderboard" },
      },
      {
        q: "How do I invite a friend?",
        a: "Copy your invite link from your dashboard or Settings and send it to a friend. When they sign up with it, confirm their email and pass their first knowledge check, you get points. Up to 10 friends earn points each month.",
        link: { label: "Get my invite link", href: "/account" },
      },
    ],
  },
  {
    id: "payments",
    title: "Deep Dive, payments and refunds",
    icon: "💳",
    questions: [
      {
        q: "What's the difference between buying a course and all-access?",
        a: "A course is paid once and is yours for good, with its certificate. All-access opens every Deep Dive course for as long as you pay monthly or yearly, and you can cancel any time.",
        link: { label: "See prices", href: "/pricing" },
      },
      {
        q: "What currency will I pay in?",
        a: "Prices are shown in US dollars. At checkout you see and pay the price in your own currency. Payments are handled securely by Stripe; we never see your card details.",
      },
      {
        q: "Can I get a refund?",
        a: "A bought course can be refunded until you start its paid chapters: ask in Settings, under Purchases. A gift can be refunded until its code is used. For anything else, send us a request below.",
        link: { label: "Your purchases", href: "/account#purchases" },
      },
      {
        q: "How do I cancel all-access?",
        a: "In Settings, under Purchases, choose \"Manage all-access\". It stays open until the end of the time you've paid for.",
      },
      {
        q: "My discount code doesn't work.",
        a: "Codes can end, be used up, or be for something else (for example, only for organisations). Only one discount applies to a payment: the biggest one available, such as the launch offer.",
      },
    ],
  },
  {
    id: "gifts",
    title: "Gifts",
    icon: "🎁",
    questions: [
      {
        q: "How do I give a course as a gift?",
        a: "On the gifts page, choose a course or a month or year of all-access, and pay. You get a gift code to send. Your codes stay on the gifts page.",
        link: { label: "Go to gifts", href: "/gift" },
      },
      {
        q: "Someone sent me a gift code. How do I use it?",
        a: "Log in (or sign up free), go to the gifts page, and type the code under \"Got a gift code?\". Each code works once.",
        link: { label: "Use a gift code", href: "/gift#redeem" },
      },
      {
        q: "Can I buy for my team, staff or class?",
        a: "Yes. On the gifts page, choose a course and how many codes you need, up to 500, and pay once. You get one code for each person to send. Each code works once, and you can see which codes have been used.",
        link: { label: "Buy codes for a team", href: "/gift#buy" },
      },
    ],
  },
  {
    id: "organisations",
    title: "Organisations",
    icon: "👥",
    questions: [
      {
        q: "How do organisations work?",
        a: "Companies, schools and teams create an organisation, choose a plan paid per learner (monthly or yearly), and add members. Owners and managers see their team's progress. Plans can include Buggle Learn's courses, your own courses, or both.",
        link: { label: "Organisation plans", href: "/organisations" },
      },
      {
        q: "How do I add people to my organisation?",
        a: "Go to your organisation's Members page and invite people by email, or make a join link to share. You need a free place on your plan for each person.",
      },
      {
        q: "Can we buy a single course for colleagues?",
        a: "Yes, with or without a plan. On your organisation's Plan and billing page, under \"Courses for your team\", buy places on a course. Give a place to a member, or send a colleague a code.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy and safety",
    icon: "🔒",
    questions: [
      {
        q: "What do you do with my data?",
        a: "We keep what's needed to run your learning: your account, progress, results and certificates. We don't sell your data. The privacy page explains everything, including the services we use.",
        link: { label: "Read the privacy page", href: "/privacy" },
      },
      {
        q: "How do I report something in the forum?",
        a: "Use \"Report\" on the question or answer. Our team reviews every report.",
        link: { label: "Forum guidelines", href: "/forum/guidelines" },
      },
    ],
  },
];

/** The help centre's topics. Organisations aren't open yet, so their questions stay hidden until they are. */
export const HELP: HelpTopic[] = ORGANISATIONS_OPEN ? TOPICS : TOPICS.filter((t) => t.id !== "organisations");
