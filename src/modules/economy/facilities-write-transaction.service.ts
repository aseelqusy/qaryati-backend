import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageEntity } from '../villages/entities/village.entity';
import { CreateFacilityDto } from './dto/create-facility.dto';
import { UpdateFacilityDto } from './dto/update-facility.dto';
import { FacilitiesService } from './facilities.service';
import { FacilityEntity } from './entities/facility.entity';
import { TypeOrmFacilitiesRepository } from './repositories/typeorm-facilities.repository';

@Injectable()
export class FacilitiesWriteTransactionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  create(villageId: string, dto: CreateFacilityDto, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const { orm, service } = this.scoped(manager);
      const created = await service.create(villageId, dto, userId);
      const after = await orm.findOneByOrFail({ id: created.id });

      await this.audit.record(
        {
          userId,
          action: 'create',
          entity: 'facilities',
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
    dto: UpdateFacilityDto,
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
          entity: 'facilities',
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
          entity: 'facilities',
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
    const orm = manager.getRepository(FacilityEntity);
    const repository = new TypeOrmFacilitiesRepository(
      orm,
      manager.getRepository(VillageEntity),
    );
    return { orm, service: new FacilitiesService(repository) };
  }

  private async lock(orm: Repository<FacilityEntity>, id: string) {
    const found = await orm.findOne({
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!found) {
      throw new NotFoundException('Facility not found');
    }
    return found;
  }
}
