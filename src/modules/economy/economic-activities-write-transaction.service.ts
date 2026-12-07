import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageEntity } from '../villages/entities/village.entity';
import { CreateEconomicActivityDto } from './dto/create-economic-activity.dto';
import { UpdateEconomicActivityDto } from './dto/update-economic-activity.dto';
import { EconomicActivitiesService } from './economic-activities.service';
import { EconomicActivityEntity } from './entities/economic-activity.entity';
import { TypeOrmEconomicActivitiesRepository } from './repositories/typeorm-economic-activities.repository';

@Injectable()
export class EconomicActivitiesWriteTransactionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  create(villageId: string, dto: CreateEconomicActivityDto, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const { orm, service } = this.scoped(manager);
      const created = await service.create(villageId, dto, userId);
      const after = await orm.findOneByOrFail({ id: created.id });

      await this.audit.record(
        {
          userId,
          action: 'create',
          entity: 'economic_activities',
          entityId: created.id,
          before: null,
          after: { ...after } as Record<string, unknown>,
          requestId: randomUUID(),
        },
        manager,
      );

      return after;
    });
  }

  update(
    id: string,
    dto: UpdateEconomicActivityDto,
    userId: string,
    role: CurrentUserPayload['role'],
  ) {
    return this.dataSource.transaction(async (manager) => {
      const { orm, service } = this.scoped(manager);
      const before = await this.lock(orm, id);
      const updated = await service.update(id, dto, userId, role);

      await this.audit.record(
        {
          userId,
          action: 'update',
          entity: 'economic_activities',
          entityId: id,
          before: { ...before } as Record<string, unknown>,
          after: { ...updated } as Record<string, unknown>,
          requestId: randomUUID(),
        },
        manager,
      );

      return updated;
    });
  }

  remove(id: string, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const { orm, service } = this.scoped(manager);
      const before = await this.lock(orm, id);
      await service.remove(id);
      const after = await orm.findOneOrFail({
        where: { id },
        withDeleted: true,
      });

      await this.audit.record(
        {
          userId,
          action: 'delete',
          entity: 'economic_activities',
          entityId: id,
          before: { ...before } as Record<string, unknown>,
          after: { ...after } as Record<string, unknown>,
          requestId: randomUUID(),
        },
        manager,
      );
    });
  }

  private scoped(manager: EntityManager) {
    const orm = manager.getRepository(EconomicActivityEntity);
    const repository = new TypeOrmEconomicActivitiesRepository(
      orm,
      manager.getRepository(VillageEntity),
    );
    return { orm, service: new EconomicActivitiesService(repository) };
  }

  private async lock(orm: Repository<EconomicActivityEntity>, id: string) {
    const found = await orm.findOne({
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!found) {
      throw new NotFoundException('Economic activity not found');
    }
    return found;
  }
}
