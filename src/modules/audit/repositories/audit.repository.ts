
import type { EntityManager } from 'typeorm';

import type { AuditRecord } from '../../../common/audit/audit-service.port';
import type { AuditLogEntity } from '../entities/audit-log.entity';

export abstract class AuditRepository {
  abstract save(
    entry: AuditRecord,
    manager: EntityManager,
  ): Promise<AuditLogEntity>;
}
