import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, QueryFailedError, Repository } from 'typeorm';
import type { RabbitMqConfig } from '../../../../../../core/config/rabbitmq.config';
import {
  PlaceRepositoryPort,
  type SavePlacePersistenceOptions,
} from '../../../../application/ports/place-repository.port';
import { PlaceRoot } from '../../../../domain/aggregates/place/place.root';
import { PlaceMlOutboxWriterService } from '../../../../messaging/place-ml-outbox-writer.service';
import { PlaceMapper } from '../../mappers/place.mapper';
import { isUuid, LEGACY_PLACE_DATA_SOURCE_PARTNER } from '../../legacy-place-defaults';
import { legacyStatusFromAdminFilter } from '../../legacy-place-status';
import { PartnerOrmEntity } from '../partner.orm-entity';
import { PlaceCategoryOrmEntity } from '../place-category.orm-entity';
import { PlaceOrmEntity } from '../place.orm-entity';

type PgError = QueryFailedError & { code?: string; constraint?: string; column?: string };

@Injectable()
export class PlaceManagementRepository implements PlaceRepositoryPort {
  constructor(
    @InjectRepository(PlaceOrmEntity)
    private readonly repository: Repository<PlaceOrmEntity>,
    @InjectRepository(PartnerOrmEntity)
    private readonly partnerRepository: Repository<PartnerOrmEntity>,
    private readonly mapper: PlaceMapper,
    private readonly placeMlOutboxWriter: PlaceMlOutboxWriterService,
    private readonly configService: ConfigService,
  ) {}

  private projectionRoutingKey(): string {
    return (
      this.configService.get<RabbitMqConfig>('rabbitmq')
        ?.placeProjectionRoutingKey ?? 'place.projection.v1'
    );
  }

  async findByIdForAdmin(id: string): Promise<PlaceRoot | null> {
    const found = await this.repository.findOne({ where: { id } });
    if (!found) {
      return null;
    }
    const ownerUserId = await this.resolveOwnerUserId(found);
    return this.mapper.toDomain(found, ownerUserId);
  }

  async findByIdForAdminIncludingDeleted(id: string): Promise<PlaceRoot | null> {
    const found = await this.repository.findOne({ where: { id }, withDeleted: true });
    if (!found) {
      return null;
    }
    const ownerUserId = await this.resolveOwnerUserId(found);
    return this.mapper.toDomain(found, ownerUserId);
  }

  async findByIdForOwner(id: string, ownerId: string): Promise<PlaceRoot | null> {
    const found = await this.repository.findOne({ where: { id } });
    if (!found) {
      return null;
    }
    const ownerUserId = await this.resolveOwnerUserId(found);
    if (ownerUserId !== ownerId) {
      return null;
    }
    return this.mapper.toDomain(found, ownerUserId);
  }

  async findByIdForOwnerIncludingDeleted(id: string, ownerId: string): Promise<PlaceRoot | null> {
    const found = await this.repository.findOne({ where: { id }, withDeleted: true });
    if (!found) {
      return null;
    }
    const ownerUserId = await this.resolveOwnerUserId(found);
    if (ownerUserId !== ownerId) {
      return null;
    }
    return this.mapper.toDomain(found, ownerUserId);
  }

  async findAllForAdmin(status?: string): Promise<PlaceRoot[]> {
    if (status === 'deleted') {
      const deletedPlaces = await this.repository
        .createQueryBuilder('place')
        .withDeleted()
        .where('place.deletedAt IS NOT NULL')
        .orderBy('place.createdAt', 'DESC')
        .getMany();
      return this.mapManyToDomain(deletedPlaces);
    }

    if (status === 'pending') {
      const places = await this.repository
        .createQueryBuilder('place')
        .where('place.status IN (:...statuses)', {
          statuses: ['DRAFT', 'PENDING_REVIEW', 'pending'],
        })
        .orderBy('place.createdAt', 'DESC')
        .getMany();
      return this.mapManyToDomain(places);
    }

    const dbStatus = status ? legacyStatusFromAdminFilter(status) : undefined;
    const places = await this.repository.find({
      where: dbStatus && dbStatus !== 'deleted' ? { status: dbStatus } : undefined,
      order: { createdAt: 'DESC' },
    });
    return this.mapManyToDomain(places);
  }

  async findAllPendingForAdmin(): Promise<PlaceRoot[]> {
    const places = await this.repository
      .createQueryBuilder('place')
      .where('place.status IN (:...statuses)', {
        statuses: ['DRAFT', 'PENDING_REVIEW', 'pending'],
      })
      .orderBy('place.createdAt', 'DESC')
      .getMany();
    return this.mapManyToDomain(places);
  }

  async findAllForOwner(ownerId: string): Promise<PlaceRoot[]> {
    const places = await this.repository
      .createQueryBuilder('place')
      .innerJoin(PartnerOrmEntity, 'partner', 'partner.id = place.partnerId')
      .where('partner.ownerUserId = :ownerId', { ownerId })
      .orderBy('place.createdAt', 'DESC')
      .getMany();
    return places.map((entity) => this.mapper.toDomain(entity, ownerId));
  }

