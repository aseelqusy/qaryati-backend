import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';

import { AppModule } from '../src/app.module';
import { Argon2PasswordHasher } from '../src/modules/auth/infrastructure/argon2-password-hasher';
import { UserEntity } from '../src/modules/users/entities/user.entity';
import { VillageNameType } from '../src/modules/villages/entities/village-name.entity';
import { VillageRelationType } from '../src/modules/villages/entities/village-relation.entity';

interface LoginResponse {
  accessToken: string;
}

interface VillageResponse {
  id: string;
  nameAr: string;
  nameEn: string;
  normalizedName: string;
  governorateId: string | null;
  municipalityId: string | null;
  elevationM: number | null;
  areaKm2: number | null;
  version: number;
  location: {
    type: string;
    coordinates: [number, number];
  } | null;
}

interface PaginatedVillagesResponse {
  data: VillageResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface NearbyVillageResponse {
  id: string;
  distanceKm: number;
}

interface SearchVillageResponse {
  id: string;
}

interface GovernorateResponse {
  id: string;
  nameAr: string;
  nameEn: string;
}

interface MunicipalityResponse {
  id: string;
  governorateId: string;
  nameAr: string;
  nameEn: string;
}

interface VillageNameResponse {
  id: string;
  villageId: string;
  name: string;
  nameType: VillageNameType;
  language: string | null;
  notes: string | null;
}

interface VillageRelationResponse {
  id: string;
  villageId: string;
  relatedVillageId: string;
  relationType: VillageRelationType;
  distanceKm: number | null;
}

describe('Villages, Lookups, Names & Relations (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let usersRepository: Repository<UserEntity>;

  let adminId: string;
  let adminToken: string;
  let editorId: string;
  let editorToken: string;
  let viewerToken: string;

  const createdUserIds: string[] = [];
  const createdVillageIds: string[] = [];
  const createdMunicipalityIds: string[] = [];
  const createdGovernorateIds: string[] = [];

  let primaryVillageId: string;
  let neighborVillageId: string;
  let createdGovId: string;
  let createdMuniId: string;
  let createdNameId: string;
  let createdRelationId: string;

  const runSuffix = randomUUID().slice(0, 8);
  const password = 'Villages-E2E-Password-2026!';
  const hasher = new Argon2PasswordHasher();

  const primaryVillagePayload = {
    nameAr: 'قَرية إختبار التّكامل',
    nameEn: `Integration Test Village ${runSuffix}`,
    latitude: 31.9712,
    longitude: 35.1987,
    elevationM: 780,
    areaKm2: 4.5,
    historyOverview: 'Temporary village created by e2e integration tests.',
  };

  const neighborVillagePayload = {
    nameAr: 'قرية مجاورة للاختبار',
    nameEn: `Neighbor Test Village ${runSuffix}`,
    latitude: 31.9812,
    longitude: 35.2087,
    elevationM: 740,
    areaKm2: 3.2,
  };

  const createAndLogin = async (role: UserEntity['role']) => {
    const email = `villages-e2e-${role}-${randomUUID()}@qaryati.local`;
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

    const body = login.body as LoginResponse;
    return { id: savedUser.id, token: body.accessToken };
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    dataSource = app.get(DataSource);
    usersRepository = app.get<Repository<UserEntity>>(
      getRepositoryToken(UserEntity),
    );

    const admin = await createAndLogin('admin');
    const editor = await createAndLogin('editor');
    const viewer = await createAndLogin('viewer');

    adminId = admin.id;
    adminToken = admin.token;
    editorId = editor.id;
    editorToken = editor.token;
    viewerToken = viewer.token;
  });

  afterAll(async () => {
    try {
      if (dataSource && createdVillageIds.length > 0) {
        await dataSource.query(
          'DELETE FROM villages WHERE id = ANY($1::uuid[])',
          [createdVillageIds],
        );
      }
      if (dataSource && createdMunicipalityIds.length > 0) {
        await dataSource.query(
          'DELETE FROM municipalities WHERE id = ANY($1::uuid[])',
          [createdMunicipalityIds],
        );
      }
      if (dataSource && createdGovernorateIds.length > 0) {
        await dataSource.query(
          'DELETE FROM governorates WHERE id = ANY($1::uuid[])',
          [createdGovernorateIds],
        );
      }
      if (usersRepository && createdUserIds.length > 0) {
        await usersRepository.delete(createdUserIds);
      }
    } finally {
      await app?.close();
    }
  });

