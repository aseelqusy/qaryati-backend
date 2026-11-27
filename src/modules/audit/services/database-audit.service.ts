
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { EntityManager } from 'typeorm';

import {
  AuditRecord,
  AuditService,
} from '../../../common/audit/audit-service.port';

import { AuditRepository } from '../repositories/audit.repository';

@Injectable()
export class DatabaseAuditService extends AuditService {
  constructor(
    private readonly auditRepository: AuditRepository,
    private readonly dataSource: DataSource,
  ) {
    super();
  }

  async record(
    entry: AuditRecord,
    manager?: EntityManager,
  ): Promise<void> {
    if (manager) {
      await this.recordInTransaction(entry, manager);
      return;
    }

    await this.dataSource.transaction(async (transactionManager) => {
      await this.recordInTransaction(
        entry,
        transactionManager,
      );
    });
  }

  async recordInTransaction(
    entry: AuditRecord,
    manager: EntityManager,
  ): Promise<void> {
    await this.auditRepository.save(entry, manager);
  }
}
