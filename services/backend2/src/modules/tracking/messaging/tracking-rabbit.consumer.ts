import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { RabbitMqConfig } from '../../../core/config/rabbitmq.config';
import type { PlaceReviewDomainEvent } from '../../place/shared/events/review-place.event';
import { TrackingJobProcessor } from '../application/tracking-job.processor';
import {
  TRACKING_JOBS,
  TRACKING_RABBIT_MESSAGE_TYPES,
} from '../tracking.constants';
import type {
  LogActionJobPayload,
  LogImpressionsJobPayload,
} from '../tracking.types';
import type { AmqpChannelLike } from './tracking-rabbit.connection';
import { TrackingRabbitConnection } from './tracking-rabbit.connection';

const BEHAVIOR_QUEUE = 'tracking.behavior.queue';
const REVIEW_QUEUE = 'tracking.review.queue';

@Injectable()
export class TrackingRabbitConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TrackingRabbitConsumer.name);
  private behaviorConsumerTag?: string;
  private reviewConsumerTag?: string;

  constructor(
    private readonly connection: TrackingRabbitConnection,
    private readonly configService: ConfigService,
    private readonly processor: TrackingJobProcessor,
  ) {}

  async onModuleInit(): Promise<void> {
    const mq = this.configService.get<RabbitMqConfig>('rabbitmq');
    if (!mq?.trackingConsumerEnabled) {
      this.logger.log('Tracking RabbitMQ consumer disabled');
      return;
    }

    const bundle = await this.connection.getChannel();
    if (!bundle) {
      this.logger.warn('Tracking RabbitMQ consumer skipped (no broker)');
      return;
    }

    const { channel, mq: cfg } = bundle;

    await this.setupQueue(
      channel,
      cfg.trackingExchange,
      cfg.trackingBehaviorRoutingKey,
      BEHAVIOR_QUEUE,
    );
    await this.setupQueue(
      channel,
      cfg.trackingExchange,
      cfg.trackingReviewRoutingKey,
      REVIEW_QUEUE,
    );

    const behavior = await channel.consume(
      BEHAVIOR_QUEUE,
      (msg) => void this.onBehaviorMessage(msg),
      { noAck: false },
    );
    this.behaviorConsumerTag = behavior.consumerTag;

    const review = await channel.consume(
      REVIEW_QUEUE,
      (msg) => void this.onReviewMessage(msg),
      { noAck: false },
    );
    this.reviewConsumerTag = review.consumerTag;

    this.logger.log(
      `Tracking RabbitMQ consumer listening (${BEHAVIOR_QUEUE}, ${REVIEW_QUEUE})`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    const bundle = await this.connection.getChannel();
    if (!bundle?.channel) {
      return;
    }
    if (this.behaviorConsumerTag) {
      await bundle.channel.cancel(this.behaviorConsumerTag);
    }
    if (this.reviewConsumerTag) {
      await bundle.channel.cancel(this.reviewConsumerTag);
    }
  }

  private async setupQueue(
    channel: AmqpChannelLike,
    exchange: string,
    routingKey: string,
    queueName: string,
  ): Promise<void> {
    await channel.assertQueue(queueName, { durable: true });
    await channel.bindQueue(queueName, exchange, routingKey);
    await channel.prefetch(10);
  }

  private async onBehaviorMessage(msg: { content: Buffer } | null): Promise<void> {
    if (!msg) {
      return;
    }
    const bundle = await this.connection.getChannel();
    if (!bundle) {
      return;
    }
    const { channel } = bundle;

    try {
      const parsed = JSON.parse(msg.content.toString('utf8')) as {
        type: string;
        payload: LogImpressionsJobPayload | LogActionJobPayload;
      };

      if (parsed.type === TRACKING_JOBS.LOG_IMPRESSIONS) {
        await this.processor.processLogImpressions(
          parsed.payload as LogImpressionsJobPayload,
        );
      } else if (parsed.type === TRACKING_JOBS.LOG_ACTION) {
        await this.processor.processLogAction(parsed.payload as LogActionJobPayload);
      } else {
        this.logger.warn(`Unknown behavior message type: ${parsed.type}`);
      }

      channel.ack(msg);
    } catch (err) {
      this.logger.warn(
        `Behavior message failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      channel.nack(msg, false, true);
    }
  }

  private async onReviewMessage(msg: { content: Buffer } | null): Promise<void> {
    if (!msg) {
      return;
    }
    const bundle = await this.connection.getChannel();
    if (!bundle) {
      return;
    }
    const { channel } = bundle;

    try {
      const parsed = JSON.parse(msg.content.toString('utf8')) as {
        type: string;
        payload: PlaceReviewDomainEvent;
      };
      if (parsed.type === TRACKING_RABBIT_MESSAGE_TYPES.REVIEW_EVENT) {
        await this.processor.processReviewEvent(parsed.payload);
      }
      channel.ack(msg);
    } catch (err) {
      this.logger.warn(
        `Review message failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      channel.nack(msg, false, true);
    }
  }
}