  async save(place: PlaceRoot, persistence?: SavePlacePersistenceOptions): Promise<void> {
    const snapshot = place.toSnapshot();
    const rk = this.projectionRoutingKey();

    await this.repository.manager.transaction(async (manager) => {
      const existing = await manager.findOne(PlaceOrmEntity, {
        where: { id: snapshot.id },
        withDeleted: true,
      });
      const entity = this.mapper.toPersistence(place, existing ?? undefined);
      if (persistence?.destinationId !== undefined) {
        entity.destinationId = persistence.destinationId;
      }

      entity.categoryId = await this.resolveCategoryId(manager, snapshot.category);

      if (existing?.partnerId) {
        entity.partnerId = existing.partnerId;
        entity.dataSource = existing.dataSource;
      } else {
        entity.dataSource = LEGACY_PLACE_DATA_SOURCE_PARTNER;
        entity.partnerId = await this.ensurePartnerForOwner(
          manager,
          snapshot.ownerId,
        );
      }

      try {
        await manager.save(PlaceOrmEntity, entity);
      } catch (err) {
        if (err instanceof QueryFailedError) {
          const pg = err as PgError;
          if (pg.code === '23503') {
            if (pg.constraint === 'places_category_id_fkey') {
              throw new BadRequestException(
                `category_id "${snapshot.category}" does not exist`,
              );
            }
            if (pg.constraint === 'places_destination_id_fkey') {
              throw new BadRequestException(`destination_id does not exist`);
            }
            throw new BadRequestException(
              `foreign_key_violation: ${pg.constraint ?? 'unknown'}`,
            );
          }
          if (pg.code === '23505') {
            throw new BadRequestException(`duplicate_place_id: ${snapshot.id}`);
          }
          if (pg.code === '23502') {
            throw new BadRequestException(
              `place_required_field_missing: ${pg.column ?? 'unknown'}`,
            );
          }
        }
        throw err;
      }

      const reloaded = await manager.findOne(PlaceOrmEntity, {
        where: { id: snapshot.id },
        withDeleted: true,
      });
      if (reloaded) {
        await this.placeMlOutboxWriter.enqueueProjectionFromPlace(
          manager,
          reloaded,
          rk,
        );
      }
    });
  }

  async softDelete(id: string): Promise<void> {
    const rk = this.projectionRoutingKey();
    await this.repository.manager.transaction(async (manager) => {
      await manager.softDelete(PlaceOrmEntity, { id });
      const reloaded = await manager.findOne(PlaceOrmEntity, {
        where: { id },
        withDeleted: true,
      });
      if (reloaded) {
        await this.placeMlOutboxWriter.enqueueProjectionFromPlace(
          manager,
          reloaded,
          rk,
        );
      }
    });
  }

  async restore(id: string): Promise<void> {
    const rk = this.projectionRoutingKey();
    await this.repository.manager.transaction(async (manager) => {
      await manager.restore(PlaceOrmEntity, { id });
      const reloaded = await manager.findOne(PlaceOrmEntity, {
        where: { id },
      });
      if (reloaded) {
        await this.placeMlOutboxWriter.enqueueProjectionFromPlace(
          manager,
          reloaded,
          rk,
        );
      }
    });
  }

  private async resolveCategoryId(
    manager: EntityManager,
    categoryRef: string,
  ): Promise<string> {
    const trimmed = categoryRef.trim();
    if (!trimmed) {
      throw new BadRequestException('category is required');
    }

    const categoryRepo = manager.getRepository(PlaceCategoryOrmEntity);
    if (isUuid(trimmed)) {
      const byId = await categoryRepo.findOne({ where: { id: trimmed } });
      if (byId) {
        return byId.id;
      }
    }

    const bySlug = await categoryRepo.findOne({
      where: { slug: trimmed.toLowerCase() },
    });
    if (bySlug) {
      return bySlug.id;
    }

    const byName = await categoryRepo
      .createQueryBuilder('c')
      .where('LOWER(c.name) = LOWER(:name)', { name: trimmed })
      .getOne();
    if (byName) {
      return byName.id;
    }

    throw new BadRequestException(`category "${trimmed}" does not exist`);
  }

  private async ensurePartnerForOwner(
    manager: EntityManager,
    ownerUserId: string,
  ): Promise<string> {
    if (!ownerUserId?.trim()) {
      throw new BadRequestException('place_owner_required');
    }

    const partnerRepo = manager.getRepository(PartnerOrmEntity);
    const existing = await partnerRepo.findOne({
      where: { ownerUserId },
    });
    if (existing) {
      return existing.id;
    }

    const suffix = ownerUserId.replace(/-/g, '').slice(0, 12);
    const created = await partnerRepo.save(
      partnerRepo.create({
        name: `Partner ${suffix}`,
        slug: `partner-${suffix}`,
        ownerUserId,
      }),
    );
    return created.id;
  }

  private async resolveOwnerUserId(place: PlaceOrmEntity): Promise<string> {
    if (!place.partnerId) {
      return '';
    }
    const partner = await this.partnerRepository.findOne({
      where: { id: place.partnerId },
      select: { ownerUserId: true },
    });
    return partner?.ownerUserId ?? '';
  }

  private async mapManyToDomain(places: PlaceOrmEntity[]): Promise<PlaceRoot[]> {
    if (!places.length) {
      return [];
    }
    const partnerIds = [...new Set(places.map((place) => place.partnerId).filter(Boolean))];
    const partners = partnerIds.length
      ? await this.partnerRepository.find({
          where: { id: In(partnerIds) },
          select: { id: true, ownerUserId: true },
        })
      : [];
    const ownershipMap = new Map(
      partners.map((partner) => [partner.id, partner.ownerUserId ?? '']),
    );
    return places.map((place) =>
      this.mapper.toDomain(place, ownershipMap.get(place.partnerId) ?? ''),
    );
  }
}
