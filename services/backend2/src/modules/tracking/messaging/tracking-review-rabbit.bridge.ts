import { Injectable } from '@nestjs/common';
import type { PlaceReviewDomainEvent } from '../../place/shared/events/review-place.event';
import { TrackingRabbitPublisher } from './tracking-rabbit.publisher';

/** Thin bridge so PlaceModule can publish review events without circular imports. */
@Injectable()
export class TrackingReviewRabbitBridge {
  constructor(private readonly publisher: TrackingRabbitPublisher) {}

  async publishReviewEvent(event: PlaceReviewDomainEvent): Promise<void> {
    await this.publisher.publishReviewEvent(event);
  }
}
