-- Canonical UTC instants for trip items (dual-write with start_time / end_time).
-- With TypeORM synchronize off, apply this in production before deploying the new code.

ALTER TABLE planner_trip_items
  ADD COLUMN IF NOT EXISTS "startAt" TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS "endAt" TIMESTAMPTZ NULL;

-- Legacy rows may keep NULL here; TripMapper derives instants from trip_day.date + HH:mm until saved again.
