import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

const ENSURE_USER_PLACE_FAVOURITES_SQL = `
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS "user_place_favourites" (
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deletedAt" TIMESTAMPTZ,
  "userId" uuid NOT NULL,
  "placeId" uuid NOT NULL,
  CONSTRAINT "PK_user_place_favourites_id" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "IDX_user_place_favourites_user_place_unique"
  ON "user_place_favourites" ("userId", "placeId");

CREATE INDEX IF NOT EXISTS "IDX_user_place_favourites_user_id"
  ON "user_place_favourites" ("userId");
`;

/**
 * Ensures favourites table exists when TypeORM synchronize is off (Docker production).
 */
@Injectable()
export class PlaceFavouriteSchemaEnsureService implements OnModuleInit {
  private readonly logger = new Logger(PlaceFavouriteSchemaEnsureService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.dataSource.query(ENSURE_USER_PLACE_FAVOURITES_SQL);
      this.logger.log('user_place_favourites schema ensured');
    } catch (err) {
      this.logger.warn(
        `Could not ensure user_place_favourites table: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
