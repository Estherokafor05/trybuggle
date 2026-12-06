-- Essentials lessons built in the lesson builder: lessons the course files
-- don't have yet (e.g. Episode 3.2 onwards). Their blocks live on the
-- AI Literacy course's own item for that lesson, and their knowledge check is
-- the Essentials check for that lesson (so results count towards progress and
-- the certificate like any other lesson). Learners see a lesson only once an
-- admin switches it on. Additive and safe to run again.
CREATE TABLE IF NOT EXISTS essentials_lessons (
  slug text PRIMARY KEY,
  item_id uuid NOT NULL UNIQUE REFERENCES course_items(id) ON DELETE CASCADE,
  published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
