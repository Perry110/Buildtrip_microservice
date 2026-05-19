import type { FavouritePlaceListReadModel } from '../ports/place-favourite-repository.port';

export interface FavouritePlaceListItemDto {
  favouriteId: string;
  favouritedAt: Date;
  place: {
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
    thumbnailUrl: string | null;
    categoryId: string | null;
    categoryName: string | null;
    destination: { id: string; slug: string; name: string } | null;
    communityRating: {
      averageRating: number | null;
      reviewCount: number;
    };
    seedRating: {
      averageRating: number | null;
      reviewCount: number;
    };
  };
}

export function toFavouritePlaceListItemDto(
  row: FavouritePlaceListReadModel,
): FavouritePlaceListItemDto {
  return {
    favouriteId: row.favouriteId,
    favouritedAt: row.favouritedAt,
    place: {
      id: row.placeId,
      name: row.name,
      address: row.address,
      lat: Number(row.lat),
      lng: Number(row.lng),
      thumbnailUrl: row.thumbnailUrl,
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      destination:
        row.destinationId && row.destinationSlug && row.destinationName
          ? {
              id: row.destinationId,
              slug: row.destinationSlug,
              name: row.destinationName,
            }
          : null,
      communityRating: {
        averageRating:
          row.averageRating !== null && row.averageRating !== undefined
            ? Number(row.averageRating)
            : null,
        reviewCount: Number(row.reviewCount ?? 0),
      },
      seedRating: {
        averageRating:
          row.seedAverageRating !== null ? Number(row.seedAverageRating) : null,
        reviewCount: Number(row.seedReviewCount ?? 0),
      },
    },
  };
}
