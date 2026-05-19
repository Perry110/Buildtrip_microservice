import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RabbitMqConfig } from '../../../core/config/rabbitmq.config';
import type { PlaceReviewDomainEvent } from '../../place/shared/events/review-place.event';
import {
  TRACKING_RABBIT_MESSAGE_TYPES,
} from '../tracking.constants';
import type {
  LogActionJobPayload,
  LogImpressionsJobPayload,
} from '../tracking.types';
import { TrackingRabbitConnection } from './tracking-rabbit.connection';

@Injectable()
export class TrackingRabbitPublisher {
  private readonly logger = new Logger(TrackingRabbitPublisher.name);

  constructor(
    private readonly connection: TrackingRabbitConnection,
    private readonly configService: ConfigService,
  ) {}

  async publishBehavior(
    jobName: string,
    payload: LogImpressionsJobPayload | LogActionJobPayload,
  ): Promise<boolean> {
    const bundle = await this.connection.getChannel();
    if (!bundle) {
      return false;
    }
    const mq = this.configService.get<RabbitMqConfig>('rabbitmq')!;
    const body = Buffer.from(
      JSON.stringify({
        type: jobName,
        payload,
        publishedAt: new Date().toISOString(),
      }),
    );
    return bundle.channel.publish(
      mq.trackingExchange,
      mq.trackingBehaviorRoutingKey,
      body,
      { persistent: true, contentType: 'application/json' },
    );
  }

  async publishReviewEvent(event: PlaceReviewDomainEvent): Promise<void> {
    const bundle = await this.connection.getChannel();
    if (!bundle) {
      return;
    }
    const mq = this.configService.get<RabbitMqConfig>('rabbitmq')!;
    const body = Buffer.from(
      JSON.stringify({
        type: TRACKING_RABBIT_MESSAGE_TYPES.REVIEW_EVENT,
        payload: event,
        publishedAt: new Date().toISOString(),
      }),
    );
    const ok = bundle.channel.publish(
      mq.trackingExchange,
      mq.trackingReviewRoutingKey,
      body,
      { persistent: true, contentType: 'application/json' },
    );
    if (!ok) {
      this.logger.warn('tracking review publish buffer full');
    }
  }
}
