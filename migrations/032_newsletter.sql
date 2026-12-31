-- Newsletter subscribers. Someone is only sent the newsletter after saying yes:
-- a signed-in learner by pressing Subscribe (footer or account page) or ticking
-- the box at sign-up; a visitor by confirming their email. consented_at keeps
-- when they said yes. Additive and safe to run again.
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  email text PRIMARY KEY,                       -- lowercased
  learner_id text,                              -- the account, if it came from one
  status text NOT NULL CHECK (status IN ('pending', 'subscribed', 'unsubscribed')),
  source text NOT NULL,                         -- signup, footer, account, visitor
  consented_at timestamptz,
  confirm_token_hash text,                      -- visitors only, until they confirm
  confirm_sent_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS newsletter_subscribers_learner_idx ON newsletter_subscribers (learner_id);
CREATE INDEX IF NOT EXISTS newsletter_subscribers_token_idx ON newsletter_subscribers (confirm_token_hash);

-- Visitor sign-ups per network address, so the footer box can't be used to
-- send a flood of confirmation emails. Only a hash of the address is kept.
CREATE TABLE IF NOT EXISTS newsletter_requests (
  ip_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS newsletter_requests_idx ON newsletter_requests (ip_hash, created_at);
