-- What learners and organisations do on the site: who, what, when, where and
-- on which device. The admin team's own actions stay in admin_audit.
-- Additive and safe to run again.

CREATE TABLE IF NOT EXISTS activity (
  id bigserial PRIMARY KEY,
  -- The learner account (or guest) who did it. Kept as plain text so the
  -- entry outlives the account.
  user_id text,
  email text,
  org_id uuid,
  org_name text,
  action text NOT NULL CHECK (char_length(action) <= 64),
  target text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip text,
  country text,
  region text,
  city text,
  device text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS activity_recent ON activity(created_at DESC);
CREATE INDEX IF NOT EXISTS activity_user ON activity(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS activity_org ON activity(org_id, created_at DESC) WHERE org_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS activity_action ON activity(action, created_at DESC);

-- The log can only grow. The one change allowed is forgetting who someone
-- was when they delete their account: email, IP address, place and device
-- are cleared and the rest stays.
CREATE OR REPLACE FUNCTION activity_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.email IS NULL AND NEW.ip IS NULL AND NEW.region IS NULL AND NEW.city IS NULL AND NEW.device IS NULL
     AND (NEW.id, NEW.user_id, NEW.org_id, NEW.org_name, NEW.action, NEW.target, NEW.details, NEW.country, NEW.created_at)
         IS NOT DISTINCT FROM
         (OLD.id, OLD.user_id, OLD.org_id, OLD.org_name, OLD.action, OLD.target, OLD.details, OLD.country, OLD.created_at)
  THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'The activity log can''t be changed or deleted.';
END $$;
DROP TRIGGER IF EXISTS activity_no_change ON activity;
CREATE TRIGGER activity_no_change BEFORE UPDATE OR DELETE ON activity
  FOR EACH ROW EXECUTE FUNCTION activity_append_only();
DROP TRIGGER IF EXISTS activity_no_truncate ON activity;
CREATE TRIGGER activity_no_truncate BEFORE TRUNCATE ON activity
  FOR EACH STATEMENT EXECUTE FUNCTION activity_append_only();

-- When and where each learner was last seen on the site.
ALTER TABLE learners ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS last_seen_ip text;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS last_seen_country text;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS last_seen_city text;
ALTER TABLE learners ADD COLUMN IF NOT EXISTS last_seen_device text;
