import { BadRequestException, Inject, Injectable } from '@nestjs/common';

import { ResourceNotFoundError } from '../../../../../common/errors/app.error';
import type { TripRouteOverviewPersisted } from '../../../domain/value-objects/trip-route-overview-snapshot.vo';
import { BuildTripRouteOverviewUseCase } from '../../queries/build-trip-route-overview.use-case';
import { TRIP_REPOSITORY } from '../../../trip.di-tokens';
import type { TripRepositoryPort } from '../../ports/trip.repository.port';
import {
  RebuildTripRouteOverviewCommand,
  RebuildTripRouteOverviewHandler,
} from '../handles/rebuild-trip-route-overview.handler';

@Injectable()
export class RebuildTripRouteOverviewHandlerImpl implements RebuildTripRouteOverviewHandler {
  constructor(
    @Inject(TRIP_REPOSITORY)
    private readonly tripRepository: TripRepositoryPort,
    private readonly buildTripRouteOverview: BuildTripRouteOverviewUseCase,
  ) {}

  async execute(command: RebuildTripRouteOverviewCommand): Promise<TripRouteOverviewPersisted> {
    const loaded = await this.tripRepository.findById(command.tripId);

    if (!loaded) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    const snap = loaded.aggregate.toSnapshot();

    if (snap.userId !== command.userId) {
      throw new ResourceNotFoundError('trip_not_found');
    }

    if (snap.days.every((day) => day.items.length === 0)) {
      throw new BadRequestException('trip_route_overview_requires_at_least_one_item');
    }

    const doc = await this.buildTripRouteOverview.execute(snap);

    if (!doc.waypoints.length) {
      throw new BadRequestException('trip_route_overview_no_resolvable_places');
    }

    await this.tripRepository.saveRouteOverviewSnapshot(command.tripId, doc);

    return doc;
  }
}
