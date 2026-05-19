import { ApiProperty } from '@nestjs/swagger';

export class TripRouteWaypointResponseDto {
  @ApiProperty({ format: 'uuid' })
  tripItemId!: string;

  @ApiProperty({ format: 'uuid' })
  placeId!: string;

  @ApiProperty()
  dayIndex!: number;

  @ApiProperty()
  sortOrder!: number;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  lat!: number;

  @ApiProperty()
  lng!: number;
}

export class TripRouteOverviewResponseDto {
  @ApiProperty({ description: 'ISO 8601 — when this snapshot was generated' })
  generatedAt!: string;

  @ApiProperty({ description: 'Trip aggregate version at rebuild time' })
  tripVersion!: number;

  @ApiProperty({ type: [TripRouteWaypointResponseDto] })
  waypoints!: TripRouteWaypointResponseDto[];
}
