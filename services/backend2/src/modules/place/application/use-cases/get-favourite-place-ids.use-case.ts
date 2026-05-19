import { Inject, Injectable } from '@nestjs/common';
import { PLACE_FAVOURITE_REPOSITORY } from '../favourite.di-token';
import type { PlaceFavouriteRepositoryPort } from '../ports/place-favourite-repository.port';

export interface GetFavouritePlaceIdsQuery {
  userId: string;
}

@Injectable()
export class GetFavouritePlaceIdsUseCase {
  constructor(
    @Inject(PLACE_FAVOURITE_REPOSITORY)
    private readonly favouriteRepository: PlaceFavouriteRepositoryPort,
  ) {}

  execute(query: GetFavouritePlaceIdsQuery): Promise<string[]> {
    return this.favouriteRepository.findActivePlaceIdsByUser(query.userId);
  }
}
