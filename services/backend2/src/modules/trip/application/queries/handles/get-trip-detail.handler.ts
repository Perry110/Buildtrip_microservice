import type { TripAggregateSnapshot } from '../../../domain/aggregates/trip.aggregate';
import type { TripRouteOverviewPersisted } from '../../../domain/value-objects/trip-route-overview-snapshot.vo';

export interface GetTripDetailQuery {
  tripId: string;
  userId: string;
}

export interface TripDetailQueryResult {
  snapshot: TripAggregateSnapshot;
  routeOverviewSnapshot: TripRouteOverviewPersisted | null;
}

export abstract class GetTripDetailHandler {
  abstract execute(input: GetTripDetailQuery): Promise<TripDetailQueryResult>;
}
