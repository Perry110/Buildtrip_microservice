-- Trip planner (TypeORM trips / trip_days / trip_items)

CREATE TABLE IF NOT EXISTS trips (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "userId" uuid NOT NULL,
  title varchar(255) NOT NULL,
  "destinationId" uuid,
  "startDate" date NOT NULL,
  "endDate" date NOT NULL,
  status varchar(32) NOT NULL,
  version int NOT NULL DEFAULT 0,
  "routeOverview" jsonb
);

CREATE INDEX IF NOT EXISTS "IDX_trips_user_status_start_date"
  ON trips ("userId", status, "startDate");

ALTER TABLE trips DROP CONSTRAINT IF EXISTS "FK_trips_destination";
ALTER TABLE trips
  ADD CONSTRAINT "FK_trips_destination"
  FOREIGN KEY ("destinationId") REFERENCES destinations(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS trip_days (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "tripId" uuid NOT NULL,
  "dayIndex" int NOT NULL,
  date date NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_trip_days_trip_day_index_unique"
  ON trip_days ("tripId", "dayIndex");

ALTER TABLE trip_days DROP CONSTRAINT IF EXISTS "FK_trip_days_trip";
ALTER TABLE trip_days
  ADD CONSTRAINT "FK_trip_days_trip"
  FOREIGN KEY ("tripId") REFERENCES trips(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS trip_items (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "deletedAt" timestamptz,
  "tripDayId" uuid NOT NULL,
  "placeId" uuid NOT NULL,
  "startTime" time NOT NULL,
  "endTime" time NOT NULL,
  type varchar(64) NOT NULL,
  note text,
  "sortOrder" int NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS "IDX_trip_items_day_start_time"
  ON trip_items ("tripDayId", "startTime");

ALTER TABLE trip_items DROP CONSTRAINT IF EXISTS "FK_trip_items_day";
ALTER TABLE trip_items
  ADD CONSTRAINT "FK_trip_items_day"
  FOREIGN KEY ("tripDayId") REFERENCES trip_days(id) ON DELETE CASCADE;

ALTER TABLE trip_items DROP CONSTRAINT IF EXISTS "FK_trip_items_place";
ALTER TABLE trip_items
  ADD CONSTRAINT "FK_trip_items_place"
  FOREIGN KEY ("placeId") REFERENCES places(id) ON DELETE RESTRICT;
