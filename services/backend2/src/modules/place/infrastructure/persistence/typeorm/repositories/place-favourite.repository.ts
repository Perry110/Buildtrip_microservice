import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Repository } from 'typeorm';
import type {
  FavouritePlaceListReadModel,
  PlaceFavouriteDraft,
  PlaceFavouriteRepositoryPort,
  PlaceFavouriteRow,
} from '../../../../application/ports/place-favourite-repository.port';
import { legacyVisiblePlaceStatuses } from '../../legacy-place-status';
import { PlaceOrmEntity } from '../place.orm-entity';
import { PlaceCategoryOrmEntity } from '../place-category.orm-entity';
import { DestinationOrmEntity } from '../destination.orm-entity';
import { PlaceFavouriteOrmEntity } from '../place-favourite.orm-entity';

function toRow(entity: PlaceFavouriteOrmEntity): PlaceFavouriteRow {
  return {
    id: entity.id,
    userId: entity.userId,
    placeId: entity.placeId,
    deletedAt: entity.deletedAt ?? null,
  };
}

@Injectable()
export class PlaceFavouriteRepository implements PlaceFavouriteRepositoryPort {
  constructor(
    @InjectRepository(PlaceFavouriteOrmEntity)
    private readonly favouriteRepository: Repository<PlaceFavouriteOrmEntity>,
    @InjectRepository(PlaceOrmEntity)
    private readonly placeRepository: Repository<PlaceOrmEntity>,
  ) {}

  async findVisiblePlaceById(placeId: string): Promise<{ id: string } | null> {
    return this.placeRepository.findOne({
      where: {
        id: placeId,
        status: In([...legacyVisiblePlaceStatuses]),
        deletedAt: IsNull(),
      },
      select: { id: true },
    });
  }

  async findByUserAndPlace(
    userId: string,
    placeId: string,
    withDeleted = false,
  ): Promise<PlaceFavouriteRow | null> {
    const row = await this.favouriteRepository.findOne({
      where: { userId, placeId },
      withDeleted,
    });
    return row ? toRow(row) : null;
  }

  async findActivePlaceIdsByUser(userId: string): Promise<string[]> {
    const rows = await this.favouriteRepository.find({
      where: { userId, deletedAt: IsNull() },
      select: { placeId: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map((row) => row.placeId);
  }

  async listByUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: FavouritePlaceListReadModel[]; total: number }> {
    const qb = this.favouriteRepository
      .createQueryBuilder('f')
      .innerJoin(PlaceOrmEntity, 'p', 'p.id = f.placeId')
      .leftJoin(PlaceCategoryOrmEntity, 'c', 'c.id = p.categoryId')
      .leftJoin(DestinationOrmEntity, 'dest', 'dest.id = p.destinationId')
      .select([
        'f.id AS "favouriteId"',
        'f.createdAt AS "favouritedAt"',
        'p.id AS "placeId"',
        'p.name AS name',
        'p.address AS address',
        'p.lat AS lat',
        'p.lng AS lng',
        'p.thumbnailUrl AS "thumbnailUrl"',
        'p.categoryId AS "categoryId"',
        'c.name AS "categoryName"',
        'dest.id AS "destinationId"',
        'dest.slug AS "destinationSlug"',
        'dest.name AS "destinationName"',
        'p.seedAverageRating AS "seedAverageRating"',
        'COALESCE(p.seedReviewCount, 0) AS "seedReviewCount"',
        'p.averageRating AS "averageRating"',
        'COALESCE(p.reviewCount, 0) AS "reviewCount"',
      ])
      .where('f.userId = :userId', { userId })
      .andWhere('f.deletedAt IS NULL')
      .andWhere('p.deletedAt IS NULL')
      .andWhere('p.status IN (:...statuses)', {
        statuses: [...legacyVisiblePlaceStatuses],
      })
      .orderBy('f.createdAt', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit);

    const countQb = this.favouriteRepository
      .createQueryBuilder('f')
      .innerJoin(PlaceOrmEntity, 'p', 'p.id = f.placeId')
      .where('f.userId = :userId', { userId })
      .andWhere('f.deletedAt IS NULL')
      .andWhere('p.deletedAt IS NULL')
      .andWhere('p.status IN (:...statuses)', {
        statuses: [...legacyVisiblePlaceStatuses],
      });

    const [rawItems, total] = await Promise.all([
      qb.getRawMany<FavouritePlaceListReadModel>(),
      countQb.getCount(),
    ]);

    return { items: rawItems, total };
  }

  create(userId: string, placeId: string): PlaceFavouriteDraft {
    return this.favouriteRepository.create({ userId, placeId });
  }

  async save(favourite: PlaceFavouriteDraft | PlaceFavouriteRow): Promise<PlaceFavouriteRow> {
    const saved = await this.favouriteRepository.save(
      favourite as PlaceFavouriteOrmEntity,
    );
    return toRow(saved);
  }

  async restore(favouriteId: string): Promise<void> {
    await this.favouriteRepository.restore(favouriteId);
  }

  async softDelete(favouriteId: string): Promise<void> {
    await this.favouriteRepository.softDelete(favouriteId);
  }
}
