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
import type { CreateHistoricalEventDto } from './dto/create-historical-event.dto';
import { HistoricalEventResponseDto } from './dto/historical-event-response.dto';
import type { UpdateHistoricalEventDto } from './dto/update-historical-event.dto';
import { HISTORICAL_EVENTS_REPOSITORY } from './repositories/historical-events.repository';
import type {
  HistoricalEventRecord,
  HistoricalEventsRepository,
  UpdateHistoricalEventData,
} from './repositories/historical-events.repository';

@Injectable()
export class HistoricalEventsService {
  constructor(
    @Inject(HISTORICAL_EVENTS_REPOSITORY)
    private readonly events: HistoricalEventsRepository,
    private readonly dataSource: DataSource,
    private readonly audit: DatabaseAuditService,
  ) {}

  create(
    villageId: string,
    dto: CreateHistoricalEventDto,
    actor: CurrentUserPayload,
  ): Promise<HistoricalEventResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      await this.requireVillage(manager, villageId);
      await this.requireSource(manager, dto.sourceId);

      const event = await this.events.create(
        {
          villageId,
          title: dto.title.trim(),
          description: dto.description ?? null,
          eventYear: dto.eventYear ?? null,
          sourceId: dto.sourceId,
          createdBy: actor.sub,
        },
        manager,
      );

      await this.record(manager, actor, 'create', null, event);
      return HistoricalEventResponseDto.fromRecord(event);
    });
  }

  async update(
    id: string,
    dto: UpdateHistoricalEventDto,
    actor: CurrentUserPayload,
  ): Promise<HistoricalEventResponseDto> {
    const hasChanges =
      dto.title !== undefined ||
      dto.description !== undefined ||
      dto.eventYear !== undefined ||
      dto.sourceId !== undefined;

    if (!hasChanges) {
      throw new BadRequestException('Provide one or more fields to update');
    }

    return this.dataSource.transaction(async (manager) => {
      const previous = await this.events.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Historical event not found');
      }

      if (actor.role === 'editor' && previous.createdBy !== actor.sub) {
        throw new ForbiddenException(
          'Editors can only update their own historical events',
        );
      }

      if (previous.version !== dto.expectedVersion) {
        throw new ConflictException('Historical event version conflict');
      }

      const changes: UpdateHistoricalEventData = {
        title: dto.title?.trim() ?? previous.title,
        description:
          dto.description !== undefined ? dto.description : previous.description,
        eventYear:
          dto.eventYear !== undefined ? dto.eventYear : previous.eventYear,
        sourceId: dto.sourceId ?? previous.sourceId,
        status: 'pending',
      };

      await this.requireSource(manager, changes.sourceId);

      const updated = await this.events.update(
        id,
        changes,
        dto.expectedVersion,
        manager,
      );

      if (!updated) {
        throw new ConflictException('Historical event was modified or deleted');
      }

      await this.record(manager, actor, 'update', previous, updated);
      return HistoricalEventResponseDto.fromRecord(updated);
    });
  }

  review(
    id: string,
    status: 'verified' | 'rejected',
    expectedVersion: number,
    actor: CurrentUserPayload,
    reason?: string,
  ): Promise<HistoricalEventResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const previous = await this.events.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Historical event not found');
      }

      if (previous.version !== expectedVersion) {
        throw new ConflictException('Historical event version conflict');
      }

      if (previous.status !== 'pending') {
        throw new ConflictException('Only pending historical events can be reviewed');
      }

      if (status === 'verified') {
        await this.requireSource(manager, previous.sourceId);
      }

      const updated = await this.events.review(
        id,
        status,
        expectedVersion,
        manager,
      );

      if (!updated) {
        throw new ConflictException('Historical event was modified or deleted');
      }

      await this.record(manager, actor, status, previous, updated, reason);
      return HistoricalEventResponseDto.fromRecord(updated);
    });
  }

  async remove(
    id: string,
    expectedVersion: number,
    actor: CurrentUserPayload,
  ): Promise<void> {
    if (actor.role !== 'admin') {
      throw new ForbiddenException('Only admins can delete historical events');
    }

    await this.dataSource.transaction(async (manager) => {
      const previous = await this.events.findByIdForUpdate(id, manager);

      if (!previous) {
        throw new NotFoundException('Historical event not found');
      }

      if (previous.version !== expectedVersion) {
        throw new ConflictException('Historical event version conflict');
      }

      const deleted = await this.events.softDelete(
        id,
        expectedVersion,
        manager,
      );

      if (!deleted) {
        throw new ConflictException('Historical event was modified or deleted');
      }

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'delete',
          entity: 'historical_events',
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

  private async requireSource(manager: EntityManager, sourceId: string) {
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
    before: HistoricalEventRecord | null,
    after: HistoricalEventRecord,
    reason?: string,
  ) {
    return this.audit.record(
      {
        userId: actor.sub,
        action,
        entity: 'historical_events',
        entityId: after.id,
        before,
        after: reason ? { ...after, rejectionReason: reason } : after,
        requestId: randomUUID(),
      },
      manager,
    );
  }
}