  describe('POST /api/v1/villages (RBAC, PostGIS & Audit)', () => {
    it('rejects unauthenticated requests with HTTP 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/villages')
        .send(primaryVillagePayload)
        .expect(401);
    });

    it('rejects viewer role with HTTP 403', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/villages')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send(primaryVillagePayload)
        .expect(403);
    });

    it('creates villages as editor with PostGIS Point [lng, lat], normalized Arabic name, version 1, and audit log', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/villages')
        .set('Authorization', `Bearer ${editorToken}`)
        .send(primaryVillagePayload)
        .expect(201);

      const body = res.body as VillageResponse;
      expect(body.id).toBeDefined();
      expect(body.nameAr).toBe(primaryVillagePayload.nameAr);
      expect(body.nameEn).toBe(primaryVillagePayload.nameEn);
      expect(body.normalizedName).toBeDefined();
      expect(body.version).toBe(1);
      expect(body.location).toEqual({
        type: 'Point',
        coordinates: [
          primaryVillagePayload.longitude,
          primaryVillagePayload.latitude,
        ],
      });

      primaryVillageId = body.id;
      createdVillageIds.push(primaryVillageId);

      const auditRows: Array<{ user_id: string; entity_id: string }> =
        await dataSource.query(
          'SELECT user_id, entity_id FROM audit_logs WHERE entity_id = $1 AND user_id = $2',
          [primaryVillageId, editorId],
        );
      expect(auditRows.length).toBeGreaterThanOrEqual(1);

      const neighborRes = await request(app.getHttpServer())
        .post('/api/v1/villages')
        .set('Authorization', `Bearer ${editorToken}`)
        .send(neighborVillagePayload)
        .expect(201);

      const neighborBody = neighborRes.body as VillageResponse;
      neighborVillageId = neighborBody.id;
      createdVillageIds.push(neighborVillageId);
    });

    it('rejects out-of-range coordinates with HTTP 400', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/villages')
        .set('Authorization', `Bearer ${editorToken}`)
        .send({
          ...primaryVillagePayload,
          latitude: 120,
          longitude: 200,
        })
        .expect(400);
    });
  });

  describe('GET /api/v1/villages & GET /api/v1/villages/:id', () => {
    it('returns paginated list of villages with metadata', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/villages')
        .query({ page: 1, limit: 5 })
        .expect(200);

      const body = res.body as PaginatedVillagesResponse;
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data.length).toBeGreaterThan(0);
      expect(body.data.length).toBeLessThanOrEqual(5);
      expect(body.meta.page).toBe(1);
      expect(body.meta.limit).toBe(5);
      expect(body.meta.total).toBeGreaterThanOrEqual(2);
      expect(body.meta.totalPages).toBe(Math.ceil(body.meta.total / 5));
    });

    it('fetches a single village by UUID and returns 404 for unknown UUID', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/villages/${primaryVillageId}`)
        .expect(200);

      const body = res.body as VillageResponse;
      expect(body.id).toBe(primaryVillageId);
      expect(body.version).toBe(1);

      await request(app.getHttpServer())
        .get(`/api/v1/villages/${randomUUID()}`)
        .expect(404);

      await request(app.getHttpServer())
        .get('/api/v1/villages/not-a-uuid')
        .expect(400);
    });
  });

  describe('GET /api/v1/villages/nearby', () => {
    it('returns nearby villages sorted by ascending distanceKm with limit applied', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/villages/nearby')
        .query({
          lat: primaryVillagePayload.latitude,
          lng: primaryVillagePayload.longitude,
          radiusKm: 5,
          limit: 10,
        })
        .expect(200);

      const items = res.body as NearbyVillageResponse[];
      expect(Array.isArray(items)).toBe(true);
      expect(items.length).toBeGreaterThan(0);
      expect(items.length).toBeLessThanOrEqual(10);

      const ids = items.map((v) => v.id);
      expect(ids).toContain(primaryVillageId);

      const distances = items.map((v) => v.distanceKm);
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

      const items = res.body as SearchVillageResponse[];
      expect(Array.isArray(items)).toBe(true);
      expect(items.map((v) => v.id)).toContain(primaryVillageId);
    });

    it('rejects empty query q with HTTP 400', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/villages/search')
        .query({ q: '' })
        .expect(400);
    });
  });

  describe('PATCH /api/v1/villages/:id (Optimistic Locking & Audit)', () => {
    it('rejects viewer role with HTTP 403 and missing version with HTTP 400', async () => {
      await request(app.getHttpServer())
        .patch(`/api/v1/villages/${primaryVillageId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ version: 1, elevationM: 790 })
        .expect(403);

      await request(app.getHttpServer())
        .patch(`/api/v1/villages/${primaryVillageId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send({ elevationM: 790 })
        .expect(400);
    });

    it('updates village with matching version, increments version, logs audit, and rejects stale version with 409', async () => {
      const updatedNameEn = `Updated Integration Village ${runSuffix}`;
      const patchRes = await request(app.getHttpServer())
        .patch(`/api/v1/villages/${primaryVillageId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send({
          version: 1,
          nameEn: updatedNameEn,
          elevationM: 795,
        })
        .expect(200);

      const updated = patchRes.body as VillageResponse;
      expect(updated.nameEn).toBe(updatedNameEn);
      expect(updated.elevationM).toBe(795);
      expect(updated.version).toBe(2);

      // Reusing stale version 1 must fail with 409 Conflict
      await request(app.getHttpServer())
        .patch(`/api/v1/villages/${primaryVillageId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send({
          version: 1,
          elevationM: 800,
        })
        .expect(409);

      const auditRows: Array<{ action: string }> = await dataSource.query(
        `SELECT action FROM audit_logs WHERE entity_id = $1 AND action = 'update' AND user_id = $2`,
        [primaryVillageId, editorId],
      );
      expect(auditRows.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('/api/v1/governorates & /api/v1/municipalities', () => {
    it('creates, fetches, updates governorate and rejects duplicates with 409', async () => {
      const govPayload = {
        nameAr: `محافظة اختبار ${runSuffix}`,
        nameEn: `Test Governorate ${runSuffix}`,
      };

      await request(app.getHttpServer())
        .post('/api/v1/governorates')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send(govPayload)
        .expect(403);

      const createRes = await request(app.getHttpServer())
        .post('/api/v1/governorates')
        .set('Authorization', `Bearer ${editorToken}`)
        .send(govPayload)
        .expect(201);

      const createdGov = createRes.body as GovernorateResponse;
      createdGovId = createdGov.id;
      createdGovernorateIds.push(createdGovId);
      expect(createdGov.nameEn).toBe(govPayload.nameEn);

      await request(app.getHttpServer())
        .post('/api/v1/governorates')
        .set('Authorization', `Bearer ${editorToken}`)
        .send(govPayload)
        .expect(409);

      const getRes = await request(app.getHttpServer())
        .get(`/api/v1/governorates/${createdGovId}`)
        .expect(200);
      expect((getRes.body as GovernorateResponse).id).toBe(createdGovId);

      const updatedNameEn = `Updated Governorate ${runSuffix}`;
      const patchRes = await request(app.getHttpServer())
        .patch(`/api/v1/governorates/${createdGovId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send({ nameEn: updatedNameEn })
        .expect(200);
      expect((patchRes.body as GovernorateResponse).nameEn).toBe(updatedNameEn);
    });

    it('creates, filters, and updates municipality under a governorate', async () => {
      const createRes = await request(app.getHttpServer())
        .post('/api/v1/municipalities')
        .set('Authorization', `Bearer ${editorToken}`)
        .send({
          governorateId: createdGovId,
          nameAr: `بلدية اختبار ${runSuffix}`,
          nameEn: `Test Municipality ${runSuffix}`,
        })
        .expect(201);

      const createdMuni = createRes.body as MunicipalityResponse;
      createdMuniId = createdMuni.id;
      createdMunicipalityIds.push(createdMuniId);
      expect(createdMuni.governorateId).toBe(createdGovId);

      const listRes = await request(app.getHttpServer())
        .get('/api/v1/municipalities')
        .query({ governorateId: createdGovId })
        .expect(200);

      const list = listRes.body as MunicipalityResponse[];
      expect(list.some((m) => m.id === createdMuniId)).toBe(true);
      for (const muni of list) {
        expect(muni.governorateId).toBe(createdGovId);
      }

      const patchRes = await request(app.getHttpServer())
        .patch(`/api/v1/municipalities/${createdMuniId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send({ nameEn: `Updated Municipality ${runSuffix}` })
        .expect(200);
      expect((patchRes.body as MunicipalityResponse).nameEn).toBe(
        `Updated Municipality ${runSuffix}`,
      );
    });
  });

  describe('/api/v1/villages/:villageId/names', () => {
    it('supports full CRUD, filtering by nameType, and duplicate rejection (409)', async () => {
      const namePayload = {
        name: `Alt Name ${runSuffix}`,
        nameType: VillageNameType.ALTERNATIVE,
        language: 'en',
        notes: 'Recorded in e2e test',
      };

      const createRes = await request(app.getHttpServer())
        .post(`/api/v1/villages/${primaryVillageId}/names`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send(namePayload)
        .expect(201);

      const created = createRes.body as VillageNameResponse;
      createdNameId = created.id;
      expect(created.villageId).toBe(primaryVillageId);
      expect(created.name).toBe(namePayload.name);

      await request(app.getHttpServer())
        .post(`/api/v1/villages/${primaryVillageId}/names`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send(namePayload)
        .expect(409);

      const listRes = await request(app.getHttpServer())
        .get(`/api/v1/villages/${primaryVillageId}/names`)
        .query({ nameType: VillageNameType.ALTERNATIVE })
        .expect(200);
      const list = listRes.body as VillageNameResponse[];
      expect(list.some((n) => n.id === createdNameId)).toBe(true);

      const patchRes = await request(app.getHttpServer())
        .patch(`/api/v1/villages/${primaryVillageId}/names/${createdNameId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send({ nameType: VillageNameType.HISTORICAL })
        .expect(200);
      expect((patchRes.body as VillageNameResponse).nameType).toBe(
        VillageNameType.HISTORICAL,
      );

      await request(app.getHttpServer())
        .delete(`/api/v1/villages/${primaryVillageId}/names/${createdNameId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .expect(204);
    });
  });

  describe('/api/v1/villages/:villageId/relations', () => {
    it('rejects self-relation (400), supports full CRUD, and rejects duplicates (409)', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/villages/${primaryVillageId}/relations`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send({
          relatedVillageId: primaryVillageId,
          relationType: VillageRelationType.NEIGHBOR,
        })
        .expect(400);

      const relPayload = {
        relatedVillageId: neighborVillageId,
        relationType: VillageRelationType.NEIGHBOR,
        distanceKm: 1.4,
      };

      const createRes = await request(app.getHttpServer())
        .post(`/api/v1/villages/${primaryVillageId}/relations`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send(relPayload)
        .expect(201);

      const created = createRes.body as VillageRelationResponse;
      createdRelationId = created.id;
      expect(created.relatedVillageId).toBe(neighborVillageId);

      await request(app.getHttpServer())
        .post(`/api/v1/villages/${primaryVillageId}/relations`)
        .set('Authorization', `Bearer ${editorToken}`)
        .send(relPayload)
        .expect(409);

      const listRes = await request(app.getHttpServer())
        .get(`/api/v1/villages/${primaryVillageId}/relations`)
        .query({ relationType: VillageRelationType.NEIGHBOR })
        .expect(200);
      const list = listRes.body as VillageRelationResponse[];
      expect(list.some((r) => r.id === createdRelationId)).toBe(true);

      const patchRes = await request(app.getHttpServer())
        .patch(
          `/api/v1/villages/${primaryVillageId}/relations/${createdRelationId}`,
        )
        .set('Authorization', `Bearer ${editorToken}`)
        .send({ distanceKm: 1.8 })
        .expect(200);
      expect((patchRes.body as VillageRelationResponse).distanceKm).toBe(1.8);

      await request(app.getHttpServer())
        .delete(
          `/api/v1/villages/${primaryVillageId}/relations/${createdRelationId}`,
        )
        .set('Authorization', `Bearer ${editorToken}`)
        .expect(204);
    });
  });

  describe('DELETE /api/v1/villages/:id (Admin-only Soft Delete & Audit)', () => {
    it('rejects viewer and editor with HTTP 403', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/villages/${neighborVillageId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .expect(403);

      await request(app.getHttpServer())
        .delete(`/api/v1/villages/${neighborVillageId}`)
        .set('Authorization', `Bearer ${editorToken}`)
        .expect(403);
    });

    it('soft deletes village as admin, hides it from GET, and writes delete audit log', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/villages/${neighborVillageId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(204);

      await request(app.getHttpServer())
        .get(`/api/v1/villages/${neighborVillageId}`)
        .expect(404);

      const rows: Array<{ deleted_at: Date | null }> = await dataSource.query(
        'SELECT deleted_at FROM villages WHERE id = $1',
        [neighborVillageId],
      );
      expect(rows).toHaveLength(1);
      expect(rows[0].deleted_at).not.toBeNull();

      const auditRows: Array<{ action: string }> = await dataSource.query(
        `SELECT action FROM audit_logs WHERE entity_id = $1 AND action = 'delete' AND user_id = $2`,
        [neighborVillageId, adminId],
      );
      expect(auditRows.length).toBeGreaterThanOrEqual(1);
    });
  });
});