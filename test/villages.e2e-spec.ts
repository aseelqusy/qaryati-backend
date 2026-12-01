import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';

describe('Villages & Lookups (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let createdVillageId: string | undefined;

  const testVillagePayload = {
    nameAr: 'قَرية إختبار التّكامل',
    nameEn: 'Integration Test Village',
    latitude: 31.9712,
    longitude: 35.1987,
    elevationM: 780,
    areaKm2: 4.5,
    historyOverview: 'Temporary village created by e2e integration tests.',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    dataSource = app.get(DataSource);
  });

  afterAll(async () => {
    if (createdVillageId) {
      await dataSource.query('DELETE FROM villages WHERE id = $1', [
        createdVillageId,
      ]);
    }
    await app.close();
  });

  describe('POST /api/v1/villages', () => {
    it('creates a village with PostGIS Point [lng, lat] and normalized Arabic name', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/villages')
        .send(testVillagePayload)
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.nameAr).toBe(testVillagePayload.nameAr);
      expect(res.body.nameEn).toBe(testVillagePayload.nameEn);
      expect(res.body.normalizedName).toBeDefined();
      expect(res.body.location).toEqual({
        type: 'Point',
        coordinates: [testVillagePayload.longitude, testVillagePayload.latitude],
      });

      createdVillageId = res.body.id;
    });

    it('rejects out-of-range coordinates with HTTP 400', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/villages')
        .send({
          ...testVillagePayload,
          latitude: 120,
          longitude: 200,
        })
        .expect(400);
    });
  });

describe('GET /api/v1/villages/nearby', () => {
  it('returns nearby villages sorted by ascending distanceKm with limit applied', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/villages/nearby')
      .query({
        lat: testVillagePayload.latitude,
        lng: testVillagePayload.longitude,
        radiusKm: 5,
        limit: 10,
      })
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.length).toBeLessThanOrEqual(10);

    const ids = res.body.map((v: { id: string }) => v.id);
    expect(ids).toContain(createdVillageId);

    const distances = res.body.map((v: { distanceKm: number }) => v.distanceKm);
    for (let i = 1; i < distances.length; i++) {
      expect(distances[i]).toBeGreaterThanOrEqual(distances[i - 1]);
    }
    expect(Math.max(...distances)).toBeLessThanOrEqual(5.05);
  });

  it('rejects invalid radiusKm (> 100) with HTTP 400', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/villages/nearby')
      .query({ lat: 31.97, lng: 35.2, radiusKm: 500 })
      .expect(400);
  });
});

  describe('GET /api/v1/villages/search', () => {
    it('matches Arabic names across diacritic and alef variants via pg_trgm', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/villages/search')
        .query({ q: 'قرية اختبار التكامل' })
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      const ids = res.body.map((v: { id: string }) => v.id);
      expect(ids).toContain(createdVillageId);
    });

    it('rejects empty query q with HTTP 400', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/villages/search')
        .query({ q: '' })
        .expect(400);
    });
  });

  describe('GET /governorates & /municipalities', () => {
    it('returns seeded governorates and filters municipalities by governorateId', async () => {
      const govRes = await request(app.getHttpServer())
        .get('/governorates')
        .expect(200);

      expect(Array.isArray(govRes.body)).toBe(true);
      expect(govRes.body.length).toBeGreaterThan(0);

      const firstGovId = govRes.body[0].id;
      const muniRes = await request(app.getHttpServer())
        .get('/municipalities')
        .query({ governorateId: firstGovId })
        .expect(200);

      expect(Array.isArray(muniRes.body)).toBe(true);
      for (const muni of muniRes.body) {
        expect(muni.governorateId).toBe(firstGovId);
      }
    });
  });
});