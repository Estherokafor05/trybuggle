-- Lesson feedback: "Was this lesson helpful?" with an optional comment, one
-- answer per learner per lesson (they can change it). Additive and safe to run
-- again.

CREATE TABLE IF NOT EXISTS lesson_feedback (
  learner_id text NOT NULL REFERENCES learners(id) ON DELETE CASCADE,
  -- 'ai-literacy' for the core course, or a Deep Dive / builder course slug.
  course text NOT NULL CHECK (course ~ '^[a-z0-9-]{1,80}$'),
  -- The module, for core lessons only.
  module_slug text,
  lesson_slug text NOT NULL CHECK (lesson_slug ~ '^[a-z0-9-]{1,120}$'),
  -- The lesson's title when the answer was given, so reports stay readable
  -- even if a lesson is renamed or removed.
  lesson_title text NOT NULL CHECK (length(lesson_title) BETWEEN 1 AND 200),
  helpful boolean NOT NULL,
  comment text CHECK (comment IS NULL OR length(comment) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (learner_id, course, lesson_slug)
);
CREATE INDEX IF NOT EXISTS lesson_feedback_lesson ON lesson_feedback(course, lesson_slug);
CREATE INDEX IF NOT EXISTS lesson_feedback_updated ON lesson_feedback(updated_at DESC);
