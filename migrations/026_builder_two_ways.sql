-- Two ways to learn in builder lessons, like the Essentials lessons:
-- "Watch and listen" and "Read and explore" (a set of steps), then the
-- knowledge check. Additive and safe to run again.

-- Essentials lessons are made in code again, not in the lesson builder.
DROP TABLE IF EXISTS essentials_lessons;

-- 'one': every block on one page (lessons made before this change).
-- 'two': two tabs. New lessons start with two tabs.
ALTER TABLE course_items ADD COLUMN IF NOT EXISTS layout text NOT NULL DEFAULT 'one';
ALTER TABLE course_items DROP CONSTRAINT IF EXISTS course_items_layout;
ALTER TABLE course_items ADD CONSTRAINT course_items_layout CHECK (layout IN ('one', 'two'));

-- Which tab a block is in, in a two-tab lesson. In Read and explore, each
-- "Lesson part" block starts a new step.
ALTER TABLE content_blocks ADD COLUMN IF NOT EXISTS route text;
ALTER TABLE content_blocks DROP CONSTRAINT IF EXISTS content_blocks_route;
ALTER TABLE content_blocks ADD CONSTRAINT content_blocks_route CHECK (route IS NULL OR route IN ('watch', 'explore'));

-- New blocks: AI reply, Put it in order, Spot the mistakes, Explore a picture.
ALTER TABLE content_blocks DROP CONSTRAINT IF EXISTS content_blocks_type_check;
ALTER TABLE content_blocks ADD CONSTRAINT content_blocks_type_check CHECK (type IN (
  'text', 'image', 'video', 'short', 'audio', 'animation', 'story_film',
  'interactive', 'reflection', 'practice_quiz', 'download', 'embed', 'course_component',
  'part', 'explain', 'steps', 'compare', 'glossary', 'question', 'choice', 'chat', 'sort',
  'ai_reply', 'order', 'spot', 'hotspots',
  -- Code and Terminal commands (AI for Testers)
  'code', 'terminal'
));
