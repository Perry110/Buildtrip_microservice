import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../../../core/database/base.entity';

@Entity('user_place_favourites')
@Index('IDX_user_place_favourites_user_place_unique', ['userId', 'placeId'], {
  unique: true,
})
@Index('IDX_user_place_favourites_user_id', ['userId'])
export class PlaceFavouriteOrmEntity extends BaseEntity {
  @ApiProperty()
  @Column({ type: 'uuid' })
  userId!: string;

  @ApiProperty()
  @Column({ type: 'uuid' })
  placeId!: string;
}
