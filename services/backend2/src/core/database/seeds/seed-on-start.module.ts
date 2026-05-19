import { Injectable, Logger, Module, OnApplicationBootstrap } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationPreferenceEntity } from '../../../modules/notification/entities/notification-preference.entity';
import { DestinationOrmEntity } from '../../../modules/place/infrastructure/persistence/typeorm/destination.orm-entity';
import { PlaceCategoryOrmEntity } from '../../../modules/place/infrastructure/persistence/typeorm/place-category.orm-entity';
import { PlaceOrmEntity } from '../../../modules/place/infrastructure/persistence/typeorm/place.orm-entity';
import { User } from '../../../modules/users/entities/user.entity';
import { DestinationSeeder } from './seeders/destination.seeder';
import { NotificationPreferenceSeeder } from './seeders/notification-preference.seeder';
import { PlaceCategorySeeder } from './seeders/place-category.seeder';
import { InterestTagOrmEntity } from '../entities/interest-tag.orm-entity';
import { InterestTagSeeder } from './seeders/interest-tag.seeder';
import { PlaceSeeder } from './seeders/place.seeder';

@Injectable()
class SeedOnStartService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedOnStartService.name);

  constructor(
    private readonly destinationSeeder: DestinationSeeder,
    private readonly placeCategorySeeder: PlaceCategorySeeder,
    private readonly interestTagSeeder: InterestTagSeeder,
    private readonly placeSeeder: PlaceSeeder,
    private readonly notificationPreferenceSeeder: NotificationPreferenceSeeder,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    this.logger.log('Running startup seeders...');
    try {
      await this.destinationSeeder.run();
      await this.placeCategorySeeder.run();
      await this.interestTagSeeder.run();
      await this.placeSeeder.run();
      await this.notificationPreferenceSeeder.run();
      this.logger.log('Startup seeding completed successfully.');
    } catch (error) {
      this.logger.error(
        'Startup seeding failed',
        error instanceof Error ? error.stack : error,
      );
    }
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DestinationOrmEntity,
      PlaceCategoryOrmEntity,
      PlaceOrmEntity,
      InterestTagOrmEntity,
      User,
      NotificationPreferenceEntity,
    ]),
  ],
  providers: [
    DestinationSeeder,
    PlaceCategorySeeder,
    InterestTagSeeder,
    PlaceSeeder,
    NotificationPreferenceSeeder,
    SeedOnStartService,
  ],
})
export class SeedOnStartModule {}
