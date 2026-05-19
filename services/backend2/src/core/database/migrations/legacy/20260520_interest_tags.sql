-- Interest tag catalog (seeded from website_platform/dataset/tag.csv)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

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
  CONSTRAINT UQ_interest_tags_slug UNIQUE (slug)
);

CREATE INDEX IF NOT EXISTS IDX_interest_tags_active ON interest_tags ("isActive");
