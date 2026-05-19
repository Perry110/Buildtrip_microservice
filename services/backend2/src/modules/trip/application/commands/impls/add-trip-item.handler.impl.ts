import { Inject, Injectable } from '@nestjs/common';

import { ResourceNotFoundError } from '../../../../../common/errors/app.error';
import { TRIP_REPOSITORY } from '../../../trip.di-tokens';
import { ValidateTripPlaceDestinationUseCase } from '../validate-trip-place-destination.use-case';
import type { TripRepositoryPort } from '../../ports/trip.repository.port';
import { AddTripItemCommand, AddTripItemHandler } from '../handles/add-trip-item.handler';

@Injectable()
export class AddTripItemHandlerImpl implements AddTripItemHandler {
  constructor(
    @Inject(TRIP_REPOSITORY)
    private readonly tripRepository: TripRepositoryPort,
    private readonly validateTripPlaceDestination: ValidateTripPlaceDestinationUseCase,
  ) {}

  async execute(command: AddTripItemCommand): Promise<void> {
    const loaded = await this.tripRepository.findById(command.tripId);

    if (!loaded) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    const trip = loaded.aggregate;

    const snapshot = trip.toSnapshot();

    if (snapshot.userId !== command.userId) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    await this.validateTripPlaceDestination.assertPlaceMatchesDestination(
      command.placeId,
      snapshot.destinationId,
    );

    trip.addItem({
      tripDayId: command.dayId,
      placeId: command.placeId,
      type: command.type,
      startTime: command.startTime,
      endTime: command.endTime,
      note: command.note,
      sortOrder: command.sortOrder,
    });

    await this.tripRepository.save(trip);
  }
}
