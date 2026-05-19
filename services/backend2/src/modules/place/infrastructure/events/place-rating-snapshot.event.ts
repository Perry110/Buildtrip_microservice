import { OnQueueFailed, Process, Processor } from '@nestjs/bull';
import { Injectable, Logger } from '@nestjs/common';
import type { Job } from 'bull';
import { PlaceRatingSnapshotService } from '../../application/queries/place-rating-snapshot.queries.js';
import {
  APPLY_REVIEW_EVENT_JOB,
  RECONCILE_RATING_SNAPSHOT_JOB,
} from '../../shared/events/review-place.event';

export const PLACE_RATING_SNAPSHOT_QUEUE = 'place-rating-snapshot';
export const APPLY_PLACE_RATING_UPDATED_JOB = 'apply-place-rating-updated';

export interface PlaceRatingUpdatedDomainEvent {
  metadata: {
    eventId: string;
    eventType: string;
    aggregateId: string;
  };
  payload: {
    placeId: string;
    [key: string]: unknown;
  };
}

@Injectable()
@Processor(PLACE_RATING_SNAPSHOT_QUEUE)
export class PlaceRatingSnapshotConsumer {
  private readonly logger = new Logger(PlaceRatingSnapshotConsumer.name);

  constructor(private readonly snapshotService: PlaceRatingSnapshotService) {}

  @Process(APPLY_PLACE_RATING_UPDATED_JOB)
  async handleApplyPlaceRatingUpdated(job: unknown): Promise<void> {
    const typedJob = job as { data: PlaceRatingUpdatedDomainEvent };
    await this.snapshotService.applyPlaceRatingUpdatedEvent(typedJob.data);
  }

  @Process(APPLY_REVIEW_EVENT_JOB)
  async handleApplyReviewEvent(job: unknown): Promise<void> {
    const typedJob = job as { data: PlaceRatingUpdatedDomainEvent };
    await this.snapshotService.applyPlaceRatingUpdatedEvent(typedJob.data);
  }

  /**
   * Repeatable cron-style job registered on this queue elsewhere (Redis).
   * Handler must exist or Bull fails with "Missing process handler".
   * Replace with real reconciliation when implemented.
   */
  @Process(RECONCILE_RATING_SNAPSHOT_JOB)
  async handleReconcileRatingSnapshot(): Promise<void> {
    this.logger.debug('reconcile-rating-snapshot: no-op (reconciliation not implemented)');
  }

  @OnQueueFailed()
  async handleFailed(job: Job, error: Error): Promise<void> {
    const maxAttempts = job.opts?.attempts ?? 1;
    if (job.attemptsMade >= maxAttempts) {
      const data = job.data as PlaceRatingUpdatedDomainEvent | undefined;
      await this.snapshotService.markEventDeadLetter(data, error, job.id);
      this.logger.error(
        `Queue job failed after max attempts: name=${job.name} id=${job.id} error=${error.message}`,
      );
    }
  }
}
