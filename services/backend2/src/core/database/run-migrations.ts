import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { backendEnvFilePaths } from '../../config/env-paths';
import { DatabaseModule } from '../../shared/database/database.module';
import { PlatformDatabaseModule } from './platform-database.module';
import { PlatformSqlMigrationService } from './platform-sql-migration.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: backendEnvFilePaths(),
    }),
    DatabaseModule,
    PlatformDatabaseModule,
  ],
})
class MigrationCliModule {}

const logger = new Logger('DbMigrate');

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(MigrationCliModule, {
    logger: ['log', 'warn', 'error'],
  });
  try {
    await app.get(PlatformSqlMigrationService).runPending();
    logger.log('Done.');
  } finally {
    await app.close();
  }
}

void main().catch((err) => {
  logger.error(err instanceof Error ? err.stack : err);
  process.exit(1);
});
