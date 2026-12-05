-- Reminder emails to learners, and a weekly summary email to the team.
-- Additive and safe to run again.

-- Learners can turn reminder emails off (in Settings, or from any reminder).
ALTER TABLE learner_preferences ADD COLUMN IF NOT EXISTS reminder_emails boolean NOT NULL DEFAULT true;

-- Every reminder sent (or considered and skipped), so nobody gets too many.
CREATE TABLE IF NOT EXISTS reminder_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('start', 'continue', 'certificate', 'skipped')),
  sent_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reminder_log_learner ON reminder_log(learner_id, sent_at DESC);

-- Admins who'd rather not get the Monday summary (admin_user id).
CREATE TABLE IF NOT EXISTS admin_email_prefs (
  admin_id text PRIMARY KEY REFERENCES "admin_user"(id) ON DELETE CASCADE,
  weekly_summary boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- One summary per week, however often the daily job runs.
CREATE TABLE IF NOT EXISTS weekly_summaries (
  week date PRIMARY KEY,
  recipients integer NOT NULL DEFAULT 0,
  sent_at timestamptz NOT NULL DEFAULT now()
);
