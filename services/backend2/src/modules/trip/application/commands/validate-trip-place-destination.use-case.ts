import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';

import { ResourceNotFoundError } from '../../../../common/errors/app.error';
import { DestinationOrmEntity } from '../../../place/infrastructure/persistence/typeorm/destination.orm-entity';
import { PlaceOrmEntity } from '../../../place/infrastructure/persistence/typeorm/place.orm-entity';
import { TripPlaceDestinationMismatchError } from '../../domain/errors/trip-place-destination-mismatch.error';

@Injectable()
export class ValidateTripPlaceDestinationUseCase {
  constructor(
    @InjectRepository(DestinationOrmEntity)
    private readonly destinationRepository: Repository<DestinationOrmEntity>,
    @InjectRepository(PlaceOrmEntity)
    private readonly placeRepository: Repository<PlaceOrmEntity>,
  ) {}

  async assertDestinationExists(destinationId: string): Promise<void> {
    const destination = await this.destinationRepository.findOne({
      where: { id: destinationId },
    });

    if (!destination) {
      throw new ResourceNotFoundError('destination_not_found');
    }
  }

  async assertPlaceMatchesDestination(
    placeId: string,
    destinationId: string | null,
  ): Promise<void> {
    if (!destinationId) {
      return;
    }

    const place = await this.placeRepository.findOne({
      where: { id: placeId, deletedAt: IsNull() },
      select: ['id', 'destinationId'],
    });

    if (!place) {
      throw new ResourceNotFoundError('place_not_found');
    }

    if (place.destinationId !== destinationId) {
      throw new TripPlaceDestinationMismatchError();
    }
  }

  async assertPlacesMatchDestination(
    placeIds: string[],
    destinationId: string,
  ): Promise<void> {
    if (placeIds.length === 0) {
      return;
    }

    const uniquePlaceIds = [...new Set(placeIds)];
    const places = await this.placeRepository.find({
      where: { id: In(uniquePlaceIds), deletedAt: IsNull() },
      select: ['id', 'destinationId'],
    });

    if (places.length !== uniquePlaceIds.length) {
      throw new ResourceNotFoundError('place_not_found');
    }

    const hasMismatch = places.some((place) => place.destinationId !== destinationId);

    if (hasMismatch) {
      throw new TripPlaceDestinationMismatchError();
    }
  }
}
