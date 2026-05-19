import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import type {
  AdminReviewListItem,
  NewPlaceReviewData,
  PlaceReviewDraft,
  PlaceReviewRepositoryPort,
  PlaceReviewRow,
  PublishedPlaceReviewContext,
} from '../../../../application/ports/place-review-repository.port';
import { catalogVisibleLegacyStatus } from '../../legacy-place-status';
import { PartnerOrmEntity } from '../partner.orm-entity';
import { PlaceOrmEntity } from '../place.orm-entity';
import { PlaceReviewOrmEntity } from '../review.orm-entity';
import { User } from '../../../../../users/entities/user.entity';

function toDateValue(value: unknown): Date {
  if (value instanceof Date) return value;
  if (typeof value === 'string' || typeof value === 'number') return new Date(value);
  return new Date(0);
}

@Injectable()
export class PlaceReviewRepository implements PlaceReviewRepositoryPort {
  constructor(
    @InjectRepository(PlaceReviewOrmEntity)
    private readonly reviewRepository: Repository<PlaceReviewOrmEntity>,
    @InjectRepository(PlaceOrmEntity)
    private readonly placeRepository: Repository<PlaceOrmEntity>,
    @InjectRepository(PartnerOrmEntity)
    private readonly partnerRepository: Repository<PartnerOrmEntity>,
  ) {}

  async findVisiblePlaceById(placeId: string): Promise<{ id: string } | null> {
    return this.placeRepository.findOne({
      where: {
        id: placeId,
        status: catalogVisibleLegacyStatus,
        deletedAt: IsNull(),
      },
      select: { id: true },
    });
  }

  async findPublishedPlaceReviewContext(
    placeId: string,
  ): Promise<PublishedPlaceReviewContext | null> {
    const place = await this.placeRepository.findOne({
      where: {
        id: placeId,
        status: catalogVisibleLegacyStatus,
        deletedAt: IsNull(),
      },
      select: { id: true, name: true, partnerId: true },
    });
    if (!place) {
      return null;
    }
    const partner = place.partnerId
      ? await this.partnerRepository.findOne({
          where: { id: place.partnerId },
          select: { ownerUserId: true },
        })
      : null;
    if (!partner?.ownerUserId) {
      return null;
    }
    return {
      id: place.id,
      name: place.name,
      ownerUserId: partner.ownerUserId,
    };
  }

  async findById(reviewId: string, withDeleted = false): Promise<PlaceReviewRow | null> {
    const row = await this.reviewRepository.findOne({
      where: { id: reviewId },
      withDeleted,
    });
    return row;
  }

  async findByUserAndPlace(userId: string, placeId: string): Promise<PlaceReviewRow | null> {
    return this.reviewRepository.findOne({
      where: { userId, placeId },
    });
  }

  async findByUserAndPlaceWithDeleted(
    userId: string,
    placeId: string,
  ): Promise<PlaceReviewRow | null> {
    return this.reviewRepository.findOne({
      where: { userId, placeId },
      withDeleted: true,
    });
  }

  async findByPlaceId(
    placeId: string,
    page: number,
    limit: number,
  ): Promise<{ items: PlaceReviewRow[]; total: number }> {
    const [items, total] = await this.reviewRepository.findAndCount({
      where: { placeId, deletedAt: IsNull() },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total };
  }

  create(data: NewPlaceReviewData): PlaceReviewDraft {
    return this.reviewRepository.create(data);
  }

  async save(review: PlaceReviewDraft | PlaceReviewRow): Promise<PlaceReviewRow> {
    return this.reviewRepository.save(review as PlaceReviewOrmEntity);
  }

  async restore(reviewId: string): Promise<void> {
    await this.reviewRepository.restore(reviewId);
  }

  async softDelete(reviewId: string): Promise<void> {
    await this.reviewRepository.softDelete(reviewId);
  }

  async findForAdmin(params: {
    page: number;
    limit: number;
    keyword?: string;
    rating?: number;
    status?: 'active' | 'deleted' | 'all';
  }): Promise<{ items: AdminReviewListItem[]; total: number }> {
    const { page, limit, keyword, rating, status = 'all' } = params;
    const qb = this.reviewRepository
      .createQueryBuilder('review')
      .withDeleted()
      .leftJoin(PlaceOrmEntity, 'place', 'place.id = review.placeId')
      .leftJoin(User, 'author', 'author.id = review.userId');

    if (status === 'active') {
      qb.andWhere('review.deletedAt IS NULL');
    } else if (status === 'deleted') {
      qb.andWhere('review.deletedAt IS NOT NULL');
    }

    if (rating) {
      qb.andWhere('review.rating = :rating', { rating });
    }

    if (keyword && keyword.trim()) {
      qb.andWhere(
        '(LOWER(place.name) LIKE :q OR LOWER(author.username) LIKE :q OR LOWER(COALESCE(review.comment, \'\')) LIKE :q)',
        { q: `%${keyword.trim().toLowerCase()}%` },
      );
    }

    const total = await qb.getCount();
    const rows = await qb
      .select([
        'review.id AS id',
        'review.placeId AS "placeId"',
        'review.userId AS "userId"',
        'review.rating AS rating',
        'review.comment AS comment',
        'review.createdAt AS "createdAt"',
        'review.updatedAt AS "updatedAt"',
        'review.deletedAt AS "deletedAt"',
        'COALESCE(place.name, \'-\') AS "placeName"',
        'COALESCE(author.username, \'unknown\') AS "authorName"',
      ])
      .orderBy('review.createdAt', 'DESC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getRawMany<Record<string, unknown>>();

    const items = rows.map((r) => ({
      id: String(r.id),
      placeId: String(r.placeId),
      placeName: String(r.placeName ?? '-'),
      userId: String(r.userId),
      authorName: String(r.authorName ?? 'unknown'),
      rating: Number(r.rating ?? 0),
      comment: typeof r.comment === 'string' ? r.comment : null,
      createdAt: toDateValue(r.createdAt),
      updatedAt: toDateValue(r.updatedAt),
      deletedAt: r.deletedAt ? toDateValue(r.deletedAt) : null,
    }));

    return { items, total };
  }
}

