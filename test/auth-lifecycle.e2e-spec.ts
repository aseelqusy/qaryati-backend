
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import request from 'supertest';
import type { App } from 'supertest/types';

import { randomUUID } from 'node:crypto';
import type { Repository } from 'typeorm';

import { AppModule } from '../src/app.module';
import { UserEntity } from '../src/modules/users/entities/user.entity';
import { Argon2PasswordHasher } from '../src/modules/auth/infrastructure/argon2-password-hasher';

describe('Auth Lifecycle (e2e)', () => {
  let app: INestApplication<App>;
  let usersRepository: Repository<UserEntity>;
  let testUserId: string | undefined;

  const hasher = new Argon2PasswordHasher();
  const password = 'SecureTestPassword123!';

  beforeAll(async () => {
    // Never run this test against the main database.
    if (process.env.DB_NAME !== 'qaryati_test_db') {
      throw new Error(
        'This test must use qaryati_test_db',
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

    const result = await usersRepository.query(
      'SELECT current_database() AS name',
    );

    if (result[0]?.name !== 'qaryati_test_db') {
      throw new Error('Wrong test database');
    }

    const user = usersRepository.create({
      email: `lifecycle-${randomUUID()}@test.local`,
      passwordHash: await hasher.hash(password),
      role: 'viewer',
      isActive: true,
    });

    const saved = await usersRepository.save(user);
    testUserId = saved.id;
  });

  afterAll(async () => {
    try {
      if (usersRepository && testUserId) {
        await usersRepository.delete(testUserId);
      }
    } finally {
      await app?.close();
    }
  });

  it('should login, rotate refresh token, and logout', async () => {
    const user = await usersRepository.findOneByOrFail({
      id: testUserId!,
    });

    // 1. Login
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: user.email,
        password,
      })
      .expect(200);

    expect(loginResponse.body.accessToken).toEqual(
      expect.any(String),
    );

    expect(loginResponse.body.refreshToken).toEqual(
      expect.any(String),
    );

    const oldRefreshToken =
      loginResponse.body.refreshToken as string;

    // 2. Refresh
    const refreshResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({
        refreshToken: oldRefreshToken,
      })
      .expect(200);

    const newRefreshToken =
      refreshResponse.body.refreshToken as string;

    expect(refreshResponse.body.accessToken).toEqual(
      expect.any(String),
    );

    expect(newRefreshToken).toEqual(expect.any(String));
    expect(newRefreshToken).not.toBe(oldRefreshToken);

    // 3. Old refresh token must not work again
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({
        refreshToken: oldRefreshToken,
      })
      .expect(401);

    // 4. Logout revokes the new refresh token
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .send({
        refreshToken: newRefreshToken,
      })
      .expect(204);

    // 5. Revoked refresh token must not work
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({
        refreshToken: newRefreshToken,
      })
      .expect(401);
  });
});
