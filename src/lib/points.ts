// How many points each thing earns. Shared by the server and the browser.
// Points never change scores or certificates. They put learners on the
// leaderboard, and they can open Deep Dive courses an admin has priced in points.
export const POINTS = {
  question: 5,
  answer: 3,
  comment: 3,
  helpful: 2,
  accepted: 10,
  check: 10,
  checkFirstTry: 15,
  module: 25,
  lessonDone: 3,
  /** A friend you invited confirmed their email and passed a knowledge check. */
  invite: 50,
} as const;

/** Invited friends that earn points each month (UTC), so points can't be farmed with made-up accounts. */
export const INVITES_PER_MONTH = 10;
