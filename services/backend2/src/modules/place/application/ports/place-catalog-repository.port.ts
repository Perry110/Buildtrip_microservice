export type PlaceCatalogSort = 'newest' | 'rating_desc' | 'name_asc';

export interface SearchPlacesQuery {
  q?: string;
  categoryId?: string;
  destinationId?: string;
  minRating?: number;
  sort: PlaceCatalogSort;
  page: number;
  limit: number;
}

export interface FindNearbyPlacesQuery {
  lat: number;
  lng: number;
  radiusInMeters: number;
  limit: number;
}

export interface PlaceRatingReadModel {
  averageRating: number | null;
  reviewCount: number;
}

export interface PlaceDestinationReadModel {
  id: string;
  slug: string;
  name: string;
}

export interface PlaceCatalogListItemReadModel {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  thumbnailUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  destination: PlaceDestinationReadModel | null;
  seedRating: PlaceRatingReadModel;
  communityRating: PlaceRatingReadModel;
}

export interface PlaceCatalogDetailReadModel
  extends PlaceCatalogListItemReadModel {
  description: string | null;
  imageUrls: string[] | null;
}

export interface PlaceCategoryReadModel {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
}

export interface NearbyPlaceReadModel extends PlaceCatalogListItemReadModel {
  distanceInMeters: number;
}

export interface PaginatedPlaceCatalogItems {
  items: PlaceCatalogListItemReadModel[];
  total: number;
  page: number;
  limit: number;
}

export interface PlaceCatalogRepositoryPort {
  search(query: SearchPlacesQuery): Promise<PaginatedPlaceCatalogItems>;
  findById(placeId: string): Promise<PlaceCatalogDetailReadModel | null>;
  listCategories(): Promise<PlaceCategoryReadModel[]>;
  listDestinations(): Promise<PlaceDestinationReadModel[]>;
  findNearby(query: FindNearbyPlacesQuery): Promise<NearbyPlaceReadModel[]>;
}
