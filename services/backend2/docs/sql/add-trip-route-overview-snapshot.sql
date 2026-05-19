-- Snapshot of ordered waypoints (lat/lng/name copied from places) for map route overview.
-- Regenerated via POST /trips/:tripId/route-overview/rebuild (e.g. after saving itinerary).

ALTER TABLE planner_trips
  ADD COLUMN IF NOT EXISTS route_overview_snapshot jsonb NULL;

COMMENT ON COLUMN planner_trips.route_overview_snapshot IS
  'Frozen itinerary geo for maps: { generatedAt, tripVersion, waypoints[{ tripItemId, placeId, dayIndex, sortOrder, name, lat, lng }] }';
