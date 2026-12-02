import { randomUUID } from 'node:crypto';
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageNameType } from './entities/village-name.entity';
import {
  type IVillageNamesRepository,
  VILLAGE_NAMES_REPOSITORY,
} from './repositories/village-names.repository.interface';
import {
  CreateVillageNameDto,
  UpdateVillageNameDto,
  VillageNameResponseDto,
} from './dto/village-name.dto';
import { VillageNamesMapper } from './mappers/village-names.mapper';

@Injectable()
export class VillageNamesService {
  constructor(
    @Inject(VILLAGE_NAMES_REPOSITORY)
    private readonly namesRepo: IVillageNamesRepository,
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  async findByVillage(
    villageId: string,
    nameType?: VillageNameType,
  ): Promise<VillageNameResponseDto[]> {
    const exists = await this.namesRepo.villageExists(villageId);
    if (!exists) {
      throw new NotFoundException(`Village with id "${villageId}" not found`);
    }

    const items = await this.namesRepo.findByVillageId(villageId, nameType);
    return items.map((item) => VillageNamesMapper.toResponse(item));
  }

  async create(
    villageId: string,
    dto: CreateVillageNameDto,
    actor: CurrentUserPayload,
  ): Promise<VillageNameResponseDto> {
    const villageExists = await this.namesRepo.villageExists(villageId);
    if (!villageExists) {
      throw new NotFoundException(`Village with id "${villageId}" not found`);
    }

    if (dto.sourceId) {
      const sourceExists = await this.namesRepo.sourceExists(dto.sourceId);
      if (!sourceExists) {
        throw new NotFoundException(
          `Source with id "${dto.sourceId}" not found`,
        );
      }
    }

    const trimmedName = dto.name.trim();
    const duplicate = await this.namesRepo.findDuplicate(
      villageId,
      trimmedName,
      dto.nameType,
    );
    if (duplicate) {
      throw new ConflictException(
        `Name "${trimmedName}" with type "${dto.nameType}" already exists for this village`,
      );
    }

    const created = await this.dataSource.transaction(async (manager) => {
      const entity = await this.namesRepo.create(
        {
          villageId,
          name: trimmedName,
          nameType: dto.nameType,
          language: dto.language?.trim() ?? null,
          notes: dto.notes ?? null,
          sourceId: dto.sourceId ?? null,
          createdBy: actor.sub,
        },
        manager,
      );

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'create',
          entity: 'village_names',
          entityId: entity.id,
          before: null,
          after: {
            villageId: entity.villageId,
            name: entity.name,
            nameType: entity.nameType,
            language: entity.language ?? null,
            notes: entity.notes ?? null,
            sourceId: entity.sourceId ?? null,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return entity;
    });

    return VillageNamesMapper.toResponse(created);
  }

  async update(
    villageId: string,
    nameId: string,
    dto: UpdateVillageNameDto,
    actor: CurrentUserPayload,
  ): Promise<VillageNameResponseDto> {
    const entity = await this.namesRepo.findById(nameId);
    if (!entity || entity.villageId !== villageId) {
      throw new NotFoundException(
        `Village name with id "${nameId}" not found for village "${villageId}"`,
      );
    }

    const before = {
      name: entity.name,
      nameType: entity.nameType,
      language: entity.language ?? null,
      notes: entity.notes ?? null,
      sourceId: entity.sourceId ?? null,
    };

    if (dto.sourceId) {
      const sourceExists = await this.namesRepo.sourceExists(dto.sourceId);
      if (!sourceExists) {
        throw new NotFoundException(
          `Source with id "${dto.sourceId}" not found`,
        );
      }
    }

    const nextName = dto.name !== undefined ? dto.name.trim() : entity.name;
    const nextType = dto.nameType ?? entity.nameType;

    if (nextName !== entity.name || nextType !== entity.nameType) {
      const duplicate = await this.namesRepo.findDuplicate(
        villageId,
        nextName,
        nextType,
      );
      if (duplicate && duplicate.id !== nameId) {
        throw new ConflictException(
          `Name "${nextName}" with type "${nextType}" already exists for this village`,
        );
      }
      entity.name = nextName;
      entity.nameType = nextType;
    }

    if (dto.language !== undefined) {
      entity.language = dto.language ? dto.language.trim() : null;
    }
    if (dto.notes !== undefined) {
      entity.notes = dto.notes;
    }
    if (dto.sourceId !== undefined) {
      entity.sourceId = dto.sourceId;
    }

    const saved = await this.dataSource.transaction(async (manager) => {
      const updated = await this.namesRepo.save(entity, manager);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'update',
          entity: 'village_names',
          entityId: updated.id,
          before,
          after: {
            name: updated.name,
            nameType: updated.nameType,
            language: updated.language ?? null,
            notes: updated.notes ?? null,
            sourceId: updated.sourceId ?? null,
          },
          requestId: randomUUID(),
        },
        manager,
      );

      return updated;
    });

    return VillageNamesMapper.toResponse(saved);
  }

  async remove(
    villageId: string,
    nameId: string,
    actor: CurrentUserPayload,
  ): Promise<void> {
    const entity = await this.namesRepo.findById(nameId);
    if (!entity || entity.villageId !== villageId) {
      throw new NotFoundException(
        `Village name with id "${nameId}" not found for village "${villageId}"`,
      );
    }

    const before = {
      villageId: entity.villageId,
      name: entity.name,
      nameType: entity.nameType,
      language: entity.language ?? null,
      notes: entity.notes ?? null,
      sourceId: entity.sourceId ?? null,
    };

    await this.dataSource.transaction(async (manager) => {
      await this.namesRepo.delete(nameId, manager);

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'delete',
          entity: 'village_names',
          entityId: nameId,
          before,
          after: null,
          requestId: randomUUID(),
        },
        manager,
      );
    });
  }
}