// Parts of Buggle Learn that are built but not open yet.
//
// Organisations (team plans, members, an organisation's own courses) are
// hidden for the first launch: Buggle Learn opens for individuals only.
// Companies and schools can still buy courses for their people as gift codes
// on the Gift page. To open organisations, set NEXT_PUBLIC_ORGANISATIONS=open
// in Vercel for that environment and redeploy. Everything comes back as it was.

/** Whether organisations are open: the "For organisations" pages, plans, members and their own courses. */
export const ORGANISATIONS_OPEN = process.env.NEXT_PUBLIC_ORGANISATIONS === "open";

/**
 * Whether Deep Dive courses can be opened with points: the "Points to open"
 * setting in admin, "Use your points" on the leaderboard and the points option
 * on a course's unlock panel. Hidden until the idea is agreed; inviting friends
 * and earning points stay on. To open it, set NEXT_PUBLIC_POINTS_COURSES=open
 * in Vercel for that environment and redeploy.
 */
export const POINTS_COURSES_OPEN = process.env.NEXT_PUBLIC_POINTS_COURSES === "open";

/**
 * Whether the Career Visibility Playbook (/career-visibility-playbook) is open.
 * Hidden while it's being built. To open it, set
 * NEXT_PUBLIC_CAREER_PLAYBOOK=open in Vercel for that environment and redeploy.
 */
export const CAREER_PLAYBOOK_OPEN = process.env.NEXT_PUBLIC_CAREER_PLAYBOOK === "open";

/**
 * Whether Essentials lessons open in order: each lesson, and each module's
 * final assessment, opens after the knowledge check before it is passed.
 * Lessons a learner has already started stay open either way. On by default.
 * To let learners open any lesson, set NEXT_PUBLIC_LESSON_ORDER=any in Vercel
 * for that environment and redeploy.
 */
export const STRICT_LESSON_ORDER = process.env.NEXT_PUBLIC_LESSON_ORDER !== "any";
