export interface PlaceFavouriteDraft {
  id?: string;
  userId: string;
  placeId: string;
  deletedAt?: Date | null;
}

export interface PlaceFavouriteRow extends PlaceFavouriteDraft {
  id: string;
}

export interface FavouritePlaceListReadModel {
  favouriteId: string;
  favouritedAt: Date;
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  thumbnailUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  destinationId: string | null;
  destinationSlug: string | null;
  destinationName: string | null;
  seedAverageRating: number | null;
  seedReviewCount: number;
  averageRating: number | null;
  reviewCount: number;
}

export interface PlaceFavouriteRepositoryPort {
  findVisiblePlaceById(placeId: string): Promise<{ id: string } | null>;
  findByUserAndPlace(
    userId: string,
    placeId: string,
    withDeleted?: boolean,
  ): Promise<PlaceFavouriteRow | null>;
  findActivePlaceIdsByUser(userId: string): Promise<string[]>;
  listByUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: FavouritePlaceListReadModel[]; total: number }>;
  create(userId: string, placeId: string): PlaceFavouriteDraft;
  save(favourite: PlaceFavouriteDraft | PlaceFavouriteRow): Promise<PlaceFavouriteRow>;
  restore(favouriteId: string): Promise<void>;
  softDelete(favouriteId: string): Promise<void>;
}
