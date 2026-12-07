
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

import request from 'supertest';
import { App } from 'supertest/types';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';

import { AppModule } from '../src/app.module';
import { UserEntity } from '../src/modules/users/entities/user.entity';
import { Argon2PasswordHasher } from '../src/modules/auth/infrastructure/argon2-password-hasher';

describe('Authentication and RBAC (e2e)', () => {
  let app: INestApplication<App>;
  let usersRepository: Repository<UserEntity>;

  let editorToken: string;
  let verifierToken: string;
  let inactiveToken: string;
  let demotedAdminToken: string;
  let expiredToken: string;

  const createdUserIds: string[] = [];
  const password = 'RBAC-Test-Password-2026!';
  const hasher = new Argon2PasswordHasher();

  const createAndLogin = async (role: UserEntity['role']) => {
    const email = `rbac-${role}-${randomUUID()}@qaryati.local`;

    const passwordHash = await hasher.hash(password);

    const user = usersRepository.create({
      email,
      passwordHash,
      role,
      isActive: true,
    });

    const savedUser = await usersRepository.save(user);
    createdUserIds.push(savedUser.id);

    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    return {
      id: savedUser.id,
      token: login.body.accessToken as string,
    };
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

    // Create Editor account
    const editor = await createAndLogin('editor');

    // Create Verifier account
    const verifier = await createAndLogin('verifier');

    // Create Viewer account
    const inactive = await createAndLogin('viewer');

    // Create Admin account
    const demotedAdmin = await createAndLogin('admin');

    editorToken = editor.token;
    verifierToken = verifier.token;
    inactiveToken = inactive.token;
    demotedAdminToken = demotedAdmin.token;

    // Generate an already expired JWT for Editor
    const jwtService = app.get(JwtService);
    const configService = app.get(ConfigService);

    expiredToken = await jwtService.signAsync(
      {
        sub: editor.id,
        role: 'editor',
      },
      {
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        expiresIn: -1,
        algorithm: 'HS256',
      },
    );

    // Disable Viewer after issuing its access token
    await usersRepository.update(inactive.id, {
      isActive: false,
    });

    // Change Admin role after issuing its access token
    await usersRepository.update(demotedAdmin.id, {
      role: 'viewer',
    });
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

  // Editor authorization test
  it('should reject Editor access to user management', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${editorToken}`)
      .expect(403);
  });

  // Verifier authorization test
  it('should reject Verifier access to user management', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${verifierToken}`)
      .expect(403);
  });

  // Inactive account test
  it('should reject an inactive user even with a previously issued token', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${inactiveToken}`)
      .expect(401);
  });

  // Invalid JWT test
  it('should reject an invalid JWT token', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', 'Bearer invalid.token.value')
      .expect(401);
  });

  // Role change test
  it('should use the updated database role instead of the old JWT role', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${demotedAdminToken}`)
      .expect(403);
  });

  // Expired JWT test
  it('should reject an expired JWT token', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401);
  });
});
