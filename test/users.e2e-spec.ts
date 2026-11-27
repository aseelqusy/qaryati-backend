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
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    usersRepository = app.get<Repository<UserEntity>>(
      getRepositoryToken(UserEntity),
    );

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
      .post('/auth/login')
      .send({
        email: admin.email,
        password,
      })
      .expect(200);

    adminToken = adminLogin.body.accessToken;

    const viewerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: viewer.email,
        password,
      })
      .expect(200);

    viewerToken = viewerLogin.body.accessToken;
  });

  afterAll(async () => {
    try {
      if (createdUserIds.length > 0) {
        await usersRepository.delete(createdUserIds);
      }
    } finally {
      await app?.close();
    }
  });

  describe('GET /users', () => {
    it('should reject requests without a token', async () => {
      await request(app.getHttpServer())
        .get('/users')
        .expect(401);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);
    });

    it('should allow admin to list users without password hashes', async () => {
      const response = await request(app.getHttpServer())
        .get('/users')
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

  describe('GET /users/:id', () => {
    it('should return a user by ID', async () => {
      const response = await request(app.getHttpServer())
        .get(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.id).toBe(targetUser.id);
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('should reject an invalid UUID', async () => {
      await request(app.getHttpServer())
        .get('/users/invalid-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(400);
    });

    it('should return 404 for a missing user', async () => {
      await request(app.getHttpServer())
        .get(`/users/${randomUUID()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  describe('PATCH /users/:id', () => {
    it('should update email successfully', async () => {
      const newEmail = `updated-${runId}@qaryati.local`;

      const response = await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: newEmail })
        .expect(200);

      expect(response.body.email).toBe(newEmail);
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('should reject an invalid email', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: 'not-an-email' })
        .expect(400);
    });

    it('should reject an email already used by another user', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ email: duplicateUser.email })
        .expect(409);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ email: `blocked-${runId}@qaryati.local` })
        .expect(403);
    });
  });

  describe('PATCH /users/:id/role', () => {
    it('should update user role successfully', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'editor' })
        .expect(200);

      expect(response.body.role).toBe('editor');
    });

    it('should reject an invalid role', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}/role`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'superuser' })
        .expect(400);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}/role`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ role: 'admin' })
        .expect(403);
    });
  });

  describe('PATCH /users/:id/status', () => {
    it('should deactivate a user successfully', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: false })
        .expect(200);

      expect(response.body.isActive).toBe(false);
    });

    it('should activate a user successfully', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: true })
        .expect(200);

      expect(response.body.isActive).toBe(true);
    });

    it('should reject an invalid status value', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: 'false' })
        .expect(400);
    });

    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${targetUser.id}/status`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ isActive: false })
        .expect(403);
    });
  });

  describe('DELETE /users/:id', () => {
    it('should reject viewer access', async () => {
      await request(app.getHttpServer())
        .delete(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);
    });

    it('should soft delete a user successfully', async () => {
      await request(app.getHttpServer())
        .delete(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/users/${targetUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });
});
