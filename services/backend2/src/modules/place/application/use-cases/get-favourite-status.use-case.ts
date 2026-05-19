import { Inject, Injectable } from '@nestjs/common';
import { PLACE_FAVOURITE_REPOSITORY } from '../favourite.di-token';
import type { PlaceFavouriteRepositoryPort } from '../ports/place-favourite-repository.port';

export interface GetFavouriteStatusQuery {
  userId: string;
  placeId: string;
}

@Injectable()
export class GetFavouriteStatusUseCase {
  constructor(
    @Inject(PLACE_FAVOURITE_REPOSITORY)
    private readonly favouriteRepository: PlaceFavouriteRepositoryPort,
  ) {}

  async execute(query: GetFavouriteStatusQuery): Promise<{ favourited: boolean }> {
    const row = await this.favouriteRepository.findByUserAndPlace(
      query.userId,
      query.placeId,
    );
    return { favourited: row !== null };
  }
}
