-- A complete, permanent record of what each admin did, when and where.
-- Additive and safe to run again.

-- Where each action came from.
ALTER TABLE admin_audit ADD COLUMN IF NOT EXISTS ip text;
ALTER TABLE admin_audit ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE admin_audit ADD COLUMN IF NOT EXISTS region text;
ALTER TABLE admin_audit ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE admin_audit ADD COLUMN IF NOT EXISTS device text;
CREATE INDEX IF NOT EXISTS admin_audit_admin ON admin_audit(admin_email, created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_action ON admin_audit(action, created_at DESC);

-- The log can only grow. Nothing can change or delete an entry, except the
-- database itself clearing admin_id when that admin's account is removed
-- (their email stays on every entry).
CREATE OR REPLACE FUNCTION admin_audit_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.admin_id IS NULL
     AND (NEW.id, NEW.admin_email, NEW.action, NEW.target, NEW.details, NEW.created_at, NEW.ip, NEW.country, NEW.region, NEW.city, NEW.device)
         IS NOT DISTINCT FROM
         (OLD.id, OLD.admin_email, OLD.action, OLD.target, OLD.details, OLD.created_at, OLD.ip, OLD.country, OLD.region, OLD.city, OLD.device)
  THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'The admin activity log can''t be changed or deleted.';
END $$;
DROP TRIGGER IF EXISTS admin_audit_no_change ON admin_audit;
CREATE TRIGGER admin_audit_no_change BEFORE UPDATE OR DELETE ON admin_audit
  FOR EACH ROW EXECUTE FUNCTION admin_audit_append_only();
DROP TRIGGER IF EXISTS admin_audit_no_truncate ON admin_audit;
CREATE TRIGGER admin_audit_no_truncate BEFORE TRUNCATE ON admin_audit
  FOR EACH STATEMENT EXECUTE FUNCTION admin_audit_append_only();

-- Admin accounts: the last admin who has finished setting up can't be
-- deleted, and every deletion is written to the log by the database itself,
-- even one made outside the website. Local test runs switch the guard off
-- for their own connection with: SELECT set_config('buggle.allow_admin_wipe', 'on', false)
CREATE OR REPLACE FUNCTION admin_user_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."twoFactorEnabled"
     AND coalesce(current_setting('buggle.allow_admin_wipe', true), '') <> 'on'
     AND NOT EXISTS (SELECT 1 FROM "admin_user" WHERE "twoFactorEnabled" AND id <> OLD.id)
  THEN
    RAISE EXCEPTION 'The last admin account can''t be deleted.';
  END IF;
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS admin_user_keep_last ON "admin_user";
CREATE TRIGGER admin_user_keep_last BEFORE DELETE ON "admin_user"
  FOR EACH ROW EXECUTE FUNCTION admin_user_guard();

CREATE OR REPLACE FUNCTION admin_user_deleted_log() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO admin_audit(admin_id, admin_email, action, target, details)
  VALUES (NULL, OLD.email, 'admin.account_deleted', OLD.email,
          jsonb_build_object('finishedSetUp', coalesce(OLD."twoFactorEnabled", false), 'by', 'database'));
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS admin_user_deleted ON "admin_user";
CREATE TRIGGER admin_user_deleted AFTER DELETE ON "admin_user"
  FOR EACH ROW EXECUTE FUNCTION admin_user_deleted_log();
