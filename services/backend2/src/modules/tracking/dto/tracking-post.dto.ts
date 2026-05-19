import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  TRACKING_ACTION_TYPES,
  TRACKING_EVENT_SOURCES,
} from '../tracking-action-type';

export enum TrackingJobType {
  LOG_IMPRESSIONS = 'LOG_IMPRESSIONS',
  LOG_ACTION = 'LOG_ACTION',
}

export class PlaceImpressionItemDto {
  @IsString()
  place_id!: string;

  @IsInt()
  position_rank!: number;

  @IsOptional()
  @IsString()
  anchor_place_id?: string | null;

  @IsInt()
  itinerary_step!: number;

  @IsNumber()
  feat_bpr!: number;

  @IsNumber()
  feat_dist!: number;

  @IsNumber()
  feat_tag_sim!: number;

  @IsNumber()
  feat_pop!: number;
}

export class TrackingPostDto {
  @IsEnum(TrackingJobType)
  jobType!: TrackingJobType;

  @IsString()
  trace_id!: string;

  @IsString()
  user_id!: string;

  @IsOptional()
  @IsIn(TRACKING_EVENT_SOURCES)
  event_source?: (typeof TRACKING_EVENT_SOURCES)[number];

  @ValidateIf((o: TrackingPostDto) => o.jobType === TrackingJobType.LOG_IMPRESSIONS)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PlaceImpressionItemDto)
  places?: PlaceImpressionItemDto[];

  @ValidateIf((o: TrackingPostDto) => o.jobType === TrackingJobType.LOG_ACTION)
  @IsString()
  place_id?: string;

  @ValidateIf((o: TrackingPostDto) => o.jobType === TrackingJobType.LOG_ACTION)
  @IsIn(TRACKING_ACTION_TYPES as unknown as number[])
  action_type?: number;

  @ValidateIf((o: TrackingPostDto) => o.jobType === TrackingJobType.LOG_ACTION)
  @IsOptional()
  @IsInt()
  @Min(0)
  dwell_ms?: number;

  @ValidateIf((o: TrackingPostDto) => o.jobType === TrackingJobType.LOG_ACTION)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating_value?: number;
}
