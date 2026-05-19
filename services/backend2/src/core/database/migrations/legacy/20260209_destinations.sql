-- Destinations lookup + places.destination_id FK
-- Run manually when synchronize is false (e.g. production).

CREATE TABLE IF NOT EXISTS destinations (
  id uuid PRIMARY KEY,
  slug varchar(64) NOT NULL UNIQUE,
  name varchar(255) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO destinations (id, slug, name) VALUES
  ('a0000001-0000-4000-8000-000000000001', 'ho-chi-minh', 'TP.HCM'),
  ('a0000002-0000-4000-8000-000000000002', 'da-lat', 'Đà Lạt'),
  ('a0000003-0000-4000-8000-000000000003', 'vung-tau', 'Vũng Tàu')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE places
  ADD COLUMN IF NOT EXISTS destination_id uuid NULL REFERENCES destinations(id);

CREATE INDEX IF NOT EXISTS idx_places_destination_id ON places(destination_id);

ALTER TABLE planner_trips
  ADD COLUMN IF NOT EXISTS destination_id uuid NULL REFERENCES destinations(id);

CREATE INDEX IF NOT EXISTS idx_planner_trips_destination_id ON planner_trips(destination_id);
