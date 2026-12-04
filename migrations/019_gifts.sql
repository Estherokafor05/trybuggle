-- Buying for someone else: a learner buying a course (or a month or a year of
-- all-access) as a gift for a friend, and an organisation buying places on a
-- course for its colleagues, to keep for good. Each gift, and each place, is a
-- gift code the person types in on the gift page. Additive and safe to run again.

-- Two more kinds of payment: a gift, and places on a course for a team.
ALTER TABLE purchases DROP CONSTRAINT IF EXISTS purchases_kind_check;
ALTER TABLE purchases ADD CONSTRAINT purchases_kind_check
  CHECK (kind IN ('course', 'all_access', 'org_plan', 'gift', 'team_courses'));
-- How many were bought in one payment (places on a course for a team).
ALTER TABLE purchases ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- What the person types in: 16 letters and numbers, shown as XXXX-XXXX-XXXX-XXXX.
  code text NOT NULL UNIQUE CHECK (code ~ '^[2-9A-HJKMNP-Z]{16}$'),
  purchase_id uuid REFERENCES purchases(id) ON DELETE SET NULL,
  -- The learner who paid, and the organisation it was bought for (team places).
  bought_by text REFERENCES learners(id) ON DELETE SET NULL,
  org_id uuid REFERENCES organisations(id) ON DELETE CASCADE,
  -- course: one course, for good. all_month / all_year: all-access for a month or a year.
  what text NOT NULL CHECK (what IN ('course', 'all_month', 'all_year')),
  course_id uuid REFERENCES courses(id) ON DELETE SET NULL,
  course_title text,
  for_name text CHECK (for_name IS NULL OR length(for_name) <= 60),
  message text CHECK (message IS NULL OR length(message) <= 300),
  status text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'claimed', 'refunded')),
  claimed_by text REFERENCES learners(id) ON DELETE SET NULL,
  claimed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gifts_bought_by ON gifts(bought_by);
CREATE INDEX IF NOT EXISTS gifts_org ON gifts(org_id);
CREATE INDEX IF NOT EXISTS gifts_purchase ON gifts(purchase_id);
CREATE INDEX IF NOT EXISTS gifts_claimed_by ON gifts(claimed_by);
