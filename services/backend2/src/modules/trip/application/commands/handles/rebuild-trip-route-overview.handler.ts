import type { TripRouteOverviewPersisted } from '../../../domain/value-objects/trip-route-overview-snapshot.vo';

export interface RebuildTripRouteOverviewCommand {
  userId: string;
  tripId: string;
}

export abstract class RebuildTripRouteOverviewHandler {
  abstract execute(command: RebuildTripRouteOverviewCommand): Promise<TripRouteOverviewPersisted>;
}
