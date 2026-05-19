import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PLACE_FAVOURITE_REPOSITORY } from '../favourite.di-token';
import type { PlaceFavouriteRepositoryPort } from '../ports/place-favourite-repository.port';

export interface RemoveFavouriteCommand {
  userId: string;
  placeId: string;
}

@Injectable()
export class RemoveFavouriteUseCase {
  constructor(
    @Inject(PLACE_FAVOURITE_REPOSITORY)
    private readonly favouriteRepository: PlaceFavouriteRepositoryPort,
  ) {}

  async execute(command: RemoveFavouriteCommand): Promise<void> {
    const existing = await this.favouriteRepository.findByUserAndPlace(
      command.userId,
      command.placeId,
    );
    if (!existing) {
      throw new NotFoundException('favourite_not_found');
    }
    await this.favouriteRepository.softDelete(existing.id);
  }
}
