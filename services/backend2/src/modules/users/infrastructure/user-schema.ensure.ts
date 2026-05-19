import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

const ENSURE_USER_TAG_PREFERENCES_SQL = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS tag_preferences jsonb DEFAULT '{}'::jsonb;
`;

@Injectable()
export class UserSchemaEnsureService implements OnModuleInit {
  private readonly logger = new Logger(UserSchemaEnsureService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.dataSource.query(ENSURE_USER_TAG_PREFERENCES_SQL);
      this.logger.log('users.tag_preferences column ensured');
    } catch (err) {
      this.logger.warn(
        `Could not ensure users.tag_preferences: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
