import { randomUUID } from 'node:crypto';
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { DataSource, IsNull } from 'typeorm';

import { AuditService } from '../../common/audit/audit-service.port';

import { SourceEntity } from './entities/source.entity';
import { SourcesService } from './sources.service';

import { CreateSourceDto } from './dto/create-source.dto';
import { UpdateSourceDto } from './dto/update-source.dto';

import { TypeOrmSourcesRepository } from './repositories/typeorm-sources.repository';

@Injectable()
export class SourcesWriteTransactionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateSourceDto, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const orm = manager.getRepository(SourceEntity);

      const repository = new TypeOrmSourcesRepository(orm);

      const service = new SourcesService(repository);

      const result = await service.create(dto, userId);

      const after = await orm.findOneByOrFail({
        id: result.id,
      });

      await this.audit.record(
        {
          userId,
          action: 'create',
          entity: 'sources',
          entityId: result.id,
          before: null,
          after: { ...after },
          requestId: randomUUID(),
        },
        manager,
      );

      return result;
    });
  }

  async update(
    id: string,
    dto: UpdateSourceDto,
    userId: string,
    role: 'viewer' | 'editor' | 'verifier' | 'admin',
  ) {
    return this.dataSource.transaction(async (manager) => {
      const orm = manager.getRepository(SourceEntity);

      const before = await orm.findOne({
        where: {
          id,
          deletedAt: IsNull(),
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!before) {
        throw new NotFoundException('Source not found');
      }

      const repository = new TypeOrmSourcesRepository(orm);

      const service = new SourcesService(repository);

      const result = await service.update(
        id,
        dto,
        userId,
        role,
      );

      const after = await orm.findOneByOrFail({ id });

      await this.audit.record(
        {
          userId,
          action: 'update',
          entity: 'sources',
          entityId: id,
          before: { ...before },
          after: { ...after },
          requestId: randomUUID(),
        },
        manager,
      );

      return result;
    });
  }
}