import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('recommendation_logs')
@Index('IDX_recommendation_logs_trace_id', ['traceId'])
@Index('IDX_recommendation_logs_user_id', ['userId'])
export class RecommendationLog {
  @PrimaryGeneratedColumn('uuid', { name: 'log_id' })
  logId!: string;

  @Column({ type: 'varchar', length: 128, name: 'trace_id' })
  traceId!: string;

  @Column({ type: 'varchar', length: 255, name: 'user_id' })
  userId!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;

  @Column({ type: 'varchar', length: 36, name: 'place_id' })
  placeId!: string;

  @Column({ type: 'int', name: 'position_rank', default: 0 })
  positionRank!: number;

  @Column({ type: 'varchar', length: 36, name: 'anchor_place_id', nullable: true })
  anchorPlaceId!: string | null;

  @Column({ type: 'int', name: 'itinerary_step', default: 0 })
  itineraryStep!: number;

  @Column({ type: 'double precision', name: 'feat_bpr', default: 0.5 })
  featBpr!: number;

  @Column({ type: 'double precision', name: 'feat_dist', default: 0.5 })
  featDist!: number;

  @Column({ type: 'double precision', name: 'feat_tag_sim', default: 0.5 })
  featTagSim!: number;

  @Column({ type: 'double precision', name: 'feat_pop', default: 0.5 })
  featPop!: number;

  @Column({ type: 'int', name: 'action_type', default: 0 })
  actionType!: number;

  @Column({ type: 'varchar', length: 32, name: 'event_source', default: 'discover' })
  eventSource!: string;

  @Column({ type: 'int', name: 'dwell_ms', nullable: true })
  dwellMs!: number | null;

  @Column({ type: 'smallint', name: 'rating_value', nullable: true })
  ratingValue!: number | null;
}
