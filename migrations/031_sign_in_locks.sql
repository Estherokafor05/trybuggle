-- Wrong-password lockout for learner sign-in: after 5 wrong passwords for one
-- email within 15 minutes, that email can't sign in for 15 minutes (a password
-- reset lifts it). Counted for any email typed, so a lock never reveals whether
-- an account exists. Additive and safe to run again.
CREATE TABLE IF NOT EXISTS auth_sign_in_lock (
  email text PRIMARY KEY,
  failures integer NOT NULL DEFAULT 0,
  first_failure_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz
);
