import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InterestTagOrmEntity } from '../../core/database/entities/interest-tag.orm-entity';
import { InterestTagsModule } from '../../core/database/interest-tags.module';
import { PlaceOrmEntity } from '../place/infrastructure/persistence/typeorm/place.orm-entity';
import { User } from '../users/entities/user.entity';
import { TrackingJobProcessor } from './application/tracking-job.processor';
import { UserTagPreferenceSyncService } from './application/user-tag-preference-sync.service';
import { RecommendationLog } from './entities/recommendation-log.entity';
import { TrackingRabbitConnection } from './messaging/tracking-rabbit.connection';
import { TrackingRabbitConsumer } from './messaging/tracking-rabbit.consumer';
import { TrackingRabbitPublisher } from './messaging/tracking-rabbit.publisher';
import { TrackingReviewRabbitBridge } from './messaging/tracking-review-rabbit.bridge';
import { TrackingController } from './tracking.controller';
import { TrackingService } from './tracking.service';

/**
 * Tracking pipeline: POST /tracking → RabbitMQ → consumer → recommendation_logs (+ tag profile).
 * BullMQ tracking-queue removed; place rating snapshot still uses Bull separately.
 */
@Module({
  imports: [
    InterestTagsModule,
    TypeOrmModule.forFeature([
      RecommendationLog,
      PlaceOrmEntity,
      User,
      InterestTagOrmEntity,
    ]),
  ],
  controllers: [TrackingController],
  providers: [
    TrackingService,
    TrackingJobProcessor,
    UserTagPreferenceSyncService,
    TrackingRabbitConnection,
    TrackingRabbitPublisher,
    TrackingRabbitConsumer,
    TrackingReviewRabbitBridge,
  ],
  exports: [UserTagPreferenceSyncService, TrackingReviewRabbitBridge],
})
export class TrackingModule {}
