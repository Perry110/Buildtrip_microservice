import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { TRIP_ITEM_TYPES } from '../../trip-item-type.constants';
import { TripResponseDto } from './trip-response.dto';

export class TripCalendarEventDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  dayId!: string;

  @ApiProperty()
  dayIndex!: number;

  @ApiProperty({ format: 'date' })
  date!: string;

  @ApiProperty({ format: 'uuid' })
  placeId!: string;

  @ApiProperty({ enum: TRIP_ITEM_TYPES })
  type!: string;

  @ApiProperty({ example: '09:00' })
  startTime!: string;

  @ApiProperty({ example: '11:00' })
  endTime!: string;

  @ApiProperty()
  startAt!: string;

  @ApiProperty()
  endAt!: string;

  @ApiPropertyOptional()
  note?: string | null;

  @ApiProperty()
  sortOrder!: number;
}

export class ItineraryViewResponseDto {
  @ApiProperty({ type: TripResponseDto })
  trip!: TripResponseDto;

  @ApiProperty({ type: [TripCalendarEventDto] })
  events!: TripCalendarEventDto[];
}
