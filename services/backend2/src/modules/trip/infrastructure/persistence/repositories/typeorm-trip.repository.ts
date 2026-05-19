import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import type {
  TripRepositoryFindResult,
  TripRepositoryPort,
} from '../../../application/ports/trip.repository.port';
import { TripAggregate } from '../../../domain/aggregates/trip.aggregate';
import type {
  TripRouteOverviewPersisted,
  TripRouteWaypointSnapshot,
} from '../../../domain/value-objects/trip-route-overview-snapshot.vo';
import { TripMapper } from '../mappers/trip.mapper';
import { TripDayOrmEntity } from '../typeorm/trip-day.orm-entity';
import { TripItemOrmEntity } from '../typeorm/trip-item.orm-entity';
import { TripOrmEntity } from '../typeorm/trip.orm-entity';
import { TripStatus } from '../../../domain/enums/trip-status.enum';

function coerceRouteOverview(raw: Record<string, unknown> | null | undefined): TripRouteOverviewPersisted | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const generatedAt = typeof raw.generatedAt === 'string' ? raw.generatedAt : null;
  const tripVersion = typeof raw.tripVersion === 'number' ? raw.tripVersion : Number(raw.tripVersion ?? NaN);
  const wpRaw = raw.waypoints;
  if (!generatedAt || !Number.isFinite(tripVersion) || !Array.isArray(wpRaw)) {
    return null;
  }
  const waypoints: TripRouteWaypointSnapshot[] = [];
  for (const row of wpRaw) {
    if (!row || typeof row !== 'object') continue;
    const o = row as Record<string, unknown>;
    const tripItemId = typeof o.tripItemId === 'string' ? o.tripItemId : '';
    const placeId = typeof o.placeId === 'string' ? o.placeId : '';
    const name = typeof o.name === 'string' ? o.name : '';
    const dayIndex = Number(o.dayIndex ?? NaN);
    const sortOrder = Number(o.sortOrder ?? NaN);
    const lat = Number(o.lat ?? NaN);
    const lng = Number(o.lng ?? NaN);
    if (!tripItemId || !placeId || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (!Number.isFinite(dayIndex) || !Number.isFinite(sortOrder)) continue;
    waypoints.push({ tripItemId, placeId, dayIndex, sortOrder, name, lat, lng });
  }
  if (!waypoints.length) return null;
  return { generatedAt, tripVersion, waypoints };
}

@Injectable()
export class TypeormTripRepository implements TripRepositoryPort {
  constructor(
    @InjectRepository(TripOrmEntity)
    private readonly repository: Repository<TripOrmEntity>,
    private readonly mapper: TripMapper,
  ) {}

  async save(trip: TripAggregate): Promise<void> {
    const incoming = this.mapper.toPersistence(trip);

    await this.repository.manager.transaction(async (em) => {
      const tripExists = await em.exists(TripOrmEntity, { where: { id: incoming.id } });

      if (!tripExists) {
        incoming.routeOverview = null;
        incoming.days.forEach((day) => {
          day.trip = incoming;
          for (const item of day.items ?? []) {
            item.tripDay = day;
          }
        });
        await em.save(incoming);
        return;
      }

      const prevTripRow = await em.findOne(TripOrmEntity, {
        where: { id: incoming.id },
        select: { routeOverview: true },
      });
      incoming.routeOverview = prevTripRow?.routeOverview ?? null;

      const dayRepo = em.getRepository(TripDayOrmEntity);
      const existingDayRows = await dayRepo.find({
        where: { tripId: incoming.id },
        select: { id: true },
        withDeleted: false,
      });
      const incomingDayIds = new Set(incoming.days.map((d) => d.id));
      const removedDayIds = existingDayRows
        .map((row) => row.id)
        .filter((id) => !incomingDayIds.has(id));

      if (removedDayIds.length > 0) {
        await em.softDelete(TripItemOrmEntity, { tripDayId: In(removedDayIds) });
        await em.softDelete(TripDayOrmEntity, { id: In(removedDayIds) });
      }

      const itemRepo = em.getRepository(TripItemOrmEntity);
      for (const day of incoming.days) {
        const existingItemRows = await itemRepo.find({
          where: { tripDayId: day.id },
          select: { id: true },
          withDeleted: false,
        });
        const incomingItemIds = new Set((day.items ?? []).map((i) => i.id));
        const removedItemIds = existingItemRows
          .map((row) => row.id)
          .filter((id) => !incomingItemIds.has(id));
        if (removedItemIds.length > 0) {
          await em.softDelete(TripItemOrmEntity, { id: In(removedItemIds) });
        }
      }

      incoming.days.forEach((day) => {
        day.trip = incoming;
        for (const item of day.items ?? []) {
          item.tripDay = day;
        }
      });

      await em.save(incoming);
    });
  }

  async findById(id: string): Promise<TripRepositoryFindResult | null> {
    const orm = await this.repository.findOne({
      where: { id },
      relations: {
        days: {
          items: true,
        },
      },
    });

    if (!orm) {
      return null;
    }

    const aggregate = this.mapper.toDomain(orm);
    const routeOverviewSnapshot = coerceRouteOverview(
      orm.routeOverview as Record<string, unknown> | null | undefined,
    );

    return { aggregate, routeOverviewSnapshot };
  }

  async saveRouteOverviewSnapshot(tripId: string, snapshot: TripRouteOverviewPersisted): Promise<void> {
    await this.repository.update({ id: tripId }, { routeOverview: snapshot });
  }

  async findByUserId(input: { userId: string; page: number; limit: number }): Promise<TripAggregate[]> {
    const offset = (input.page - 1) * input.limit;

    const ormTrips = await this.repository.find({
      where: { userId: input.userId, status: In([TripStatus.DRAFT, TripStatus.UPCOMING, TripStatus.ONGOING, TripStatus.COMPLETED]) },
      order: { updatedAt: 'DESC' },
      skip: offset,
      take: input.limit,
      relations: {
        days: {
          items: true,
        },
      },
    });

    return ormTrips.map((t) => this.mapper.toDomain(t));
  }
}
