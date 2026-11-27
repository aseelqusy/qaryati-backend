
import { DataSource, EntityManager } from 'typeorm';

import { DatabaseAuditService } from './database-audit.service';
import { AuditRepository } from '../repositories/audit.repository';
import { AuditRecord } from '../../../common/audit/audit-service.port';

describe('DatabaseAuditService', () => {
  let service: DatabaseAuditService;

  let auditRepository: {
    save: jest.Mock;
  };

  let dataSource: {
    transaction: jest.Mock;
  };

  const record: AuditRecord = {
    userId: '11111111-1111-4111-8111-111111111111',
    action: 'UPDATE_ROLE',
    entity: 'users',
    entityId: '22222222-2222-4222-8222-222222222222',
    before: { role: 'viewer' },
    after: { role: 'editor' },
    requestId: 'audit-test-request',
  };

  const manager = {} as EntityManager;

  beforeEach(() => {
    auditRepository = {
      save: jest.fn().mockResolvedValue(undefined),
    };

    dataSource = {
      transaction: jest.fn(
        async (callback: (manager: EntityManager) => Promise<void>) =>
          callback(manager),
      ),
    };

    service = new DatabaseAuditService(
      auditRepository as unknown as AuditRepository,
      dataSource as unknown as DataSource,
    );
  });

  it('saves audit record using the supplied transaction manager', async () => {
    await service.recordInTransaction(record, manager);

    expect(auditRepository.save).toHaveBeenCalledWith(
      record,
      manager,
    );
  });

  it('opens a transaction when record is called without a manager', async () => {
    await service.record(record);

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);

    expect(auditRepository.save).toHaveBeenCalledWith(
      record,
      manager,
    );
  });

  it('uses the existing transaction when a manager is provided', async () => {
    await service.record(record, manager);

    expect(dataSource.transaction).not.toHaveBeenCalled();

    expect(auditRepository.save).toHaveBeenCalledWith(
      record,
      manager,
    );
  });

  it('propagates a failure when saving an audit record fails', async () => {
    auditRepository.save.mockRejectedValueOnce(
      new Error('Audit save failed'),
    );

    await expect(
      service.recordInTransaction(record, manager),
    ).rejects.toThrow('Audit save failed');
  });
});
