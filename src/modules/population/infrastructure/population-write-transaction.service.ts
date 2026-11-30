import { randomUUID } from 'node:crypto';
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import type { EntityManager } from 'typeorm';

import { AuditService } from '../../../common/audit/audit-service.port';

import { VillageEntity } from '../../villages/entities/village.entity';
import { SourceEntity } from '../../sources/entities/source.entity';

import { PopulationRecordOrmEntity } from './entities/population-record.orm-entity';
import { TypeOrmPopulationRepository } from './repositories/typeorm-population.repository';

import {
  CreatePopulationUseCase,
  type CreatePopulationCommand,
} from '../application/use-cases/create-population.use-case';

import {
  UpdatePopulationUseCase,
  type UpdatePopulationCommand,
} from '../application/use-cases/update-population.use-case';

import {
  VerifyPopulationUseCase,
  type VerifyPopulationCommand,
} from '../application/use-cases/verify-population.use-case';

import {
  RejectPopulationUseCase,
  type RejectPopulationCommand,
} from '../application/use-cases/reject-population.use-case';

import {
  DeletePopulationUseCase,
  type DeletePopulationCommand,
} from '../application/use-cases/delete-population.use-case';

@Injectable()
export class PopulationWriteTransactionService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
  ) {}

  private getRepository(manager: EntityManager) {
    return new TypeOrmPopulationRepository(
      manager.getRepository(PopulationRecordOrmEntity),
    );
  }

  private getSourceLookup(manager: EntityManager) {
    return {
      findById: (id: string) =>
        manager.getRepository(SourceEntity).findOne({
          where: {
            id,
            deletedAt: IsNull(),
          },
        }),
    };
  }

  async create(command: CreatePopulationCommand) {
    return this.dataSource.transaction(async (manager) => {
      const repository = this.getRepository(manager);

      const villageLookup = {
        exists: (id: string) =>
          manager.getRepository(VillageEntity).exists({
            where: {
              id,
              deletedAt: IsNull(),
            },
          }),
      };

      const useCase = new CreatePopulationUseCase(
        repository,
        villageLookup,
        this.getSourceLookup(manager),
      );

      const result = await useCase.execute(command);

      const props = result.record.toPrimitives();

      const saved = await manager
        .getRepository(PopulationRecordOrmEntity)
        .findOneByOrFail({ id: props.id });

      await this.audit.record(
        {
          userId: command.createdBy,
          action: 'create',
          entity: 'population_records',
          entityId: props.id,
          before: null,
          after: { ...saved },
          requestId: randomUUID(),
        },
        manager,
      );

      return result;
    });
  }

  update(command: UpdatePopulationCommand) {
    return this.mutate(
      command,
      'update',
      (repository, manager) =>
        new UpdatePopulationUseCase(
          repository,
          this.getSourceLookup(manager),
        ).execute(command),
    );
  }

  verify(command: VerifyPopulationCommand) {
    return this.mutate(
      command,
      'verified',
      (repository) =>
        new VerifyPopulationUseCase(repository)
          .execute(command),
    );
  }

  reject(command: RejectPopulationCommand) {
    return this.mutate(
      command,
      'rejected',
      (repository) =>
        new RejectPopulationUseCase(repository)
          .execute(command),
    );
  }

  remove(command: DeletePopulationCommand) {
    return this.mutate(
      command,
      'delete',
      (repository) =>
        new DeletePopulationUseCase(repository)
          .execute(command),
    );
  }

  private mutate<T>(
    command: { id: string; userId: string },
    action: string,
    execute: (
      repository: TypeOrmPopulationRepository,
      manager: EntityManager,
    ) => Promise<T>,
  ): Promise<T> {
    return this.dataSource.transaction(async (manager) => {
      const orm = manager.getRepository(
        PopulationRecordOrmEntity,
      );

      const before = await orm.findOne({
        where: {
          id: command.id,
          deletedAt: IsNull(),
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!before) {
        throw new NotFoundException(
          'Population record not found',
        );
      }

      const result = await execute(
        this.getRepository(manager),
        manager,
      );

      const after = await orm.findOne({
        where: {
          id: command.id,
          deletedAt: IsNull(),
        },
      });

      if (!after || after.version !== before.version) {
        await this.audit.record(
          {
            userId: command.userId,
            action,
            entity: 'population_records',
            entityId: command.id,
            before: { ...before },
            after: after ? { ...after } : null,
            requestId: randomUUID(),
          },
          manager,
        );
      }

      return result;
    });
  }
}