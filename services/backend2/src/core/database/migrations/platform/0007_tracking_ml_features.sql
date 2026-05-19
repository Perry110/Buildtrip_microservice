-- Tracking logs, interest tags, favourites, ML outbox

CREATE TABLE IF NOT EXISTS recommendation_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trace_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  place_id VARCHAR(36) NOT NULL,
  position_rank INTEGER NOT NULL DEFAULT 0,
  anchor_place_id VARCHAR(36),
  itinerary_step INTEGER NOT NULL DEFAULT 0,
  feat_bpr DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  feat_dist DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  feat_tag_sim DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  feat_pop DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  action_type INTEGER NOT NULL DEFAULT 0,
  event_source VARCHAR(32) NOT NULL DEFAULT 'discover',
  dwell_ms INTEGER,
  rating_value SMALLINT
);

CREATE INDEX IF NOT EXISTS "IDX_recommendation_logs_trace_id" ON recommendation_logs (trace_id);
CREATE INDEX IF NOT EXISTS "IDX_recommendation_logs_user_id" ON recommendation_logs (user_id);

CREATE TABLE IF NOT EXISTS interest_tags (
  id uuid PRIMARY KEY,
  slug varchar(64) NOT NULL,
  label varchar(128) NOT NULL,
  "tagGroup" varchar(64),
  description text,
  "isActive" boolean NOT NULL DEFAULT true,
  "sortOrder" int NOT NULL DEFAULT 0,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "UQ_interest_tags_slug" UNIQUE (slug)
);

CREATE INDEX IF NOT EXISTS "IDX_interest_tags_active" ON interest_tags ("isActive");

CREATE TABLE IF NOT EXISTS "user_place_favourites" (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deletedAt" TIMESTAMPTZ,
  "userId" uuid NOT NULL,
  "placeId" uuid NOT NULL,
  CONSTRAINT "PK_user_place_favourites_id" PRIMARY KEY (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_user_place_favourites_user_place_unique"
  ON "user_place_favourites" ("userId", "placeId");
CREATE INDEX IF NOT EXISTS "IDX_user_place_favourites_user_id"
  ON "user_place_favourites" ("userId");

CREATE TABLE IF NOT EXISTS "place_ml_outbox" (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "aggregateType" character varying(64) NOT NULL,
  "aggregateId" uuid NOT NULL,
  "eventId" uuid NOT NULL,
  "eventType" character varying(128) NOT NULL,
  "routingKey" character varying(256) NOT NULL,
  payload jsonb NOT NULL,
  status character varying(32) NOT NULL DEFAULT 'PENDING',
  "publishedAt" TIMESTAMPTZ,
  "lastError" text,
  "attemptCount" integer NOT NULL DEFAULT 0,
  CONSTRAINT "PK_place_ml_outbox_id" PRIMARY KEY (id),
  CONSTRAINT "UQ_place_ml_outbox_event_id" UNIQUE ("eventId")
);

CREATE INDEX IF NOT EXISTS "IDX_place_ml_outbox_status_created_at"
  ON "place_ml_outbox" (status, "createdAt");
