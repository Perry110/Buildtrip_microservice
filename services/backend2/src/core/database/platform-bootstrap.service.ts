import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DestinationSeeder } from './seeds/seeders/destination.seeder';
import { InterestTagSeeder } from './seeds/seeders/interest-tag.seeder';
import { PlaceCategorySeeder } from './seeds/seeders/place-category.seeder';
import { NotificationPreferenceSeeder } from './seeds/seeders/notification-preference.seeder';
import { PlaceSeeder } from './seeds/seeders/place.seeder';
import { PlatformSqlMigrationService } from './platform-sql-migration.service';

@Injectable()
export class PlatformBootstrapService implements OnModuleInit {
  private readonly logger = new Logger(PlatformBootstrapService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly migrations: PlatformSqlMigrationService,
    private readonly destinationSeeder: DestinationSeeder,
    private readonly placeCategorySeeder: PlaceCategorySeeder,
    private readonly interestTagSeeder: InterestTagSeeder,
    private readonly placeSeeder: PlaceSeeder,
    private readonly notificationPreferenceSeeder: NotificationPreferenceSeeder,
  ) {}

  async onModuleInit(): Promise<void> {
    const runMigrations =
      this.configService.get<string>('RUN_MIGRATIONS_ON_START', 'true').toLowerCase() !==
      'false';

    if (runMigrations) {
      try {
        await this.migrations.runPending();
      } catch (err) {
        this.logger.error(
          'Platform migrations failed',
          err instanceof Error ? err.stack : String(err),
        );
        throw err;
      }
    }

    const seedOnStart =
      this.configService.get<string>('SEED_ON_START', 'false').toLowerCase() === 'true';

    if (!seedOnStart) {
      return;
    }

    this.logger.log('SEED_ON_START=true — loading platform reference data from CSV...');
    try {
      await this.destinationSeeder.run();
      await this.placeCategorySeeder.run();
      await this.interestTagSeeder.run();
      await this.placeSeeder.run();
      await this.notificationPreferenceSeeder.run();
      this.logger.log('Platform CSV seed completed.');
    } catch (err) {
      this.logger.error(
        'Platform CSV seed failed',
        err instanceof Error ? err.stack : String(err),
      );
    }
  }
}
