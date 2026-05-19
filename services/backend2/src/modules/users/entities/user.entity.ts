import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Maps to legacy platform `users` (camelCase) on recommendation_trip_db.
 * Password column is `passwordHash`; run platform-auth-bridge.sql for auth extension columns.
 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'createdAt' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updatedAt' })
  updatedAt!: Date;

  @DeleteDateColumn({ type: 'timestamptz', name: 'deletedAt', nullable: true })
  deletedAt?: Date | null;

  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @Column({ type: 'varchar', name: 'passwordHash', nullable: true })
  hashedPassword!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  username!: string | null;

  @Column({ type: 'varchar', nullable: true, name: 'avatarUrl' })
  avatarUrl!: string | null;

  @Column({ type: 'varchar', nullable: true })
  gender!: string | null;

  @Column({ type: 'varchar', nullable: true })
  birthDate!: string | null;

  @Column({ type: 'varchar', nullable: true })
  location!: string | null;

  @Column({ type: 'varchar', nullable: true })
  bio!: string | null;

  @Column({ type: 'boolean', default: true, name: 'isActive' })
  isActive!: boolean;

  @Column({ type: 'varchar', nullable: true })
  provider!: string | null;

  @Column({ type: 'varchar', nullable: true })
  providerId!: string | null;

  @Column({ type: 'boolean', default: true, name: 'is_email_verified' })
  isEmailVerified!: boolean;

  @Column({ type: 'timestamptz', nullable: true, name: 'email_verified_at' })
  emailVerifiedAt!: Date | null;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'user',
  })
  role!: 'user' | 'member' | 'admin';

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  city!: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  country!: string | null;

  @Column({
    type: 'jsonb',
    nullable: true,
    default: () => "'{}'",
    name: 'tag_preferences',
  })
  tagPreferences!: Record<string, number>;
}
