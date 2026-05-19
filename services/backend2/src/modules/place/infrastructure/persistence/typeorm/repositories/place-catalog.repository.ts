import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository, SelectQueryBuilder } from 'typeorm';
import { catalogVisibleLegacyStatus } from '../../legacy-place-status.js';
import { PlaceCategoryOrmEntity } from '../place-category.orm-entity.js';
import { DestinationOrmEntity } from '../destination.orm-entity.js';
import { PlaceOrmEntity } from '../place.orm-entity.js';
import {
  FindNearbyPlacesQuery,
  NearbyPlaceReadModel,
  PaginatedPlaceCatalogItems,
  PlaceCatalogDetailReadModel,
  PlaceCatalogListItemReadModel,
  PlaceCatalogRepositoryPort,
  PlaceCategoryReadModel,
  PlaceDestinationReadModel,
  SearchPlacesQuery,
} from '../../../../application/ports/place-catalog-repository.port.js';

@Injectable()
export class PlaceCatalogRepository implements PlaceCatalogRepositoryPort {
  constructor(
    @InjectRepository(PlaceOrmEntity)
    private readonly placeRepository: Repository<PlaceOrmEntity>,
    @InjectRepository(PlaceCategoryOrmEntity)
    private readonly categoryRepository: Repository<PlaceCategoryOrmEntity>,
    @InjectRepository(DestinationOrmEntity)
    private readonly destinationRepository: Repository<DestinationOrmEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async search(query: SearchPlacesQuery): Promise<PaginatedPlaceCatalogItems> {
    const searchExpression = this.getCatalogSearchExpression();
    const ratingExpression = this.getCatalogEffectiveRatingExpression();
    const qb = this.placeRepository
      .createQueryBuilder('p')
      .leftJoin(PlaceCategoryOrmEntity, 'c', 'c.id = p.categoryId')
      .leftJoin(DestinationOrmEntity, 'dest', 'dest.id = p.destinationId')
      .select([
        'p.id AS id',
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
      .where('1=1')
      .offset((query.page - 1) * query.limit)
      .limit(query.limit);
    this.applyVisiblePlaceFilter(qb);

    if (query.q) {
      qb.andWhere(`${searchExpression} ILIKE :kw`, {
        kw: `%${query.q}%`,
      });
    }

    if (query.categoryId) {
      qb.andWhere('p.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    if (query.destinationId) {
      qb.andWhere('p.destinationId = :destinationId', {
        destinationId: query.destinationId,
      });
    }

    if (query.minRating !== undefined) {
      qb.andWhere(`${ratingExpression} >= :minRating`, {
        minRating: query.minRating,
      });
    }

    switch (query.sort) {
      case 'rating_desc':
        qb.orderBy(ratingExpression, 'DESC', 'NULLS LAST');
        qb.addOrderBy('p."id"', 'ASC');
        break;
      case 'name_asc':
        qb.orderBy('p."name"', 'ASC');
        qb.addOrderBy('p."id"', 'ASC');
        break;
      case 'newest':
      default:
        qb.orderBy('p."updatedAt"', 'DESC');
        qb.addOrderBy('p."id"', 'DESC');
    }

    const countQb = this.placeRepository.createQueryBuilder('p').where('1=1');
    this.applyVisiblePlaceFilter(countQb);

    if (query.q) {
      countQb
        .leftJoin(PlaceCategoryOrmEntity, 'c', 'c.id = p.categoryId')
        .andWhere(`${searchExpression} ILIKE :kw`, {
          kw: `%${query.q}%`,
        });
    }
    if (query.categoryId) {
      countQb.andWhere('p.categoryId = :categoryId', { categoryId: query.categoryId });
    }
    if (query.destinationId) {
      countQb.andWhere('p.destinationId = :destinationId', {
        destinationId: query.destinationId,
      });
    }
    if (query.minRating !== undefined) {
      countQb.andWhere(`${ratingExpression} >= :minRating`, {
        minRating: query.minRating,
      });
    }

    const [rows, total] = await Promise.all([qb.getRawMany<PlaceSearchRow>(), countQb.getCount()]);

    return {
      items: rows.map((row) => this.toListItem(row)),
      total,
      page: query.page,
      limit: query.limit,
    };
  }

  async findById(placeId: string): Promise<PlaceCatalogDetailReadModel | null> {
    const qb = this.placeRepository
      .createQueryBuilder('p')
      .leftJoin(PlaceCategoryOrmEntity, 'c', 'c.id = p.categoryId')
      .leftJoin(DestinationOrmEntity, 'dest', 'dest.id = p.destinationId')
      .select([
        'p.id AS id',
        'p.name AS name',
        'p.description AS description',
        'p.address AS address',
        'p.lat AS lat',
        'p.lng AS lng',
        'p.imageUrls AS "imageUrls"',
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
      .where('p."id" = :placeId', { placeId });
    this.applyVisiblePlaceFilter(qb);

    const row = await qb.getRawOne<PlaceDetailRow>();

    if (!row) {
      return null;
    }

    return this.toDetailItem(row);
  }

  async listCategories(): Promise<PlaceCategoryReadModel[]> {
    const categories = await this.categoryRepository
      .createQueryBuilder('c')
      .innerJoin(PlaceOrmEntity, 'p', 'c.id = p.categoryId')
      .select([
        'c.id AS id',
        'c.name AS name',
        'c.slug AS slug',
        'c.parentId AS "parentId"',
      ])
      .andWhere('p.status = :status', { status: catalogVisibleLegacyStatus })
      .andWhere('p.deletedAt IS NULL')
      .groupBy('c.id')
      .addGroupBy('c.name')
      .addGroupBy('c.slug')
      .addGroupBy('c.parentId')
      .orderBy('c.name', 'ASC')
      .getRawMany<CategoryRow>();

    return categories.map((item) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
      parentId: item.parentId ?? null,
    }));
  }

  async listDestinations(): Promise<PlaceDestinationReadModel[]> {
    const rows = await this.destinationRepository.find({
      order: { name: 'ASC' },
    });
    return rows.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
    }));
  }

  async findNearby(query: FindNearbyPlacesQuery): Promise<NearbyPlaceReadModel[]> {
    const rows = await this.runNearbyQueryWithTimeout(query, 1500);
    return rows.map((row) => ({
      ...this.toListItem(row),
      distanceInMeters: Number(row.distanceInMeters),
    }));
  }

  private destinationFromRow(row: PlaceSearchRow): PlaceDestinationReadModel | null {
    if (!row.destinationId) {
      return null;
    }
    return {
      id: row.destinationId,
      slug: row.destinationSlug ?? '',
      name: row.destinationName ?? '',
    };
  }

  private toListItem(row: PlaceSearchRow): PlaceCatalogListItemReadModel {
    return {
      id: row.id,
      name: row.name,
      address: row.address,
      lat: Number(row.lat),
      lng: Number(row.lng),
      thumbnailUrl: row.thumbnailUrl ?? null,
      categoryId: row.categoryId ?? null,
      categoryName: row.categoryName ?? null,
      destination: this.destinationFromRow(row),
      seedRating: {
        averageRating: row.seedAverageRating === null ? null : Number(row.seedAverageRating),
        reviewCount: row.seedReviewCount ?? 0,
      },
      communityRating: {
        averageRating: row.averageRating === null ? null : Number(row.averageRating),
        reviewCount: row.reviewCount ?? 0,
      },
    };
  }

  private toDetailItem(row: PlaceDetailRow): PlaceCatalogDetailReadModel {
    return {
      ...this.toListItem(row),
      description: row.description ?? null,
      imageUrls: row.imageUrls ?? null,
    };
  }

  private applyVisiblePlaceFilter(qb: SelectQueryBuilder<PlaceOrmEntity>): void {
    qb.andWhere('p.status = :status', { status: catalogVisibleLegacyStatus }).andWhere(
      'p.deletedAt IS NULL',
    );
  }

  private getCatalogSearchExpression(): string {
    return `(COALESCE(p.name, '') || ' ' || COALESCE(p.address, '') || ' ' || COALESCE(p.description, '') || ' ' || COALESCE(c.name, ''))`;
  }

  private getCatalogEffectiveRatingExpression(): string {
    return `COALESCE(p."averageRating", p."seedAverageRating")`;
  }

  private async runNearbyQueryWithTimeout(
    query: FindNearbyPlacesQuery,
    timeoutMs: number,
  ): Promise<NearbySearchRow[]> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.query(`SET LOCAL statement_timeout = ${timeoutMs}`);

      const rows = await queryRunner.query(
        `
          SELECT
            p."id" AS "id",
            p."name" AS "name",
            p."address" AS "address",
            p."lat" AS "lat",
            p."lng" AS "lng",
            p."thumbnailUrl" AS "thumbnailUrl",
            p."categoryId" AS "categoryId",
            c."name" AS "categoryName",
            dest."id" AS "destinationId",
            dest."slug" AS "destinationSlug",
            dest."name" AS "destinationName",
            p."seedAverageRating" AS "seedAverageRating",
            COALESCE(p."seedReviewCount", 0)::int AS "seedReviewCount",
            p."averageRating" AS "averageRating",
            COALESCE(p."reviewCount", 0)::int AS "reviewCount",
            ST_Distance(
              ST_SetSRID(ST_MakePoint(p."lng"::double precision, p."lat"::double precision), 4326)::geography,
              ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
            ) AS "distanceInMeters"
          FROM "places" p
          LEFT JOIN "place_categories" c ON c."id" = p."categoryId"
          LEFT JOIN "destinations" dest ON dest."id" = p."destinationId"
          WHERE p."status" = $3
            AND p."deletedAt" IS NULL
            AND ST_DWithin(
              ST_SetSRID(ST_MakePoint(p."lng"::double precision, p."lat"::double precision), 4326)::geography,
              ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
              $4
            )
          ORDER BY
            ST_SetSRID(ST_MakePoint(p."lng"::double precision, p."lat"::double precision), 4326)::geography
            <->
            ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography ASC,
            p."id" ASC
          LIMIT $5
        `,
        [query.lng, query.lat, catalogVisibleLegacyStatus, query.radiusInMeters, query.limit],
      );

      await queryRunner.commitTransaction();
      return rows as NearbySearchRow[];
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

interface PlaceSearchRow {
  id: string;
  name: string;
  address: string;
  lat: string;
  lng: string;
  thumbnailUrl: string | null;
  categoryId: string | null;
  categoryName: string | null;
  destinationId: string | null;
  destinationSlug: string | null;
  destinationName: string | null;
  seedAverageRating: string | null;
  seedReviewCount: number | null;
  averageRating: string | null;
  reviewCount: number | null;
}

interface PlaceDetailRow extends PlaceSearchRow {
  description: string | null;
  imageUrls: string[] | null;
}

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
}

interface NearbySearchRow extends PlaceSearchRow {
  distanceInMeters: string;
}
