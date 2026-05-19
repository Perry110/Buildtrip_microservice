import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationPreferenceEntity } from '../../../modules/notification/entities/notification-preference.entity';
import { DestinationOrmEntity } from '../../../modules/place/infrastructure/persistence/typeorm/destination.orm-entity';
import { PlaceCategoryOrmEntity } from '../../../modules/place/infrastructure/persistence/typeorm/place-category.orm-entity';
import { PlaceOrmEntity } from '../../../modules/place/infrastructure/persistence/typeorm/place.orm-entity';
import { User } from '../../../modules/users/entities/user.entity';
import { backendEnvFilePaths } from '../../../config/env-paths';
import { InterestTagOrmEntity } from '../entities/interest-tag.orm-entity';
import { PlatformSqlMigrationService } from '../platform-sql-migration.service';
import { DestinationSeeder } from './seeders/destination.seeder';
import { InterestTagSeeder } from './seeders/interest-tag.seeder';
import { NotificationPreferenceSeeder } from './seeders/notification-preference.seeder';
import { PlaceCategorySeeder } from './seeders/place-category.seeder';
import { PlaceSeeder } from './seeders/place.seeder';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: backendEnvFilePaths(),
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: parseInt(config.get<string>('DB_PORT', '5432'), 10),
        username: config.get<string>('DB_USER', 'postgres'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_NAME', 'postgres'),
        entities: [
          DestinationOrmEntity,
          PlaceCategoryOrmEntity,
          PlaceOrmEntity,
          InterestTagOrmEntity,
          User,
          NotificationPreferenceEntity,
        ],
        synchronize: false,
        logging: false,
      }),
    }),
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
    DestinationSeeder,
    PlaceCategorySeeder,
    InterestTagSeeder,
    PlaceSeeder,
    NotificationPreferenceSeeder,
  ],
})
export class SeederModule {}
