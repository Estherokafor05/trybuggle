-- The lesson builder, version 2: new kinds of block for structure, teaching,
-- practice and media, and uploads of audio and video. Additive and safe to
-- run again.
ALTER TABLE content_blocks DROP CONSTRAINT IF EXISTS content_blocks_type_check;
ALTER TABLE content_blocks ADD CONSTRAINT content_blocks_type_check CHECK (type IN (
  'text', 'image', 'video', 'short', 'audio', 'animation', 'story_film',
  'interactive', 'reflection', 'practice_quiz', 'download', 'embed', 'course_component',
  -- Builder v2
  'part', 'explain', 'steps', 'compare', 'glossary', 'question', 'choice', 'chat', 'sort',
  -- Two ways to learn (026). Listed here too, because every migration runs
  -- again on each deploy and this check must allow blocks that already exist.
  'ai_reply', 'order', 'spot', 'hotspots',
  -- Code and Terminal commands (AI for Testers)
  'code', 'terminal'
));

-- Uploaded files for builder lessons. Small files are kept in the database;
-- larger ones in Cloudflare R2 (object storage), when it's set up.
ALTER TABLE course_media ALTER COLUMN bytes DROP NOT NULL;
ALTER TABLE course_media DROP CONSTRAINT IF EXISTS course_media_bytes_check;
ALTER TABLE course_media DROP CONSTRAINT IF EXISTS course_media_type_check;
ALTER TABLE course_media ADD COLUMN IF NOT EXISTS storage text NOT NULL DEFAULT 'db';
ALTER TABLE course_media ADD COLUMN IF NOT EXISTS object_key text;
ALTER TABLE course_media ADD COLUMN IF NOT EXISTS size bigint;
ALTER TABLE course_media ADD COLUMN IF NOT EXISTS name text;
-- False until the upload has finished.
ALTER TABLE course_media ADD COLUMN IF NOT EXISTS ready boolean NOT NULL DEFAULT true;
UPDATE course_media SET size = octet_length(bytes) WHERE size IS NULL AND bytes IS NOT NULL;
ALTER TABLE course_media DROP CONSTRAINT IF EXISTS course_media_kind;
ALTER TABLE course_media ADD CONSTRAINT course_media_kind CHECK (type IN (
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/webm', 'audio/ogg',
  'video/mp4', 'video/webm', 'video/quicktime'
));
ALTER TABLE course_media DROP CONSTRAINT IF EXISTS course_media_where;
ALTER TABLE course_media ADD CONSTRAINT course_media_where CHECK (
  (storage = 'db' AND (bytes IS NULL OR octet_length(bytes) <= 4200000) AND (ready = false OR bytes IS NOT NULL))
  OR (storage = 'r2' AND object_key IS NOT NULL AND bytes IS NULL)
);
CREATE INDEX IF NOT EXISTS course_media_course ON course_media(course_id);
