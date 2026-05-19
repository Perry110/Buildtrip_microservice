import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DestinationOrmEntity } from '../../modules/place/infrastructure/persistence/typeorm/destination.orm-entity';
import { PlaceCategoryOrmEntity } from '../../modules/place/infrastructure/persistence/typeorm/place-category.orm-entity';
import { NotificationPreferenceEntity } from '../../modules/notification/entities/notification-preference.entity';
import { PlaceOrmEntity } from '../../modules/place/infrastructure/persistence/typeorm/place.orm-entity';
import { User } from '../../modules/users/entities/user.entity';
import { InterestTagOrmEntity } from './entities/interest-tag.orm-entity';
import { InterestTagsModule } from './interest-tags.module';
import { PlatformBootstrapService } from './platform-bootstrap.service';
import { PlatformSqlMigrationService } from './platform-sql-migration.service';
import { DestinationSeeder } from './seeds/seeders/destination.seeder';
import { InterestTagSeeder } from './seeds/seeders/interest-tag.seeder';
import { PlaceCategorySeeder } from './seeds/seeders/place-category.seeder';
import { NotificationPreferenceSeeder } from './seeds/seeders/notification-preference.seeder';
import { PlaceSeeder } from './seeds/seeders/place.seeder';

@Module({
  imports: [
    InterestTagsModule,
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
    PlatformSqlMigrationService,
    PlatformBootstrapService,
    DestinationSeeder,
    PlaceCategorySeeder,
    InterestTagSeeder,
    PlaceSeeder,
    NotificationPreferenceSeeder,
  ],
  exports: [PlatformSqlMigrationService, InterestTagSeeder],
})
export class PlatformDatabaseModule {}
