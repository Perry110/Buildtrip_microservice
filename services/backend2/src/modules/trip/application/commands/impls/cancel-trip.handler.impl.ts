import { Inject, Injectable } from '@nestjs/common';

import { ResourceNotFoundError } from '../../../../../common/errors/app.error';
import { TRIP_REPOSITORY } from '../../../trip.di-tokens';
import type { TripRepositoryPort } from '../../ports/trip.repository.port';
import { CancelTripCommand, CancelTripHandler } from '../handles/cancel-trip.handler';

@Injectable()
export class CancelTripHandlerImpl implements CancelTripHandler {
  constructor(
    @Inject(TRIP_REPOSITORY)
    private readonly tripRepository: TripRepositoryPort,
  ) {}

  async execute(command: CancelTripCommand): Promise<void> {
    const loaded = await this.tripRepository.findById(command.tripId);

    if (!loaded) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    const trip = loaded.aggregate;
    if (trip.toSnapshot().userId !== command.userId) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    trip.cancel();
    await this.tripRepository.save(trip);
  }
}
