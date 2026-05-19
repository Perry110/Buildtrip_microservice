import { TripAggregate } from '../../domain/aggregates/trip.aggregate';
import type { TripRouteOverviewPersisted } from '../../domain/value-objects/trip-route-overview-snapshot.vo';

export interface TripRepositoryFindResult {
  aggregate: TripAggregate;
  routeOverviewSnapshot: TripRouteOverviewPersisted | null;
}

export interface TripRepositoryPort {
  save(trip: TripAggregate): Promise<void>;
  findById(id: string): Promise<TripRepositoryFindResult | null>;
  findByUserId(input: { userId: string; page: number; limit: number }): Promise<TripAggregate[]>;
  saveRouteOverviewSnapshot(tripId: string, snapshot: TripRouteOverviewPersisted): Promise<void>;
}
