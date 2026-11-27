
import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';

import { AuditRecord } from '../../../common/audit/audit-service.port';
import { AuditLogEntity } from '../entities/audit-log.entity';
import { AuditRepository } from './audit.repository';

@Injectable()
export class TypeOrmAuditRepository extends AuditRepository {
  async save(
    entry: AuditRecord,
    manager: EntityManager,
  ): Promise<AuditLogEntity> {
    const repository = manager.getRepository(AuditLogEntity);

    const auditLog = repository.create({
      userId: entry.userId,
      action: entry.action,
      entity: entry.entity,
      entityId: entry.entityId,
      before: entry.before,
      after: entry.after,
      requestId: entry.requestId,
    });

    return repository.save(auditLog);
  }
}
