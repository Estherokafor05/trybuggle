-- Units that need a computer, like the hands-on labs in AI for Testers: on
-- phones, learners see a "move to a computer" message instead of the unit.
-- Additive and safe to run again.
ALTER TABLE course_items ADD COLUMN IF NOT EXISTS computer_only boolean NOT NULL DEFAULT false;
