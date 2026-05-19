import { Injectable, Logger } from '@nestjs/common';
import { TrackingJobProcessor } from './application/tracking-job.processor';
import { TrackingPostDto, TrackingJobType } from './dto/tracking-post.dto';
import { TrackingRabbitPublisher } from './messaging/tracking-rabbit.publisher';
import { TrackingRabbitConnection } from './messaging/tracking-rabbit.connection';
import { TRACKING_JOBS } from './tracking.constants';
import type {
  LogActionJobPayload,
  LogImpressionsJobPayload,
} from './tracking.types';

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);

  constructor(
    private readonly rabbitPublisher: TrackingRabbitPublisher,
    private readonly rabbitConnection: TrackingRabbitConnection,
    private readonly processor: TrackingJobProcessor,
  ) {}

  async enqueue(dto: TrackingPostDto): Promise<void> {
    if (dto.jobType === TrackingJobType.LOG_IMPRESSIONS) {
      const payload: LogImpressionsJobPayload = {
        trace_id: dto.trace_id,
        user_id: dto.user_id,
        event_source: dto.event_source,
        places: (dto.places ?? []).map((p) => ({
          place_id: p.place_id,
          position_rank: p.position_rank,
          anchor_place_id: p.anchor_place_id ?? null,
          itinerary_step: p.itinerary_step,
          feat_bpr: p.feat_bpr,
          feat_dist: p.feat_dist,
          feat_tag_sim: p.feat_tag_sim,
          feat_pop: p.feat_pop,
        })),
      };
      await this.publishBehavior(TRACKING_JOBS.LOG_IMPRESSIONS, payload);
      return;
    }

    const payload: LogActionJobPayload = {
      trace_id: dto.trace_id,
      user_id: dto.user_id,
      place_id: dto.place_id as string,
      action_type: dto.action_type as number,
      event_source: dto.event_source,
      dwell_ms: dto.dwell_ms,
      rating_value: dto.rating_value,
    };
    await this.publishBehavior(TRACKING_JOBS.LOG_ACTION, payload);
  }

  /** RabbitMQ primary; inline processor fallback when broker unavailable. */
  private async publishBehavior(
    jobName: string,
    payload: LogImpressionsJobPayload | LogActionJobPayload,
  ): Promise<void> {
    if (!this.rabbitConnection.isEnabled()) {
      await this.processInline(jobName, payload);
      return;
    }

    const published = await this.rabbitPublisher.publishBehavior(jobName, payload);
    if (!published) {
      this.logger.warn(
        `RabbitMQ publish failed for ${jobName}; processing inline`,
      );
      await this.processInline(jobName, payload);
    }
  }

  private async processInline(
    jobName: string,
    payload: LogImpressionsJobPayload | LogActionJobPayload,
  ): Promise<void> {
    if (jobName === TRACKING_JOBS.LOG_IMPRESSIONS) {
      await this.processor.processLogImpressions(
        payload as LogImpressionsJobPayload,
      );
      return;
    }
    await this.processor.processLogAction(payload as LogActionJobPayload);
  }
}
