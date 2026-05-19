import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('places')
export class PlaceOrmEntity {
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 500 })
  address!: string;

  @Column({ type: 'numeric', precision: 10, scale: 7 })
  lat!: string;

  @Column({ type: 'numeric', precision: 10, scale: 7 })
  lng!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  /** CSV / import baseline rating (displayed as seedRating). */
  @Column({ type: 'numeric', precision: 3, scale: 2, nullable: true })
  seedAverageRating!: string | null;

  @Column({ type: 'int', nullable: true })
  seedReviewCount!: number | null;

  /** Community aggregate from place_reviews (PlaceRatingSnapshot). */
  @Column({ type: 'numeric', precision: 3, scale: 2, nullable: true })
  averageRating!: string | null;

  @Column({ type: 'int', nullable: true, default: () => '0' })
  reviewCount!: number | null;

  @Column({ type: 'timestamptz', nullable: true })
  ratingLastUpdatedAt!: Date | null;

  @Column({ type: 'uuid' })
  categoryId!: string;

  @Column({ type: 'uuid', nullable: true })
  destinationId!: string | null;

  @Column({ type: 'jsonb', nullable: true, default: () => "'{}'" })
  tagScores!: Record<string, number> | null;

  @Column({ type: 'varchar', length: 32 })
  status!: string;

  @Column({ type: 'varchar', length: 2048, nullable: true })
  thumbnailUrl!: string | null;

  @Column({ type: 'jsonb', nullable: true, default: () => "'[]'" })
  imageUrls!: string[] | null;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt!: Date | null;

  @Column({ type: 'text', nullable: true })
  deletedReason!: string | null;

  @Column({ type: 'text', nullable: true })
  rejectionReason!: string | null;

  @Column({ type: 'uuid' })
  partnerId!: string;

  @Column({ type: 'varchar', length: 64 })
  dataSource!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt!: Date;
}
