/** Published place coordinates used when building route overview snapshots. */
export interface RoutePlaceCoord {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

/** Persisted JSON on planner_trips.route_overview_snapshot — frozen copy from places at rebuild time. */
export interface TripRouteWaypointSnapshot {
  tripItemId: string;
  placeId: string;
  dayIndex: number;
  sortOrder: number;
  name: string;
  lat: number;
  lng: number;
}

export interface TripRouteOverviewPersisted {
  generatedAt: string;
  tripVersion: number;
  waypoints: TripRouteWaypointSnapshot[];
}
