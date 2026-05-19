import { Inject, Injectable } from '@nestjs/common';

import { ResourceNotFoundError } from '../../../../../common/errors/app.error';
import { TRIP_REPOSITORY } from '../../../trip.di-tokens';
import type { TripRepositoryPort } from '../../ports/trip.repository.port';
import type { TripRouteOverviewPersisted } from '../../../domain/value-objects/trip-route-overview-snapshot.vo';
import {
  GetTripRouteOverviewHandler,
  GetTripRouteOverviewQuery,
} from '../handles/get-trip-route-overview.handler';

@Injectable()
export class GetTripRouteOverviewHandlerImpl implements GetTripRouteOverviewHandler {
  constructor(
    @Inject(TRIP_REPOSITORY)
    private readonly tripRepository: TripRepositoryPort,
  ) {}

  async execute(query: GetTripRouteOverviewQuery): Promise<TripRouteOverviewPersisted | null> {
    const loaded = await this.tripRepository.findById(query.tripId);

    if (!loaded) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    if (loaded.aggregate.toSnapshot().userId !== query.userId) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    return loaded.routeOverviewSnapshot;
  }
}
