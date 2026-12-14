-- Support requests stay when their sender deletes their account, so the team
-- can still answer them. The request is no longer linked to an account, and
-- account_deleted says why. Additive and safe to run again.

ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS account_deleted boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  -- Only swap the link once: from "delete with the account" to "unlink".
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'support_tickets_learner_id_fkey' AND conrelid = 'support_tickets'::regclass AND confdeltype = 'c'
  ) THEN
    ALTER TABLE support_tickets DROP CONSTRAINT support_tickets_learner_id_fkey;
    ALTER TABLE support_tickets ADD CONSTRAINT support_tickets_learner_id_fkey
      FOREIGN KEY (learner_id) REFERENCES learners(id) ON DELETE SET NULL;
  END IF;
END $$;
