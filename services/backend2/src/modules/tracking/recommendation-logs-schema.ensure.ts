import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

const ENSURE_RECOMMENDATION_LOGS_SQL = `
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS recommendation_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trace_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  place_id VARCHAR(36) NOT NULL,
  position_rank INTEGER NOT NULL DEFAULT 0,
  anchor_place_id VARCHAR(36),
  itinerary_step INTEGER NOT NULL DEFAULT 0,
  feat_bpr DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  feat_dist DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  feat_tag_sim DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  feat_pop DOUBLE PRECISION NOT NULL DEFAULT 0.5,
  action_type INTEGER NOT NULL DEFAULT 0,
  event_source VARCHAR(32) NOT NULL DEFAULT 'discover',
  dwell_ms INTEGER,
  rating_value SMALLINT
);

CREATE INDEX IF NOT EXISTS IDX_recommendation_logs_trace_id ON recommendation_logs (trace_id);
CREATE INDEX IF NOT EXISTS IDX_recommendation_logs_user_id ON recommendation_logs (user_id);

ALTER TABLE recommendation_logs ADD COLUMN IF NOT EXISTS event_source VARCHAR(32) NOT NULL DEFAULT 'discover';
ALTER TABLE recommendation_logs ADD COLUMN IF NOT EXISTS dwell_ms INTEGER;
ALTER TABLE recommendation_logs ADD COLUMN IF NOT EXISTS rating_value SMALLINT;
`;

@Injectable()
export class RecommendationLogsSchemaEnsureService implements OnModuleInit {
  private readonly logger = new Logger(RecommendationLogsSchemaEnsureService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.dataSource.query(ENSURE_RECOMMENDATION_LOGS_SQL);
      this.logger.log('recommendation_logs schema ensured');
    } catch (err) {
      this.logger.warn(
        `Could not ensure recommendation_logs: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
