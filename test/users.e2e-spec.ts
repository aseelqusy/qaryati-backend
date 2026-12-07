import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';

import { AppModule } from '../src/app.module';
import { UserEntity } from '../src/modules/users/entities/user.entity';
import { Argon2PasswordHasher } from '../src/modules/auth/infrastructure/argon2-password-hasher';

describe('UsersController (e2e)', () => {
  let app: INestApplication<App>;
  let usersRepository: Repository<UserEntity>;

  let adminToken: string;
  let viewerToken: string;

  let targetUser: UserEntity;
  let duplicateUser: UserEntity;

  const createdUserIds: string[] = [];
  const runId = randomUUID().slice(0, 8);
  const password = 'E2e-Test-Password-2026!';

  const passwordHasher = new Argon2PasswordHasher();

  const createUser = async (
    email: string,
    role: UserEntity['role'],
  ): Promise<UserEntity> => {
    const passwordHash = await passwordHasher.hash(password);

    const user = usersRepository.create({
      email,
      passwordHash,
      role,
      isActive: true,
    });

    const savedUser = await usersRepository.save(user);

    createdUserIds.push(savedUser.id);

    return savedUser;
  };

  beforeAll(async () => {
    // Safety: only use the dedicated test database.
    if (process.env.DB_NAME !== 'qaryati_test_db') {
      throw new Error(
        'Users E2E tests must use qaryati_test_db',
      );
    }

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    usersRepository = app.get<Repository<UserEntity>>(
      getRepositoryToken(UserEntity),
    );

    // Verify the actual PostgreSQL database.
    const dbResult = await usersRepository.query(
      'SELECT current_database() AS name',
    );

    if (dbResult[0]?.name !== 'qaryati_test_db') {
      throw new Error(
        'Wrong database: expected qaryati_test_db',
      );
    }

    const admin = await createUser(
      `e2e-admin-${runId}@qaryati.local`,
      'admin',
    );

    const viewer = await createUser(
      `e2e-viewer-${runId}@qaryati.local`,
      'viewer',
    );

    targetUser = await createUser(
      `e2e-target-${runId}@qaryati.local`,
      'viewer',
    );

    duplicateUser = await createUser(
      `e2e-duplicate-${runId}@qaryati.local`,
      'viewer',
    );

    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: admin.email,
        password,
      })
      .expect(200);

    adminToken = adminLogin.body.accessToken;

    const viewerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: viewer.email,
        password,
      })
      .expect(200);

    viewerToken = viewerLogin.body.accessToken;
  });

  afterAll(async () => {
    try {
      if (usersRepository && createdUserIds.length > 0) {
        await usersRepository.delete(createdUserIds);
      }
    } finally {
      await app?.close();
    }
  });

  // --------------------------------------------------
  // POST /api/v1/users - Admin user creation
  // --------------------------------------------------

  describe('POST /api/v1/users', () => {
    it('should allow admin to create a user and record audit', async () => {
      const email = `created-${randomUUID()}@test.local`;
      const requestId = randomUUID();

      const response = await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('x-request-id', requestId)
        .send({
          email,
          password,
          role: 'editor',
        })
        .expect(201);

      expect(response.body.email).toBe(email);
      expect(response.body.role).toBe('editor');
      expect(response.body.isActive).toBe(true);

      expect(response.body).toHaveProperty('id');

      // Never expose a password or password hash.
      expect(response.body).not.toHaveProperty(
        'passwordHash',
      );

      expect(response.body).not.toHaveProperty(
        'password',
      );

      // Track the test user for cleanup.
      createdUserIds.push(response.body.id);

      // Verify the user was actually saved in PostgreSQL.
      const savedUser = await usersRepository.findOneBy({
        id: response.body.id,
      });

      expect(savedUser).not.toBeNull();
      expect(savedUser?.email).toBe(email);
      expect(savedUser?.role).toBe('editor');
      expect(savedUser?.isActive).toBe(true);

      // The saved password must be hashed.
      expect(savedUser?.passwordHash).not.toBe(password);

      expect(
        await passwordHasher.verify(
          savedUser!.passwordHash,
          password,
        ),
      ).toBe(true);

      // Verify CREATE_USER was recorded in Audit.
      const auditRows = await usersRepository.query(
        `SELECT action, entity, entity_id, request_id
         FROM audit_logs
         WHERE request_id = $1`,
        [requestId],
      );

      expect(auditRows).toHaveLength(1);

      expect(auditRows[0].action).toBe('CREATE_USER');
      expect(auditRows[0].entity).toBe('users');

      expect(auditRows[0].entity_id).toBe(
        response.body.id,
      );

      expect(auditRows[0].request_id).toBe(
        requestId,
      );

      // Verify HTTP and Audit share one Correlation ID.
      expect(response.headers['x-request-id']).toBe(
        requestId,
      );
    });

    it('should reject viewer user creation', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          email: `blocked-${randomUUID()}@test.local`,
          password,
          role: 'admin',
        })
        .expect(403);
    });

    // --------------------------------------------------
    // Password Policy E2E Tests
    // --------------------------------------------------

    it('should reject passwords shorter than 8 characters', async () => {
      const email = `short-password-${randomUUID()}@test.local`;

      await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email,
          password: 'abc123',
          role: 'viewer',
        })
        .expect(400);

      const savedUser = await usersRepository.findOneBy({
        email,
      });

      expect(savedUser).toBeNull();
    });

    it('should reject passwords longer than 128 characters', async () => {
      const email = `long-password-${randomUUID()}@test.local`;

      await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email,
          password: 'a'.repeat(129),
          role: 'viewer',
        })
        .expect(400);

      const savedUser = await usersRepository.findOneBy({
        email,
      });

      expect(savedUser).toBeNull();
    });

    it('should reject common passwords', async () => {
      const email = `common-password-${randomUUID()}@test.local`;
      const requestId = randomUUID();

      const response = await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('x-request-id', requestId)
        .send({
          email,
          password: 'password123',
          role: 'viewer',
        })
        .expect(400);

      expect(response.body.detail).toBe(
        'Common passwords are not allowed',
      );

      const savedUser = await usersRepository.findOneBy({
        email,
      });

      expect(savedUser).toBeNull();

      // Rejected requests must not create a CREATE_USER audit entry.
      const auditRows = await usersRepository.query(
        `SELECT action
         FROM audit_logs
         WHERE request_id = $1
         AND action = 'CREATE_USER'`,
        [requestId],
      );

      expect(auditRows).toHaveLength(0);
    });

    it('should reject common passwords regardless of case', async () => {
      const email = `uppercase-password-${randomUUID()}@test.local`;

      const response = await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email,
          password: 'PASSWORD123',
          role: 'viewer',
        })
        .expect(400);

      expect(response.body.detail).toBe(
        'Common passwords are not allowed',
      );

      const savedUser = await usersRepository.findOneBy({
        email,
      });

      expect(savedUser).toBeNull();
    });

    it('should reject common passwords with surrounding spaces', async () => {
      const email = `spaces-password-${randomUUID()}@test.local`;

      const response = await request(app.getHttpServer())
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email,
          password: '  password123  ',
          role: 'viewer',
        })
        .expect(400);

      expect(response.body.detail).toBe(
        'Common passwords are not allowed',
      );

      const savedUser = await usersRepository.findOneBy({
        email,
      });

      expect(savedUser).toBeNull();
    });
  });

  // --------------------------------------------------
  // GET /api/v1/users
  // --------------------------------------------------

  describe('GET /api/v1/users', () => {
    it('should reject requests without a token', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users')
        .expect(401);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);
    });

    it('should allow admin to list users without password hashes', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      expect(
        response.body.some(
          (user: UserEntity) => user.id === targetUser.id,
        ),
      ).toBe(true);

      for (const user of response.body) {
        expect(user).not.toHaveProperty('passwordHash');
      }
    });
  });

  // --------------------------------------------------
  // GET /api/v1/users/:id
  // --------------------------------------------------

  describe('GET /api/v1/users/:id', () => {
    it('should return a user by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(targetUser.id);

      expect(response.body).not.toHaveProperty(
        'passwordHash',
      );
    });

    it('should reject an invalid UUID', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/users/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });

    it('should return 404 for a missing user', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/users/${randomUUID()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  // --------------------------------------------------
  // PATCH /api/v1/users/:id
  // --------------------------------------------------

  describe('PATCH /api/v1/users/:id', () => {
    it('should update email successfully', async () => {
      const newEmail = `updated-${runId}@qaryati.local`;

      const response = await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: newEmail })
        .expect(200);

      expect(response.body.email).toBe(newEmail);

      expect(response.body).not.toHaveProperty(
        'passwordHash',
      );
    });

    it('should reject an invalid email', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: 'not-an-email' })
        .expect(400);
    });

    it('should reject an email already used by another user', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: duplicateUser.email })
        .expect(409);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          email: `blocked-${runId}@qaryati.local`,
        })
        .expect(403);
    });
  });

  // --------------------------------------------------
  // PATCH /api/v1/users/:id/role
  // --------------------------------------------------

  describe('PATCH /api/v1/users/:id/role', () => {
    it('should update user role successfully', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'editor' })
        .expect(200);

      expect(response.body.role).toBe('editor');
    });

    it('should reject an invalid role', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'superuser' })
        .expect(400);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}/role`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ role: 'admin' })
        .expect(403);
    });
  });

  // --------------------------------------------------
  // PATCH /api/v1/users/:id/status
  // --------------------------------------------------

  describe('PATCH /api/v1/users/:id/status', () => {
    it('should deactivate a user successfully', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(200);

      expect(response.body.isActive).toBe(false);
    });

    it('should activate a user successfully', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: true })
        .expect(200);

      expect(response.body.isActive).toBe(true);
    });

    it('should reject an invalid status value', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: 'false' })
        .expect(400);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ isActive: false })
        .expect(403);
    });
  });

  // --------------------------------------------------
  // DELETE /api/v1/users/:id
  // --------------------------------------------------

  describe('DELETE /api/v1/users/:id', () => {
    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);
    });

    it('should soft delete a user successfully', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/v1/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});