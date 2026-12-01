import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageRelationType } from './entities/village-relation.entity';
import {
  type IVillageRelationsRepository,
  VILLAGE_RELATIONS_REPOSITORY,
} from './repositories/village-relations.repository.interface';
import {
  CreateVillageRelationDto,
  UpdateVillageRelationDto,
  VillageRelationResponseDto,
} from './dto/village-relation.dto';
import { VillageRelationsMapper } from './mappers/village-relations.mapper';

@Injectable()
export class VillageRelationsService {
  constructor(
    @Inject(VILLAGE_RELATIONS_REPOSITORY)
    private readonly relationsRepo: IVillageRelationsRepository,
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  async findByVillage(
    villageId: string,
    relationType?: VillageRelationType,
  ): Promise<VillageRelationResponseDto[]> {
    const exists = await this.relationsRepo.villageExists(villageId);
    if (!exists) {
      throw new NotFoundException(`Village with id "${villageId}" not found`);
    }

    const items = await this.relationsRepo.findByVillageId(
      villageId,
      relationType,
    );
    return items.map((item) => VillageRelationsMapper.toResponse(item));
  }

  async create(
    villageId: string,
    dto: CreateVillageRelationDto,
    actor: CurrentUserPayload,
  ): Promise<VillageRelationResponseDto> {
    if (villageId === dto.relatedVillageId) {
      throw new BadRequestException('A village cannot be related to itself');
    }

    const [sourceExists, targetExists] = await Promise.all([
      this.relationsRepo.villageExists(villageId),
      this.relationsRepo.villageExists(dto.relatedVillageId),
    ]);

    if (!sourceExists) {
      throw new NotFoundException(`Village with id "${villageId}" not found`);
    }
    if (!targetExists) {
      throw new NotFoundException(
        `Related village with id "${dto.relatedVillageId}" not found`,
      );
    }

    const duplicate = await this.relationsRepo.findDuplicate(
      villageId,
      dto.relatedVillageId,
      dto.relationType,
    );
    if (duplicate) {
      throw new ConflictException(
        'This relation between the two villages already exists',
      );
    }

    const created = await this.dataSource.transaction(async (manager) => {
      const entity = await this.relationsRepo.create(
        {
          villageId,
          relatedVillageId: dto.relatedVillageId,
          relationType: dto.relationType,
          distanceKm: dto.distanceKm ?? null,
          createdBy: actor.sub,
        },
        manager,
      );

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'create',
          entity: 'village_relations',
          entityId: entity.id,
          before: null,
          after: {
            villageId: entity.villageId,
            relatedVillageId: entity.relatedVillageId,
            relationType: entity.relationType,
            distanceKm: entity.distanceKm ?? null,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return entity;
    });

    return VillageRelationsMapper.toResponse(created);
  }

  async update(
    villageId: string,
    relationId: string,
    dto: UpdateVillageRelationDto,
    actor: CurrentUserPayload,
  ): Promise<VillageRelationResponseDto> {
    const entity = await this.relationsRepo.findById(relationId);
    if (!entity || entity.villageId !== villageId) {
      throw new NotFoundException(
        `Relation with id "${relationId}" not found for village "${villageId}"`,
      );
    }

    const before = {
      relationType: entity.relationType,
      distanceKm: entity.distanceKm ?? null,
    };

    if (dto.relationType && dto.relationType !== entity.relationType) {
      const duplicate = await this.relationsRepo.findDuplicate(
        villageId,
        entity.relatedVillageId,
        dto.relationType,
      );
      if (duplicate && duplicate.id !== relationId) {
        throw new ConflictException(
          'This relation type between the two villages already exists',
        );
      }
      entity.relationType = dto.relationType;
    }

    if (dto.distanceKm !== undefined) {
      entity.distanceKm = dto.distanceKm;
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const updated = await this.relationsRepo.save(entity, manager);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'update',
          entity: 'village_relations',
          entityId: updated.id,
          before,
          after: {
            relationType: updated.relationType,
            distanceKm: updated.distanceKm ?? null,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return updated;
    });

    return VillageRelationsMapper.toResponse(saved);
  }

  async remove(
    villageId: string,
    relationId: string,
    actor: CurrentUserPayload,
  ): Promise<void> {
    const entity = await this.relationsRepo.findById(relationId);
    if (!entity || entity.villageId !== villageId) {
      throw new NotFoundException(
        `Relation with id "${relationId}" not found for village "${villageId}"`,
      );
    }

    const before = {
      villageId: entity.villageId,
      relatedVillageId: entity.relatedVillageId,
      relationType: entity.relationType,
      distanceKm: entity.distanceKm ?? null,
    };

    await this.dataSource.transaction(async (manager) => {
      await this.relationsRepo.delete(relationId, manager);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'delete',
          entity: 'village_relations',
          entityId: relationId,
          before,
          after: null,
          requestId: randomUUID(),
        },
        manager,
      );
    });
  }
}