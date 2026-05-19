import { Inject, Injectable } from '@nestjs/common';

import { ResourceNotFoundError } from '../../../../../common/errors/app.error';
import { TRIP_REPOSITORY } from '../../../trip.di-tokens';
import type { TripRepositoryPort } from '../../ports/trip.repository.port';
import {
  GetTripDetailHandler,
  GetTripDetailQuery,
  type TripDetailQueryResult,
} from '../handles/get-trip-detail.handler';

@Injectable()
export class GetTripDetailHandlerImpl implements GetTripDetailHandler {
  constructor(
    @Inject(TRIP_REPOSITORY)
    private readonly tripRepository: TripRepositoryPort,
  ) {}

  async execute(input: GetTripDetailQuery): Promise<TripDetailQueryResult> {
    const loaded = await this.tripRepository.findById(input.tripId);

    if (!loaded) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    const snapshot = loaded.aggregate.toSnapshot();
    if (snapshot.userId !== input.userId) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    return {
      snapshot,
      routeOverviewSnapshot: loaded.routeOverviewSnapshot,
    };
  }
}
