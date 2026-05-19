-- Run when backend2 uses NODE_ENV=production (TypeORM synchronize disabled).
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS "user_place_favourites" (
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deletedAt" TIMESTAMPTZ,
  "userId" uuid NOT NULL,
  "placeId" uuid NOT NULL,
  CONSTRAINT "PK_user_place_favourites_id" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_user_place_favourites_user_place_unique"
  ON "user_place_favourites" ("userId", "placeId");

CREATE INDEX IF NOT EXISTS "IDX_user_place_favourites_user_id"
  ON "user_place_favourites" ("userId");
