// "Did you know?" Invite a friend and earn points. Shown on the account page
// and the dashboard, never on the home page.
import Link from "next/link";
import { CopyCode } from "@/components/gifts/CopyCode";
import { POINTS_COURSES_OPEN } from "@/lib/features";
import type { myInvites } from "@/server/points";

type Invites = Awaited<ReturnType<typeof myInvites>>;

export function InviteCard({ invites, origin, compact = false }: { invites: Invites; origin: string; compact?: boolean }) {
  const link = `${new URL(origin).host}/invite/${invites.code}`;
  return (
    <section aria-labelledby="invite-title" className={`rounded-[1.75rem] bg-mint p-5 ${compact ? "" : "sm:p-6"}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-navy">💡 Did you know?</p>
      <h2 id="invite-title" className={`mt-1 font-bold ${compact ? "text-lg" : "text-xl"}`}>
        Invite a friend, earn {invites.points} points
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-ink">
        Send your link to a friend. When they sign up, confirm their email and pass their first knowledge check, you get {invites.points} points on the
        leaderboard.{POINTS_COURSES_OPEN ? " Points can open courses." : ""}
      </p>
      <div className="mt-3">
        <CopyCode code={link} label="Your invite link" />
      </div>
      {invites.joined > 0 && (
        <p className="mt-3 text-sm text-ink">
          {invites.joined === 1 ? "1 friend has" : `${invites.joined} friends have`} joined with your link
          {invites.counted ? `, ${invites.counted} earning you points so far` : ", and their points come once they pass a check"}.
        </p>
      )}
      {!compact && (
        <p className="mt-2 text-xs text-muted">
          Up to {invites.perMonth} friends earn points each month.{" "}
          <Link href={POINTS_COURSES_OPEN ? "/leaderboard#use-points" : "/leaderboard"} className="font-semibold text-navy underline underline-offset-4">
            {POINTS_COURSES_OPEN ? "What can points open?" : "See the leaderboard"}
          </Link>
        </p>
      )}
    </section>
  );
}
