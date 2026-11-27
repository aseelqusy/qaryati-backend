
import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import {
  AuditRecord,
  AuditService,
} from '../../../common/audit/audit-service.port';

import { AuditRepository } from '../repositories/audit.repository';

@Injectable()
export class DatabaseAuditService extends AuditService {
  constructor(
    private readonly auditRepository: AuditRepository,
  ) {
    super();
  }

  async record(
    entry: AuditRecord,
    manager: EntityManager,
  ): Promise<void> {
    await this.auditRepository.save(entry, manager);
  }
}
