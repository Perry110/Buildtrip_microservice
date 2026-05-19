-- User tag preferences from tracking (platform DB)

ALTER TABLE users ADD COLUMN IF NOT EXISTS tag_preferences jsonb DEFAULT '{}'::jsonb;
