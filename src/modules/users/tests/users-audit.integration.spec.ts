
import { config } from 'dotenv';
import { randomUUID } from 'node:crypto';

import { DataSource, EntityManager } from 'typeorm';

import { UserEntity } from '../entities/user.entity';
import { AuditLogEntity } from '../../audit/entities/audit-log.entity';

import { UsersAuditService } from '../users-audit.service';
import { DatabaseAuditService } from '../../audit/services/database-audit.service';
import { AuditRepository } from '../../audit/repositories/audit.repository';
import { Argon2PasswordHasher } from '../../auth/infrastructure/argon2-password-hasher';

config({ path: '.env', override: true });

describe('UsersAuditService PostgreSQL Integration', () => {
  let dataSource: DataSource;
  let usersAuditService: UsersAuditService;

  const passwordHasher = new Argon2PasswordHasher();

  const actorId = '11111111-1111-4111-8111-111111111111';

  beforeAll(async () => {
    dataSource = new DataSource({
      type: 'postgres',
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 5432,
      username:
        process.env.DB_USERNAME ||
        process.env.DB_USER ||
        'postgres',
      password: process.env.DB_PASSWORD || 'secretpassword',

      // Never run this test against the application database.
      database: 'qaryati_test_db',

      entities: [UserEntity, AuditLogEntity],
      synchronize: false,
    });

    await dataSource.initialize();

    const tables = await dataSource.query(`
      SELECT
        to_regclass('public.users') AS users,
        to_regclass('public.audit_logs') AS audit_logs
    `);

    if (!tables[0]?.users || !tables[0]?.audit_logs) {
      throw new Error(
        'Test database migrations are missing',
      );
    }

    const auditRepository = {
      save: async (
        entry: Parameters<AuditRepository['save']>[0],
        manager: EntityManager,
      ) => {
        const repository =
          manager.getRepository(AuditLogEntity);

        return repository.save(repository.create(entry));
      },
    } as AuditRepository;

    const auditService = new DatabaseAuditService(
      auditRepository,
      dataSource,
    );

    usersAuditService = new UsersAuditService(
      dataSource,
      auditService,
      passwordHasher,
    );
  });

  afterAll(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('creates a user and saves CREATE_USER audit', async () => {
    const uniqueId = randomUUID();
    const email = `audit-success-${uniqueId}@test.local`;
    const requestId = `audit-success-${uniqueId}`;
    const password = 'SecurePass123!';

    const created = await usersAuditService.createUser(
      {
        email,
        password,
        role: 'editor',
      },
      {
        actorId,
        requestId,
      },
    );

    const user = await dataSource
      .getRepository(UserEntity)
      .findOneBy({ id: created.id });

    const audit = await dataSource
      .getRepository(AuditLogEntity)
      .findOneBy({ requestId });

    expect(user).not.toBeNull();
    expect(user?.email).toBe(email);
    expect(user?.role).toBe('editor');
    expect(user?.createdBy).toBe(actorId);

    expect(user?.passwordHash).not.toBe(password);

    expect(
      await passwordHasher.verify(
        user!.passwordHash,
        password,
      ),
    ).toBe(true);

    expect(audit).not.toBeNull();
    expect(audit?.action).toBe('CREATE_USER');
    expect(audit?.entity).toBe('users');
    expect(audit?.entityId).toBe(created.id);
    expect(audit?.userId).toBe(actorId);
    expect(audit?.before).toBeNull();
    expect(audit?.after).toMatchObject({
      email,
      role: 'editor',
      isActive: true,
    });

    expect(
      Object.prototype.hasOwnProperty.call(
        created,
        'passwordHash',
      ),
    ).toBe(false);
  });

  it('rolls back user creation if audit saving fails', async () => {
    const uniqueId = randomUUID();
    const email = `audit-rollback-${uniqueId}@test.local`;

    const failingAuditRepository = {
      save: async () => {
        throw new Error('Simulated audit failure');
      },
    } as unknown as AuditRepository;

    const failingAuditService = new DatabaseAuditService(
      failingAuditRepository,
      dataSource,
    );

    const service = new UsersAuditService(
      dataSource,
      failingAuditService,
      passwordHasher,
    );

    await expect(
      service.createUser(
        {
          email,
          password: 'SecurePass123!',
          role: 'viewer',
        },
        {
          actorId,
          requestId: `rollback-${uniqueId}`,
        },
      ),
    ).rejects.toThrow('Simulated audit failure');

    const user = await dataSource
      .getRepository(UserEntity)
      .findOneBy({ email });

    expect(user).toBeNull();
  });
});
