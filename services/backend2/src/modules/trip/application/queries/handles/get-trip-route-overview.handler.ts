import type { TripRouteOverviewPersisted } from '../../../domain/value-objects/trip-route-overview-snapshot.vo';

export interface GetTripRouteOverviewQuery {
  tripId: string;
  userId: string;
}

export abstract class GetTripRouteOverviewHandler {
  abstract execute(query: GetTripRouteOverviewQuery): Promise<TripRouteOverviewPersisted | null>;
}
