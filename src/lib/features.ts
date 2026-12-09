// Parts of Buggle Learn that are built but not open yet.
//
// Organisations (team plans, members, an organisation's own courses) are
// hidden for the first launch: Buggle Learn opens for individuals only.
// Companies and schools can still buy courses for their people as gift codes
// on the Gift page. To open organisations, set NEXT_PUBLIC_ORGANISATIONS=open
// in Vercel for that environment and redeploy. Everything comes back as it was.

/** Whether organisations are open: the "For organisations" pages, plans, members and their own courses. */
export const ORGANISATIONS_OPEN = process.env.NEXT_PUBLIC_ORGANISATIONS === "open";
