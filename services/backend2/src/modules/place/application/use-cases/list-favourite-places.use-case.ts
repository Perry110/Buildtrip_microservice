import { Inject, Injectable } from '@nestjs/common';
import { toFavouritePlaceListItemDto } from '../mappers/favourite-place-list.mapper';
import { PLACE_FAVOURITE_REPOSITORY } from '../favourite.di-token';
import type { PlaceFavouriteRepositoryPort } from '../ports/place-favourite-repository.port';

export interface ListFavouritePlacesQuery {
  userId: string;
  page: number;
  limit: number;
}

@Injectable()
export class ListFavouritePlacesUseCase {
  constructor(
    @Inject(PLACE_FAVOURITE_REPOSITORY)
    private readonly favouriteRepository: PlaceFavouriteRepositoryPort,
  ) {}

  async execute(query: ListFavouritePlacesQuery) {
    const { items, total } = await this.favouriteRepository.listByUser(
      query.userId,
      query.page,
      query.limit,
    );

    return {
      items: items.map(toFavouritePlaceListItemDto),
      total,
      page: query.page,
      limit: query.limit,
    };
  }
}
