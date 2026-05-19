import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InterestTagOrmEntity } from './entities/interest-tag.orm-entity';
import { InterestTagSeeder } from './seeds/seeders/interest-tag.seeder';

@Module({
  imports: [TypeOrmModule.forFeature([InterestTagOrmEntity])],
  providers: [InterestTagSeeder],
  exports: [InterestTagSeeder, TypeOrmModule],
})
export class InterestTagsModule {}
