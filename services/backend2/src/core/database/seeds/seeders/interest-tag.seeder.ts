import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { InterestTagOrmEntity } from '../../entities/interest-tag.orm-entity';
import { readTagCsvRows, slugToDisplayLabel } from '../utils/tag-csv.util';

@Injectable()
export class InterestTagSeeder {
  private readonly logger = new Logger(InterestTagSeeder.name);

  constructor(
    @InjectRepository(InterestTagOrmEntity)
    private readonly tagRepository: Repository<InterestTagOrmEntity>,
  ) {}

  async run(): Promise<void> {
    const rows = readTagCsvRows();
    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const slug = row.name.trim().toLowerCase();
      if (!slug) {
        skipped += 1;
        continue;
      }

      const label = slugToDisplayLabel(slug);
      const sortOrder = (index + 1) * 10;
      const id = row.id && row.id.length > 0 ? row.id : randomUUID();

      const existing =
        (await this.tagRepository.findOne({ where: { slug } })) ??
        (row.id ? await this.tagRepository.findOne({ where: { id: row.id } }) : null);

      if (!existing) {
        await this.tagRepository.save(
          this.tagRepository.create({
            id,
            slug,
            label,
            tagGroup: 'catalog',
            description: null,
            isActive: true,
            sortOrder,
          }),
        );
        created += 1;
        continue;
      }

      let changed = false;
      if (existing.label !== label) {
        existing.label = label;
        changed = true;
      }
      if (!existing.isActive) {
        existing.isActive = true;
        changed = true;
      }
      if (existing.sortOrder !== sortOrder) {
        existing.sortOrder = sortOrder;
        changed = true;
      }

      if (changed) {
        await this.tagRepository.save(existing);
        updated += 1;
      } else {
        skipped += 1;
      }
    }

    this.logger.log(
      `[OK] interest_tags from CSV: ${rows.length} rows (created=${created}, updated=${updated}, skipped=${skipped})`,
    );
  }
}
