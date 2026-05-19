import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('place_categories')
export class PlaceCategoryOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255 })
  slug!: string;

  @Column({ type: 'uuid', nullable: true })
  parentId!: string | null;
}
