-- The Career Visibility Playbook (/career-visibility-playbook).
--
-- Each learner's answers are private to them. Every table belongs to one
-- learner and goes when their account is deleted (ON DELETE CASCADE).
--
-- Syncing: the app keeps a copy on the device and sends changes in batches.
-- Each synced row has an ID made on the device, the time it was last changed
-- (the latest change wins), deleted_at for deletions made on any device, and
-- seq, a number that goes up on every write, so a device can ask for
-- "everything since my last sync". Rules for each column live in
-- src/lib/playbook/schema.ts. Additive and safe to run again.

CREATE SEQUENCE IF NOT EXISTS playbook_seq;

-- 90-day cycles. Cycle 1 starts with the playbook; Step 9 can start the next.
CREATE TABLE IF NOT EXISTS playbook_cycles (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  number smallint NOT NULL CHECK (number BETWEEN 1 AND 100),
  started_on date NOT NULL DEFAULT current_date,
  completed_at timestamptz,
  PRIMARY KEY (learner_id, number)
);

-- Finished steps. Only the server writes these, after checking the step.
CREATE TABLE IF NOT EXISTS playbook_step_progress (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  step smallint NOT NULL CHECK (step BETWEEN 1 AND 9),
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (learner_id, step)
);

-- Synced tables. Data columns may be empty: the app checks what a step needs.
CREATE TABLE IF NOT EXISTS playbook_answers (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  value jsonb,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_proof_items (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  position integer,
  title text,
  format text,
  context text,
  challenge text,
  approach text,
  result text,
  lesson text,
  links jsonb,
  public text,
  in_portfolio boolean,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_endorsers (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  position integer,
  name text,
  role text,
  relationship text,
  ask text,
  status text,
  quote text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_ideas (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  text text,
  topic smallint,
  content_type text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_posts (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  cycle smallint,
  idea_id text,
  planned_on date,
  published_on date,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_contacts (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  name text,
  "group" text,
  last_contact_on date,
  next_action text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_gives (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  given_on date,
  person text,
  what text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_companies (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  company text,
  why text,
  followed boolean,
  job_alert boolean,
  decision_makers text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_outlets (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  outlet text,
  audience text,
  contact text,
  pitched_on date,
  outcome text,
  posted boolean,
  recording boolean,
  featured boolean,
  thanked boolean,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_talks (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  position integer,
  kind text,
  title text,
  abstract text,
  link text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_platforms (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  platform text,
  url text,
  up_to_date boolean,
  action text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_mentions (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  site text,
  url text,
  mentioned_on date,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_ai_checks (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  cycle smallint,
  step smallint,
  tested_on date,
  tool text,
  prompt text,
  answer text,
  accuracy text,
  fix_source text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_todos (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  check_id text,
  rule_key text,
  text text,
  done_on date,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_self_scores (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  cycle smallint,
  day smallint,
  area text,
  score smallint,
  notes text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_scorecard (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  cycle smallint,
  day smallint,
  measure text,
  amount integer,
  rating text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_journal (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  cycle smallint,
  kind text,
  entry_on date,
  answers jsonb,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

CREATE TABLE IF NOT EXISTS playbook_reminder_prefs (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  id text NOT NULL,
  enabled boolean,
  time text,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  seq bigint NOT NULL DEFAULT nextval('playbook_seq'),
  PRIMARY KEY (learner_id, id)
);

-- Reminders already sent, so the hourly job never sends one twice.
CREATE TABLE IF NOT EXISTS playbook_reminder_log (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  kind text NOT NULL,
  due_key text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('push', 'email')),
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (learner_id, kind, due_key)
);

-- Phone and browser push, for any part of Buggle Learn that sends reminders.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint text PRIMARY KEY,
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_ok_at timestamptz
);
CREATE INDEX IF NOT EXISTS push_subscriptions_learner ON push_subscriptions (learner_id);

-- "Everything since my last sync", per table.
CREATE INDEX IF NOT EXISTS playbook_answers_seq ON playbook_answers (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_proof_items_seq ON playbook_proof_items (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_endorsers_seq ON playbook_endorsers (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_ideas_seq ON playbook_ideas (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_posts_seq ON playbook_posts (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_contacts_seq ON playbook_contacts (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_gives_seq ON playbook_gives (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_companies_seq ON playbook_companies (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_outlets_seq ON playbook_outlets (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_talks_seq ON playbook_talks (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_platforms_seq ON playbook_platforms (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_mentions_seq ON playbook_mentions (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_ai_checks_seq ON playbook_ai_checks (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_todos_seq ON playbook_todos (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_self_scores_seq ON playbook_self_scores (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_scorecard_seq ON playbook_scorecard (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_journal_seq ON playbook_journal (learner_id, seq);
CREATE INDEX IF NOT EXISTS playbook_reminder_prefs_seq ON playbook_reminder_prefs (learner_id, seq);
