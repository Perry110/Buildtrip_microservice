import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';

import { legacyVisiblePlaceStatuses } from '../../../place/infrastructure/persistence/legacy-place-status';
import { PlaceOrmEntity } from '../../../place/infrastructure/persistence/typeorm/place.orm-entity';
import type { TripAggregateSnapshot } from '../../domain/aggregates/trip.aggregate';
import type {
  RoutePlaceCoord,
  TripRouteOverviewPersisted,
  TripRouteWaypointSnapshot,
} from '../../domain/value-objects/trip-route-overview-snapshot.vo';

@Injectable()
export class BuildTripRouteOverviewUseCase {
  constructor(
    @InjectRepository(PlaceOrmEntity)
    private readonly placeRepository: Repository<PlaceOrmEntity>,
  ) {}

  async execute(snapshot: TripAggregateSnapshot): Promise<TripRouteOverviewPersisted> {
    const placeIds = new Set<string>();
    for (const day of snapshot.days) {
      for (const item of day.items) {
        placeIds.add(item.placeId);
      }
    }

    const places = await this.findPublishedRoutePlaces([...placeIds]);
    return this.build(snapshot, places);
  }

  private build(
    snapshot: TripAggregateSnapshot,
    places: RoutePlaceCoord[],
  ): TripRouteOverviewPersisted {
    const placeById = new Map(places.map((p) => [p.id, p]));
    const waypoints: TripRouteWaypointSnapshot[] = [];

    const sortedDays = [...snapshot.days].sort((a, b) => a.dayIndex - b.dayIndex);

    for (const day of sortedDays) {
      const sortedItems = [...day.items].sort((a, b) => a.sortOrder - b.sortOrder);

      for (const item of sortedItems) {
        const place = placeById.get(item.placeId);
        if (!place) {
          continue;
        }

        const lat = Number(place.lat);
        const lng = Number(place.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          continue;
        }

        waypoints.push({
          tripItemId: item.id,
          placeId: item.placeId,
          dayIndex: day.dayIndex,
          sortOrder: item.sortOrder,
          name: place.name,
          lat,
          lng,
        });
      }
    }

    return {
      generatedAt: new Date().toISOString(),
      tripVersion: snapshot.version,
      waypoints,
    };
  }

  private async findPublishedRoutePlaces(placeIds: string[]): Promise<RoutePlaceCoord[]> {
    if (placeIds.length === 0) {
      return [];
    }

    const uniquePlaceIds = [...new Set(placeIds)];
    const places = await this.placeRepository.find({
      where: {
        id: In(uniquePlaceIds),
        deletedAt: IsNull(),
        status: In([...legacyVisiblePlaceStatuses]),
      },
      select: ['id', 'name', 'lat', 'lng'],
    });

    const coords: RoutePlaceCoord[] = [];

    for (const place of places) {
      const lat = Number.parseFloat(String(place.lat));
      const lng = Number.parseFloat(String(place.lng));
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        continue;
      }
      coords.push({
        id: place.id,
        name: place.name,
        lat,
        lng,
      });
    }

    return coords;
  }
}
