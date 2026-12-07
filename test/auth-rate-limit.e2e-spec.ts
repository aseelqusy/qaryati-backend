import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Auth Rate Limiting (e2e)', () => {
  let app: INestApplication;

  const originalK6Mode = process.env.K6_TEST_MODE;
  const originalNodeEnv = process.env.NODE_ENV;

  beforeAll(async () => {
    if (process.env.DB_NAME !== 'qaryati_test_db') {
      throw new Error('Rate limit tests require qaryati_test_db');
    }

    process.env.NODE_ENV = 'test';
    process.env.K6_TEST_MODE = 'true';

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  }, 30000);

  afterAll(async () => {
    try {
      if (app) {
        await app.close();
      }
    } finally {
      if (originalK6Mode === undefined) {
        delete process.env.K6_TEST_MODE;
      } else {
        process.env.K6_TEST_MODE = originalK6Mode;
      }

      if (originalNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = originalNodeEnv;
      }
    }
  });

  it('should block the sixth login attempt even in K6 test mode', async () => {
    const credentials = {
      email: 'rate-limit-test@example.invalid',
      password: 'InvalidTestPassword123!',
    };

    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send(credentials)
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send(credentials)
      .expect(429);
  });
});