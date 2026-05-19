import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  ValidateIf,
} from 'class-validator';

function emptyToUndefined(value: unknown): unknown {
  if (value === '' || value === null) return undefined;
  return value;
}

export class UpdatePlaceDto {
  @IsString()
  @IsOptional()
  @IsNotEmpty()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  @IsNotEmpty()
  address?: string;

  @IsString()
  @IsOptional()
  @IsNotEmpty()
  category?: string;

  @IsUUID()
  @IsOptional()
  destinationId?: string | null;

  @Transform(({ value }) => emptyToUndefined(value))
  @ValidateIf((_, v) => v !== undefined)
  @IsUrl()
  @IsOptional()
  thumbnailUrl?: string;

  @Transform(({ value }) => emptyToUndefined(value))
  @ValidateIf((_, v) => v !== undefined)
  @IsUrl()
  @IsOptional()
  imageUrl?: string;
}
