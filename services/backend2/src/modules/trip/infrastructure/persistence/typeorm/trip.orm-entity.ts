import { Column, Entity, Index, OneToMany } from 'typeorm';

import { BaseEntity } from '../../../../../core/database/base.entity';
import { TripStatus } from '../../../domain/enums/trip-status.enum';
import { TripDayOrmEntity } from './trip-day.orm-entity';

@Entity('trips')
@Index('IDX_trips_user_status_start_date', ['userId', 'status', 'startDate'])
export class TripOrmEntity extends BaseEntity {
  @Column({ type: 'uuid' })
  userId!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'uuid', nullable: true })
  destinationId!: string | null;

  @Column({ type: 'date' })
  startDate!: string;

  @Column({ type: 'date' })
  endDate!: string;

  @Column({ type: 'varchar', length: 32 })
  status!: TripStatus;

  @Column({ type: 'int', default: 0 })
  version!: number;

  /** Frozen waypoint snapshot for maps — rebuilt explicitly via POST .../route-overview/rebuild */
  @Column({ type: 'jsonb', nullable: true })
  routeOverview!: unknown | null;

  @OneToMany(() => TripDayOrmEntity, (day) => day.trip, {
    cascade: ['insert', 'update', 'remove'],
    eager: false,
    orphanedRowAction: 'delete',
  })
  days!: TripDayOrmEntity[];
}
