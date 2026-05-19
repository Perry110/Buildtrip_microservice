import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, Repository } from 'typeorm';
import { InterestTagOrmEntity } from '../../../core/database/entities/interest-tag.orm-entity';
import { PlaceOrmEntity } from '../../place/infrastructure/persistence/typeorm/place.orm-entity';
import type { PlaceReviewDomainEvent } from '../../place/shared/events/review-place.event';
import { RedisService } from '../../../shared/redis/redis.service';
import { RecommendationLog } from '../entities/recommendation-log.entity';
import {
  BehaviorActionType,
  redisDeltaForAction,
} from '../tracking-action-type';
import type {
  LogActionJobPayload,
  LogImpressionsJobPayload,
} from '../tracking.types';
import { UserTagPreferenceSyncService } from './user-tag-preference-sync.service';

const NEUTRAL_FEAT = 0.5;

/** ML metadata keys in places.tagScores — not user interest tags. */
const EXCLUDED_PLACE_TAG_KEYS = new Set([
  'bpr_score',
  'bpr',
  'score',
  'popularity',
]);

@Injectable()
export class TrackingJobProcessor {
  private readonly logger = new Logger(TrackingJobProcessor.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly redisService: RedisService,
    private readonly tagPreferenceSync: UserTagPreferenceSyncService,
    @InjectRepository(InterestTagOrmEntity)
    private readonly tagRepository: Repository<InterestTagOrmEntity>,
  ) {}

  async processLogImpressions(data: LogImpressionsJobPayload): Promise<void> {
    const places = data.places ?? [];
    if (places.length === 0) {
      return;
    }

    const eventSource = data.event_source ?? 'discover';

    const values = places.map((p) => ({
      logId: randomUUID(),
      traceId: data.trace_id,
      userId: data.user_id,
      placeId: p.place_id,
      positionRank: p.position_rank,
      anchorPlaceId: p.anchor_place_id ?? null,
      itineraryStep: p.itinerary_step,
      featBpr: p.feat_bpr,
      featDist: p.feat_dist,
      featTagSim: p.feat_tag_sim,
      featPop: p.feat_pop,
      actionType: BehaviorActionType.IMPRESSION,
      eventSource,
      dwellMs: null,
      ratingValue: null,
    }));

    await this.dataSource
      .createQueryBuilder()
      .insert()
      .into(RecommendationLog)
      .values(values)
      .execute();
  }

  async processLogAction(data: LogActionJobPayload): Promise<void> {
    const eventSource = data.event_source ?? 'discover';
    const actionPatch = {
      actionType: data.action_type,
      eventSource,
      dwellMs: data.dwell_ms ?? null,
      ratingValue: data.rating_value ?? null,
    };

    const updateResult = await this.dataSource
      .createQueryBuilder()
      .update(RecommendationLog)
      .set(actionPatch)
      .where('trace_id = :traceId AND place_id = :placeId', {
        traceId: data.trace_id,
        placeId: data.place_id,
      })
      .execute();

    const updated =
      typeof updateResult.affected === 'number' ? updateResult.affected : 0;

    if (updated === 0) {
      await this.dataSource
        .createQueryBuilder()
        .insert()
        .into(RecommendationLog)
        .values({
          logId: randomUUID(),
          traceId: data.trace_id,
          userId: data.user_id,
          placeId: data.place_id,
          positionRank: 0,
          anchorPlaceId: data.anchor_place_id ?? null,
          itineraryStep: data.itinerary_step ?? 0,
          featBpr: data.feat_bpr ?? NEUTRAL_FEAT,
          featDist: data.feat_dist ?? NEUTRAL_FEAT,
          featTagSim: data.feat_tag_sim ?? NEUTRAL_FEAT,
          featPop: data.feat_pop ?? NEUTRAL_FEAT,
          ...actionPatch,
        })
        .execute();
    }

    await this.applyTagProfileDelta(data.user_id, data.place_id, data.action_type);
  }

  async processReviewEvent(event: PlaceReviewDomainEvent): Promise<void> {
    const { metadata, payload } = event;
    let actionType: number = BehaviorActionType.REVIEW_LOW;
    let ratingValue: number | null = null;

    if (metadata.eventType === 'ReviewCreated') {
      ratingValue = Number((payload as { rating: number }).rating ?? 0);
      actionType =
        ratingValue >= 4 ? BehaviorActionType.REVIEW_HIGH : BehaviorActionType.REVIEW_LOW;
    } else if (metadata.eventType === 'ReviewUpdated') {
      const p = payload as { newRating: number };
      ratingValue = Number(p.newRating ?? 0);
      actionType =
        ratingValue >= 4 ? BehaviorActionType.REVIEW_HIGH : BehaviorActionType.REVIEW_LOW;
    } else if (metadata.eventType === 'ReviewDeleted') {
      actionType = BehaviorActionType.REVIEW_LOW;
      ratingValue = Number((payload as { rating: number }).rating ?? 0);
    }

    const traceId = `review-${metadata.eventId}`;
    const userId = String((payload as { userId: string }).userId);
    const placeId = String((payload as { placeId: string }).placeId);

    await this.processLogAction({
      trace_id: traceId,
      user_id: userId,
      place_id: placeId,
      action_type: actionType,
      event_source: 'detail_page',
      rating_value: ratingValue ?? undefined,
    });
  }

  private async applyTagProfileDelta(
    userId: string,
    placeId: string,
    actionType: number,
  ): Promise<void> {
    const delta = redisDeltaForAction(actionType);
    if (delta === null || delta === 0) {
      return;
    }

    const place = await this.dataSource
      .createQueryBuilder(PlaceOrmEntity, 'place')
      .select(['place.tagScores'])
      .where('place.id = :id', { id: placeId })
      .getOne();

    const placeTagKeys = Object.keys(place?.tagScores ?? {});
    if (placeTagKeys.length === 0) {
      this.logger.debug(
        `No tags for place_id=${placeId}; skip profile update`,
      );
      return;
    }

    const profileTags = await this.resolveCatalogTagSlugs(placeTagKeys);
    if (profileTags.length === 0) {
      return;
    }

    const redis = this.redisService.getClient();
    const key = `user_profile:${userId}:tags`;
    const pipeline = redis.pipeline();
    for (const tag of profileTags) {
      pipeline.hincrbyfloat(key, tag, delta);
    }
    await pipeline.exec();

    await this.tagPreferenceSync.syncFromRedis(userId);
  }

  private normalizePlaceTagKeys(placeTagKeys: string[]): string[] {
    const seen = new Set<string>();
    const keys: string[] = [];
    for (const raw of placeTagKeys) {
      const key = raw.trim().toLowerCase();
      if (!key || EXCLUDED_PLACE_TAG_KEYS.has(key) || seen.has(key)) {
        continue;
      }
      seen.add(key);
      keys.push(key);
    }
    return keys;
  }

  private async resolveCatalogTagSlugs(placeTagKeys: string[]): Promise<string[]> {
    const normalized = this.normalizePlaceTagKeys(placeTagKeys);
    if (normalized.length === 0) {
      return [];
    }

    const rows = await this.tagRepository
      .createQueryBuilder('t')
      .select(['t.slug'])
      .where('t.isActive = :active', { active: true })
      .andWhere('LOWER(t.slug) IN (:...slugs)', { slugs: normalized })
      .getMany();

    if (rows.length > 0) {
      return rows.map((r) => r.slug);
    }

    return normalized;
  }
}
