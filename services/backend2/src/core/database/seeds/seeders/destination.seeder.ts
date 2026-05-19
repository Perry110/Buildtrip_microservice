import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DESTINATION_IDS } from '../../../../modules/place/infrastructure/persistence/typeorm/destination.constants';
import { DestinationOrmEntity } from '../../../../modules/place/infrastructure/persistence/typeorm/destination.orm-entity';

const ROWS: Array<{ id: string; slug: string; name: string }> = [
  { id: DESTINATION_IDS.HO_CHI_MINH, slug: 'ho-chi-minh', name: 'TP.HCM' },
  { id: DESTINATION_IDS.DA_LAT, slug: 'da-lat', name: 'Đà Lạt' },
  { id: DESTINATION_IDS.VUNG_TAU, slug: 'vung-tau', name: 'Vũng Tàu' },
];

@Injectable()
export class DestinationSeeder {
  private readonly logger = new Logger(DestinationSeeder.name);

  constructor(
    @InjectRepository(DestinationOrmEntity)
    private readonly destinationRepository: Repository<DestinationOrmEntity>,
  ) {}

  async run(): Promise<void> {
    for (const row of ROWS) {
      let entity = await this.destinationRepository.findOne({ where: { id: row.id } });
      if (!entity) {
        entity = this.destinationRepository.create({
          id: row.id,
          slug: row.slug,
          name: row.name,
        });
      } else {
        entity.slug = row.slug;
        entity.name = row.name;
      }
      await this.destinationRepository.save(entity);
    }
    this.logger.log(`[OK] Destinations seeded (${ROWS.length} rows)`);
  }
}
