import { Injectable } from '@nestjs/common';
import type { PlaceReviewEventPublisherPort } from '../../application/ports/place-review-event-publisher.port';
import type { PlaceReviewDomainEvent } from '../../shared/events/review-place.event';
import { TrackingReviewRabbitBridge } from '../../../tracking/messaging/tracking-review-rabbit.bridge';
import { BullPlaceReviewEventPublisher } from './bull-place-review-event.publisher';

@Injectable()
export class CompositePlaceReviewEventPublisher implements PlaceReviewEventPublisherPort {
  constructor(
    private readonly bullPublisher: BullPlaceReviewEventPublisher,
    private readonly trackingBridge: TrackingReviewRabbitBridge,
  ) {}

  async publish(event: PlaceReviewDomainEvent): Promise<void> {
    await this.bullPublisher.publish(event);
    await this.trackingBridge.publishReviewEvent(event);
  }
}
