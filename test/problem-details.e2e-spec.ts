import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Problem Details (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    if (process.env.DB_NAME !== 'qaryati_test_db') {
      throw new Error('Tests require qaryati_test_db');
    }

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  }, 30000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('should return RFC 9457 for unauthorized requests', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/users')
      .expect(401)
      .expect('Content-Type', /application\/problem\+json/);

    expect(response.body).toEqual(
      expect.objectContaining({
        type: 'about:blank',
        title: 'Unauthorized',
        status: 401,
        instance: '/api/v1/users',
        detail: expect.any(String),
        requestId: expect.any(String),
      }),
    );

    expect(response.body).not.toHaveProperty('stack');
    expect(response.body).not.toHaveProperty('statusCode');
  });

  it('should return RFC 9457 for missing routes', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/nonexistent-route')
      .expect(404)
      .expect('Content-Type', /application\/problem\+json/);

    expect(response.body).toEqual(
      expect.objectContaining({
        type: 'about:blank',
        title: 'Not Found',
        status: 404,
        instance: '/api/v1/nonexistent-route',
      }),
    );
  });

  it('should return structured validation errors', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'invalid-email',
      })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);

    expect(response.body).toEqual(
      expect.objectContaining({
        type: 'about:blank',
        title: 'Bad Request',
        status: 400,
        detail: 'Request validation failed.',
        errors: expect.any(Array),
      }),
    );

    expect(response.body.errors.length).toBeGreaterThan(0);
  });

  it('should preserve request correlation ID', async () => {
    const requestId = randomUUID();

    const response = await request(app.getHttpServer())
      .get('/api/v1/users')
      .set('x-request-id', requestId)
      .expect(401);

    expect(response.headers['x-request-id']).toBe(requestId);
    expect(response.body.requestId).toBe(requestId);
  });

  it('should not expose query parameters in instance', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/users?limit=10')
      .expect(401);

    expect(response.body.instance).toBe('/api/v1/users');
  });
});