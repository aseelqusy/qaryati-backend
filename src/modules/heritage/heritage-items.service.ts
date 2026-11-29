import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import type { CurrentUserPayload } from '../common/decorators/current-user.decorator';
import { DatabaseAuditService } from '../modules/audit/services/database-audit.service';
import { SourceEntity } from '../modules/sources/entities/source.entity';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { CreateHeritageItemDto } from './dto/create-heritage-item.dto';
import { HeritageItemResponseDto } from './dto/heritage-item-response.dto';
import { UpdateHeritageItemDto } from './dto/update-heritage-item.dto';
import { HERITAGE_ITEMS_REPOSITORY } from './repositories/heritage-items.repository';
import type {
  HeritageItemRecord,
  HeritageItemsRepository,
  HeritageItemWriteData,
} from './repositories/heritage-items.repository';

@Injectable()
export class HeritageItemsService {
  constructor(
    @Inject(HERITAGE_ITEMS_REPOSITORY)
    private readonly items: HeritageItemsRepository,
    private readonly dataSource: DataSource,
    private readonly audit: DatabaseAuditService,
  ) {}

  create(
    villageId: string,
    dto: CreateHeritageItemDto,
    actor: CurrentUserPayload,
  ): Promise<HeritageItemResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      await this.requireVillage(manager, villageId);
      await this.requireOptionalSource(manager, dto.sourceId ?? null);

      const item = await this.items.create(
        villageId,
        {
          type: dto.type,
          name: dto.name.trim(),
          description: dto.description ?? null,
          sourceId: dto.sourceId ?? null,
        },
        actor.sub,
        manager,
      );

      await this.record(manager, actor, 'create', null, item);
      return HeritageItemResponseDto.fromRecord(item);
    });
  }

  async update(
    id: string,
    dto: UpdateHeritageItemDto,
    actor: CurrentUserPayload,
  ): Promise<HeritageItemResponseDto> {
    const hasChanges =
      dto.type !== undefined ||
      dto.name !== undefined ||
      dto.description !== undefined ||
      dto.sourceId !== undefined;

    if (!hasChanges) {
      throw new BadRequestException('Provide one or more fields to update');
    }

    return this.dataSource.transaction(async (manager) => {
      const previous = await this.items.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Heritage item not found');
      }

      if (actor.role === 'editor' && previous.createdBy !== actor.sub) {
        throw new ForbiddenException(
          'Editors can only update their own heritage items',
        );
      }

      if (previous.version !== dto.expectedVersion) {
        throw new ConflictException('Heritage item version conflict');
      }

      const changes: HeritageItemWriteData = {
        type: dto.type ?? previous.type,
        name: dto.name?.trim() ?? previous.name,
        description:
          dto.description !== undefined ? dto.description : previous.description,
        sourceId: dto.sourceId !== undefined ? dto.sourceId : previous.sourceId,
      };

      await this.requireOptionalSource(manager, changes.sourceId);

      const updated = await this.items.update(
        id,
        changes,
        dto.expectedVersion,
        manager,
      );

      if (!updated) {
        throw new ConflictException('Heritage item was modified or deleted');
      }

      await this.record(manager, actor, 'update', previous, updated);
      return HeritageItemResponseDto.fromRecord(updated);
    });
  }

  async remove(
    id: string,
    expectedVersion: number,
    actor: CurrentUserPayload,
  ): Promise<void> {
    if (actor.role !== 'admin') {
      throw new ForbiddenException('Only admins can delete heritage items');
    }

    await this.dataSource.transaction(async (manager) => {
      const previous = await this.items.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Heritage item not found');
      }

      if (previous.version !== expectedVersion) {
        throw new ConflictException('Heritage item version conflict');
      }

      const deleted = await this.items.softDelete(
        id,
        expectedVersion,
        manager,
      );

      if (!deleted) {
        throw new ConflictException('Heritage item was modified or deleted');
      }

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'delete',
          entity: 'heritage_items',
          entityId: id,
          before: previous,
          after: null,
          requestId: randomUUID(),
        },
        manager,
      );
    });
  }

  private async requireVillage(manager: EntityManager, villageId: string) {
    const villageExists = await manager
      .getRepository(VillageEntity)
      .exists({ where: { id: villageId } });

    if (!villageExists) {
      throw new NotFoundException('Village not found');
    }
  }

  private async requireOptionalSource(
    manager: EntityManager,
    sourceId: string | null,
  ) {
    if (sourceId === null) {
      return;
    }

    const sourceExists = await manager
      .getRepository(SourceEntity)
      .exists({ where: { id: sourceId } });

    if (!sourceExists) {
      throw new BadRequestException('sourceId must reference an active source');
    }
  }

  private record(
    manager: EntityManager,
    actor: CurrentUserPayload,
    action: string,
    before: HeritageItemRecord | null,
    after: HeritageItemRecord,
  ) {
    return this.audit.record(
      {
        userId: actor.sub,
        action,
        entity: 'heritage_items',
        entityId: after.id,
        before,
        after,
        requestId: randomUUID(),
      },
      manager,
    );
  }
}
