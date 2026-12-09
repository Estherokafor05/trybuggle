-- Inviting friends, and opening Deep Dive courses with points.
-- Additive and safe to run again: nothing existing is changed or removed.

-- Each learner's own invite link: bugglelearn.com/invite/<code>.
CREATE TABLE IF NOT EXISTS invite_codes (
  learner_id text PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Who invited whom. Each new account has at most one inviter. The inviter's
-- points are worked out from this (src/server/rewards.ts): they count once the
-- friend has confirmed their email and passed a knowledge check.
CREATE TABLE IF NOT EXISTS referrals (
  invitee_id text PRIMARY KEY REFERENCES learners(id) ON DELETE CASCADE,
  inviter_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT referrals_not_self CHECK (invitee_id <> inviter_id)
);
CREATE INDEX IF NOT EXISTS referrals_inviter ON referrals(inviter_id);

-- How many points open a Deep Dive course for good. NULL: it can't be opened with points.
ALTER TABLE courses ADD COLUMN IF NOT EXISTS points_to_open integer;
ALTER TABLE courses DROP CONSTRAINT IF EXISTS courses_points_to_open;
ALTER TABLE courses ADD CONSTRAINT courses_points_to_open CHECK (points_to_open IS NULL OR points_to_open BETWEEN 1 AND 1000000);

-- Points spent on opening courses. Spending lowers the points a learner can
-- spend, never their leaderboard total.
CREATE TABLE IF NOT EXISTS point_spends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  course_id uuid REFERENCES courses(id) ON DELETE SET NULL,
  course_title text,
  points integer NOT NULL CHECK (points > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS point_spends_learner ON point_spends(learner_id);

-- A course opened with points is kept for good, like one bought or given.
ALTER TABLE course_entitlements DROP CONSTRAINT IF EXISTS course_entitlements_source_check;
ALTER TABLE course_entitlements ADD CONSTRAINT course_entitlements_source_check
  CHECK (source IN ('purchase', 'subscription', 'test', 'admin', 'gift', 'points'));
