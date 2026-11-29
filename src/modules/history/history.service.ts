import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import type { EntityManager } from 'typeorm';

import type { CurrentUserPayload } from '../common/decorators/current-user.decorator';
import type { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { DatabaseAuditService } from '../modules/audit/services/database-audit.service';
import { VillageEntity } from '../modules/villages/entities/village.entity';
import { HistoricalEventResponseDto } from './dto/historical-event-response.dto';
import { HistoryOverviewResponseDto } from './dto/history-overview-response.dto';
import type { UpdateHistoryOverviewDto } from './dto/update-history-overview.dto';
import { HISTORICAL_EVENTS_REPOSITORY } from './repositories/historical-events.repository';
import type { HistoricalEventsRepository } from './repositories/historical-events.repository';

@Injectable()
export class HistoryService {
  constructor(
    @Inject(HISTORICAL_EVENTS_REPOSITORY)
    private readonly events: HistoricalEventsRepository,
    private readonly dataSource: DataSource,
    private readonly audit: DatabaseAuditService,
  ) {}

  async getOverview(villageId: string): Promise<HistoryOverviewResponseDto> {
    const village = await this.dataSource.getRepository(VillageEntity).findOne({
      where: { id: villageId, deletedAt: IsNull() },
      select: { id: true, historyOverview: true, version: true },
    });

    if (!village) {
      throw new NotFoundException('Village not found');
    }

    return {
      villageId: village.id,
      historyOverview: village.historyOverview ?? null,
      version: village.version,
    };
  }

  async updateOverview(
    villageId: string,
    dto: UpdateHistoryOverviewDto,
    actor: CurrentUserPayload,
  ): Promise<HistoryOverviewResponseDto> {
    const historyOverview =
      dto.historyOverview === null ? null : dto.historyOverview.trim();

    if (historyOverview === '') {
      throw new BadRequestException(
        'historyOverview must be non-empty text or null',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const village = await this.lockVillage(manager, villageId);

      if (!village) {
        throw new NotFoundException('Village not found');
      }

      if (actor.role === 'editor' && village.createdBy !== actor.sub) {
        throw new ForbiddenException(
          'Editors can only update their own villages',
        );
      }

      if (village.version !== dto.expectedVersion) {
        throw new ConflictException(
          'Village history overview version conflict',
        );
      }

      if (village.historyOverview === historyOverview) {
        return { villageId, historyOverview, version: village.version };
      }

      // Raw SQL because `history_overview` is nullable while the entity
      // property is typed as `string | undefined`.
      await manager.query(
        `UPDATE villages
         SET history_overview = $2, updated_at = now(), version = version + 1
         WHERE id = $1`,
        [villageId, historyOverview],
      );

      await this.audit.record(
        {
          userId: actor.sub,
          action: 'update',
          entity: 'villages',
          entityId: villageId,
          before: { historyOverview: village.historyOverview },
          after: { historyOverview },
          requestId: randomUUID(),
        },
        manager,
      );

      return { villageId, historyOverview, version: village.version + 1 };
    });
  }

  async listHistoricalEvents(
    villageId: string,
    pagination: PaginationQueryDto,
    actor?: CurrentUserPayload,
  ): Promise<HistoricalEventResponseDto[]> {
    const villageExists = await this.dataSource
      .getRepository(VillageEntity)
      .exists({ where: { id: villageId, deletedAt: IsNull() } });

    if (!villageExists) {
      throw new NotFoundException('Village not found');
    }

    const events = await this.events.findByVillage(villageId, {
      includeUnverified: actor !== undefined && actor.role !== 'viewer',
      limit: pagination.size,
      offset: pagination.offset,
    });

    return events.map((event) => HistoricalEventResponseDto.fromRecord(event));
  }

  private lockVillage(manager: EntityManager, villageId: string) {
    return manager
      .getRepository(VillageEntity)
      .createQueryBuilder('village')
      .setLock('pessimistic_write')
      .select([
        'village.id',
        'village.historyOverview',
        'village.version',
        'village.createdBy',
      ])
      .where('village.id = :villageId', { villageId })
      .andWhere('village.deletedAt IS NULL')
      .getOne();
  }
}