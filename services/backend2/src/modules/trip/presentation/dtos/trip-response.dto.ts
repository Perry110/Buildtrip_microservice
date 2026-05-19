import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TripStatus } from '../../domain/enums/trip-status.enum';
import { TRIP_ITEM_TYPES } from '../../trip-item-type.constants';
import { TripRouteOverviewResponseDto } from './trip-route-overview-response.dto';

export class TripItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  placeId!: string;

  @ApiProperty({ enum: TRIP_ITEM_TYPES })
  type!: string;

  @ApiProperty({ example: '09:00' })
  startTime!: string;

  @ApiProperty({ example: '11:00' })
  endTime!: string;

  @ApiProperty({ description: 'Canonical UTC instant for calendar views (ISO 8601)' })
  startAt!: string;

  @ApiProperty({ description: 'Canonical UTC instant for calendar views (ISO 8601)' })
  endAt!: string;

  @ApiPropertyOptional()
  note?: string | null;

  @ApiProperty()
  sortOrder!: number;
}

export class TripDayResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  dayIndex!: number;

  @ApiProperty({ format: 'date' })
  date!: string;

  @ApiProperty({ type: [TripItemResponseDto] })
  items!: TripItemResponseDto[];
}

export class TripResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  destinationId!: string | null;

  @ApiProperty({ format: 'date' })
  startDate!: string;

  @ApiProperty({ format: 'date' })
  endDate!: string;

  @ApiProperty({ enum: TripStatus })
  status!: TripStatus;

  @ApiProperty()
  version!: number;

  @ApiProperty({ type: [TripDayResponseDto] })
  days!: TripDayResponseDto[];

  @ApiPropertyOptional({
    type: TripRouteOverviewResponseDto,
    nullable: true,
    description:
      'Frozen itinerary geo for maps — rebuilt via POST /trips/:tripId/route-overview/rebuild after saves.',
  })
  routeOverview?: TripRouteOverviewResponseDto | null;
}
