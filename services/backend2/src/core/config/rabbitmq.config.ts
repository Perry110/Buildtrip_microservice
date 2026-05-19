import { registerAs } from '@nestjs/config';

export interface RabbitMqConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  placeEventsExchange: string;
  placeProjectionRoutingKey: string;
  relayIntervalMs: number;
  relayBatchSize: number;
  relayEnabled: boolean;
  /** Tracking behavior logs (POST /tracking → worker). */
  trackingExchange: string;
  trackingBehaviorRoutingKey: string;
  trackingReviewRoutingKey: string;
  trackingConsumerEnabled: boolean;
}

export default registerAs(
  'rabbitmq',
  (): RabbitMqConfig => {
    const host = (process.env.RABBITMQ_HOST ?? '').trim();
    return {
      host,
      port: parseInt(process.env.RABBITMQ_PORT ?? '5672', 10),
      user: process.env.RABBITMQ_USER ?? 'guest',
      password: process.env.RABBITMQ_PASSWORD ?? 'guest',
      placeEventsExchange:
        process.env.PLACE_ML_RABBITMQ_EXCHANGE ?? 'place.events',
      placeProjectionRoutingKey:
        process.env.PLACE_ML_RABBITMQ_ROUTING_KEY ?? 'place.projection.v1',
      relayIntervalMs: parseInt(
        process.env.PLACE_ML_OUTBOX_RELAY_INTERVAL_MS ?? '2000',
        10,
      ),
      relayBatchSize: parseInt(
        process.env.PLACE_ML_OUTBOX_RELAY_BATCH_SIZE ?? '50',
        10,
      ),
      relayEnabled:
        (process.env.PLACE_ML_OUTBOX_RELAY_ENABLED ?? 'true').toLowerCase() ===
          'true' && Boolean(host),
      trackingExchange:
        process.env.TRACKING_RABBITMQ_EXCHANGE ?? 'tracking.events',
      trackingBehaviorRoutingKey:
        process.env.TRACKING_BEHAVIOR_ROUTING_KEY ?? 'tracking.behavior.v1',
      trackingReviewRoutingKey:
        process.env.TRACKING_REVIEW_ROUTING_KEY ?? 'tracking.review.v1',
      trackingConsumerEnabled:
        (process.env.TRACKING_RABBITMQ_CONSUMER_ENABLED ?? 'true').toLowerCase() ===
          'true' && Boolean(host),
    };
  },
);
