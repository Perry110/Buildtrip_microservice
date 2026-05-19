-- Places catalog

CREATE TABLE IF NOT EXISTS places (
  id uuid PRIMARY KEY,
  name varchar(255) NOT NULL,
  address varchar(500) NOT NULL,
  lat numeric(10, 7) NOT NULL,
  lng numeric(10, 7) NOT NULL,
  description text,
  "seedAverageRating" numeric(3, 2),
  "seedReviewCount" int,
  "averageRating" numeric(3, 2),
  "reviewCount" int DEFAULT 0,
  "ratingLastUpdatedAt" timestamptz,
  "categoryId" uuid NOT NULL,
  "destinationId" uuid,
  "tagScores" jsonb DEFAULT '{}'::jsonb,
  status varchar(32) NOT NULL,
  "thumbnailUrl" varchar(2048),
  "imageUrls" jsonb DEFAULT '[]'::jsonb,
  "deletedAt" timestamptz,
  "deletedReason" text,
  "rejectionReason" text,
  "partnerId" uuid NOT NULL,
  "dataSource" varchar(64) NOT NULL DEFAULT 'csv_import',
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "IDX_places_category_id" ON places ("categoryId");
CREATE INDEX IF NOT EXISTS "IDX_places_destination_id" ON places ("destinationId");
CREATE INDEX IF NOT EXISTS "IDX_places_partner_id" ON places ("partnerId");
CREATE INDEX IF NOT EXISTS "IDX_places_status" ON places (status);

ALTER TABLE places DROP CONSTRAINT IF EXISTS "FK_places_category";
ALTER TABLE places
  ADD CONSTRAINT "FK_places_category"
  FOREIGN KEY ("categoryId") REFERENCES place_categories(id) ON DELETE RESTRICT;

ALTER TABLE places DROP CONSTRAINT IF EXISTS "FK_places_destination";
ALTER TABLE places
  ADD CONSTRAINT "FK_places_destination"
  FOREIGN KEY ("destinationId") REFERENCES destinations(id) ON DELETE SET NULL;

ALTER TABLE places DROP CONSTRAINT IF EXISTS "FK_places_partner";
ALTER TABLE places
  ADD CONSTRAINT "FK_places_partner"
  FOREIGN KEY ("partnerId") REFERENCES partners(id) ON DELETE RESTRICT;
