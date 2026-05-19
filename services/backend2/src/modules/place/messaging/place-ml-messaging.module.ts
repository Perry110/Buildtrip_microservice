import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlaceMlOutboxOrmEntity } from './place-ml-outbox.orm-entity';
import { PlaceMlOutboxRelayService } from './place-ml-outbox-relay.service';
import { PlaceMlOutboxWriterService } from './place-ml-outbox-writer.service';

@Module({
  imports: [TypeOrmModule.forFeature([PlaceMlOutboxOrmEntity])],
  providers: [PlaceMlOutboxWriterService, PlaceMlOutboxRelayService],
  exports: [PlaceMlOutboxWriterService, TypeOrmModule],
})
export class PlaceMlMessagingModule {}
