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
import { CreateLandmarkDto } from './dto/create-landmark.dto';
import { LandmarkResponseDto } from './dto/landmark-response.dto';
import { UpdateLandmarkDto } from './dto/update-landmark.dto';
import { LANDMARKS_REPOSITORY } from './repositories/landmarks.repository';
import type {
  LandmarkRecord,
  LandmarksRepository,
  LandmarkWriteData,
} from './repositories/landmarks.repository';

@Injectable()
export class LandmarksService {
  constructor(
    @Inject(LANDMARKS_REPOSITORY)
    private readonly landmarks: LandmarksRepository,
    private readonly dataSource: DataSource,
    private readonly audit: DatabaseAuditService,
  ) {}

  create(
    villageId: string,
    dto: CreateLandmarkDto,
    actor: CurrentUserPayload,
  ): Promise<LandmarkResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      await this.requireVillage(manager, villageId);
      await this.requireOptionalSource(manager, dto.sourceId ?? null);

      const landmark = await this.landmarks.create(
        villageId,
        {
          name: dto.name.trim(),
          category: dto.category.trim(),
          description: dto.description ?? null,
          sourceId: dto.sourceId ?? null,
          location: dto.location ?? null,
        },
        actor.sub,
        manager,
      );

      await this.record(manager, actor, 'create', null, landmark);
      return LandmarkResponseDto.fromRecord(landmark);
    });
  }

  async update(
    id: string,
    dto: UpdateLandmarkDto,
    actor: CurrentUserPayload,
  ): Promise<LandmarkResponseDto> {
    const hasChanges =
      dto.name !== undefined ||
      dto.category !== undefined ||
      dto.description !== undefined ||
      dto.sourceId !== undefined ||
      dto.location !== undefined;

    if (!hasChanges) {
      throw new BadRequestException('Provide one or more fields to update');
    }

    return this.dataSource.transaction(async (manager) => {
      const previous = await this.landmarks.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Landmark not found');
      }

      if (actor.role === 'editor' && previous.createdBy !== actor.sub) {
        throw new ForbiddenException('Editors can only update their own landmarks');
      }

      if (previous.version !== dto.expectedVersion) {
        throw new ConflictException('Landmark version conflict');
      }

      const changes: LandmarkWriteData = {
        name: dto.name?.trim() ?? previous.name,
        category: dto.category?.trim() ?? previous.category,
        description:
          dto.description !== undefined ? dto.description : previous.description,
        sourceId: dto.sourceId !== undefined ? dto.sourceId : previous.sourceId,
        location: dto.location !== undefined ? dto.location : previous.location,
      };

      await this.requireOptionalSource(manager, changes.sourceId);

      const updated = await this.landmarks.update(
        id,
        changes,
        dto.expectedVersion,
        manager,
      );

      if (!updated) {
        throw new ConflictException('Landmark was modified or deleted');
      }

      await this.record(manager, actor, 'update', previous, updated);
      return LandmarkResponseDto.fromRecord(updated);
    });
  }

  review(
    id: string,
    status: 'verified' | 'rejected',
    expectedVersion: number,
    actor: CurrentUserPayload,
    reason?: string,
  ): Promise<LandmarkResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const previous = await this.landmarks.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Landmark not found');
      }

      if (previous.version !== expectedVersion) {
        throw new ConflictException('Landmark version conflict');
      }

      if (previous.status !== 'pending') {
        throw new ConflictException('Only pending landmarks can be reviewed');
      }

      if (status === 'verified') {
        await this.requireOptionalSource(manager, previous.sourceId);
      }

      const updated = await this.landmarks.review(
        id,
        status,
        expectedVersion,
        manager,
      );

      if (!updated) {
        throw new ConflictException('Landmark was modified or deleted');
      }

      await this.record(manager, actor, status, previous, updated, reason);
      return LandmarkResponseDto.fromRecord(updated);
    });
  }

  async remove(
    id: string,
    expectedVersion: number,
    actor: CurrentUserPayload,
  ): Promise<void> {
    if (actor.role !== 'admin') {
      throw new ForbiddenException('Only admins can delete landmarks');
    }

    await this.dataSource.transaction(async (manager) => {
      const previous = await this.landmarks.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Landmark not found');
      }

      if (previous.version !== expectedVersion) {
        throw new ConflictException('Landmark version conflict');
      }

      const deleted = await this.landmarks.softDelete(
        id,
        expectedVersion,
        manager,
      );

      if (!deleted) {
        throw new ConflictException('Landmark was modified or deleted');
      }

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'delete',
          entity: 'landmarks',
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
    before: LandmarkRecord | null,
    after: LandmarkRecord,
    reason?: string,
  ) {
    return this.audit.record(
      {
        userId: actor.sub,
        action,
        entity: 'landmarks',
        entityId: after.id,
        before,
        after: reason ? { ...after, rejectionReason: reason } : after,
        requestId: randomUUID(),
      },
      manager,
    );
  }
}
