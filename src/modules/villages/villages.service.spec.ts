import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VillageMapper } from './mappers/villages.mapper';
import type { DataSource, EntityManager } from 'typeorm';
import type { AuditService } from '../../common/audit/audit-service.port';
import type { RedisCacheService } from '../../common/cache/redis-cache.service';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import type { VillageEntity } from './entities/village.entity';
import type {
  IVillagesRepository,
  RawVillageSearchRow,
} from './repositories/villages.repository.interface';
import { VillagesService } from './villages.service';
import { Point } from 'geojson';

describe('VillagesService', () => {
  let service: VillagesService;

  const governorateExistsMock = jest.fn<Promise<boolean>, [string]>();
  const municipalityExistsMock = jest.fn<Promise<boolean>, [string]>();
  const findAllMock = jest.fn();
  const findByIdMock = jest.fn();
  const createMock = jest.fn();
  const updateWithVersionMock = jest.fn();
  const softDeleteMock = jest.fn();
  const findNearbyMock = jest.fn();
  const searchByNormalizedNameMock = jest.fn();
  const recordAuditMock = jest.fn();

  const cacheGetMock = jest.fn();
  const cacheSetMock = jest.fn();
  const cacheDelMock = jest.fn();
  const cacheGetVersionMock = jest.fn();
  const cacheBumpVersionMock = jest.fn();

  const fakeManager = {} as EntityManager;

  const actor: CurrentUserPayload = {
    sub: '11111111-1111-4111-8111-111111111111',
    email: 'editor@qaryati.local',
    role: 'editor',
  };

  const makeVillage = (
    overrides: Partial<VillageEntity> = {},
  ): VillageEntity => ({
    id: '22222222-2222-4222-8222-222222222222',
    nameAr: 'بِيرزَيت',
    nameEn: 'Birzeit',
    normalizedName: 'بيرزيت',
    governorateId: undefined,
    municipalityId: undefined,
    location: { type: 'Point', coordinates: [35.1987, 31.9712] },
    elevationM: 780,
    areaKm2: 4.5,
    historyOverview: 'Historic hillside town',
    createdBy: actor.sub,
    version: 1,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: undefined,
    ...overrides,
  });

  beforeEach(() => {
    jest.resetAllMocks();
    recordAuditMock.mockResolvedValue(undefined);
    cacheGetMock.mockResolvedValue(null);
    cacheSetMock.mockResolvedValue(undefined);
    cacheDelMock.mockResolvedValue(undefined);
    cacheGetVersionMock.mockResolvedValue('0');
    cacheBumpVersionMock.mockResolvedValue(undefined);

    const villagesRepo: IVillagesRepository = {
      governorateExists: governorateExistsMock,
      municipalityExists: municipalityExistsMock,
      findAll: findAllMock,
      findById: findByIdMock,
      create: createMock,
      updateWithVersion: updateWithVersionMock,
      softDelete: softDeleteMock,
      findNearby: findNearbyMock,
      searchByNormalizedName: searchByNormalizedNameMock,
      saveLocationIfEmpty: function (id: string, expectedVersion: number, location: Point, manager?: EntityManager): Promise<VillageEntity | null> {
        throw new Error('Function not implemented.');
      }
    };

    const dataSource = {
      transaction: jest.fn(
        async <T>(cb: (manager: EntityManager) => Promise<T>): Promise<T> =>
          cb(fakeManager),
      ),
    } as unknown as DataSource;

    const audit = {
      record: recordAuditMock,
    } as unknown as AuditService;

    const cache = {
      get: cacheGetMock,
      set: cacheSetMock,
      del: cacheDelMock,
      getNamespaceVersion: cacheGetVersionMock,
      bumpNamespaceVersion: cacheBumpVersionMock,
    } as unknown as RedisCacheService;

    const villageMapper = new VillageMapper(
  new ConfigService({ API_BASE_URL: 'http://localhost:3000' }),
);

service = new VillagesService(
  villagesRepo,
  dataSource,
  audit,
  cache,
  villageMapper,
);
  });

  describe('findAll', () => {
    it('returns paginated villages with computed totalPages and caches with 60s TTL', async () => {
      const entity = makeVillage();
      findAllMock.mockResolvedValue({ items: [entity], total: 45 });

      const result = await service.findAll({
        page: 2,
        limit: 20,
        governorateId: 'gov-1',
      });

      expect(findAllMock).toHaveBeenCalledWith({
        page: 2,
        limit: 20,
        governorateId: 'gov-1',
        municipalityId: undefined,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe(entity.id);
      expect(result.meta).toEqual({
        total: 45,
        page: 2,
        limit: 20,
        totalPages: 3,
      });
      expect(cacheSetMock).toHaveBeenCalledWith(
        'villages:list:v0:p=2:l=20:g=gov-1:m=all',
        result,
        60,
      );
    });

    it('returns cached paginated list without querying repository', async () => {
      const cachedResponse = {
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      };
      cacheGetMock.mockResolvedValue(cachedResponse);

      const result = await service.findAll({ page: 1, limit: 20 });

      expect(result).toEqual(cachedResponse);
      expect(findAllMock).not.toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('returns mapped village DTO and caches with 300s TTL on miss', async () => {
      const entity = makeVillage();
      findByIdMock.mockResolvedValue(entity);

      const result = await service.findById(entity.id);

      expect(result.id).toBe(entity.id);
      expect(result.version).toBe(1);
      expect(cacheSetMock).toHaveBeenCalledWith(
        `villages:detail:${entity.id}`,
        result,
        300,
      );
    });

    it('returns cached village detail without hitting repository', async () => {
      const cached = { id: '22222222-2222-4222-8222-222222222222', version: 1 };
      cacheGetMock.mockResolvedValue(cached);

      const result = await service.findById(cached.id);

      expect(result).toEqual(cached);
      expect(findByIdMock).not.toHaveBeenCalled();
    });

    it('throws NotFoundException and does not cache when village does not exist', async () => {
      findByIdMock.mockResolvedValue(null);

      await expect(service.findById('missing-id')).rejects.toThrow(
        NotFoundException,
      );
      expect(cacheSetMock).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('creates village with GeoJSON [lng, lat], normalized Arabic name, audit record, and cache invalidation', async () => {
      governorateExistsMock.mockResolvedValue(true);
      municipalityExistsMock.mockResolvedValue(true);

      const saved = makeVillage({
        nameAr: 'إختبار التّكامل',
        normalizedName: 'اختبار التكامل',
        governorateId: 'gov-1',
        municipalityId: 'muni-1',
      });
      createMock.mockResolvedValue(saved);

      const result = await service.create(
        {
          nameAr: 'إختبار التّكامل',
          nameEn: 'Birzeit',
          governorateId: 'gov-1',
          municipalityId: 'muni-1',
          latitude: 31.9712,
          longitude: 35.1987,
          elevationM: 780,
          areaKm2: 4.5,
        },
        actor,
      );

      expect(createMock).toHaveBeenCalledWith(
        expect.objectContaining({
          normalizedName: 'اختبار التكامل',
          location: { type: 'Point', coordinates: [35.1987, 31.9712] },
          createdBy: actor.sub,
        }),
        fakeManager,
      );
      expect(recordAuditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: actor.sub,
          action: 'create',
          entity: 'villages',
          entityId: saved.id,
        }),
        fakeManager,
      );
      expect(cacheBumpVersionMock).toHaveBeenCalledWith('villages:collection');
      expect(cacheDelMock).toHaveBeenCalledWith(`villages:detail:${saved.id}`);
      expect(result.id).toBe(saved.id);
    });

    it('throws NotFoundException if governorate does not exist and does not invalidate cache', async () => {
      governorateExistsMock.mockResolvedValue(false);

      await expect(
        service.create(
          {
            nameAr: 'بيرزيت',
            nameEn: 'Birzeit',
            governorateId: 'missing-gov',
            latitude: 31.97,
            longitude: 35.19,
          },
          actor,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(createMock).not.toHaveBeenCalled();
      expect(cacheBumpVersionMock).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('updates village when version matches, records audit log, and invalidates cache', async () => {
      const existing = makeVillage({ version: 1 });
      const updated = makeVillage({
        nameAr: 'أرض جَديدة',
        normalizedName: 'ارض جديدة',
        elevationM: 810,
        version: 2,
      });

      findByIdMock.mockResolvedValue(existing);
      updateWithVersionMock.mockResolvedValue(updated);

      const result = await service.update(
        existing.id,
        {
          version: 1,
          nameAr: 'أرض جَديدة',
          elevationM: 810,
          latitude: 31.99,
        },
        actor,
      );

      expect(updateWithVersionMock).toHaveBeenCalledWith(
        existing.id,
        1,
        expect.objectContaining({
          nameAr: 'أرض جَديدة',
          normalizedName: 'ارض جديده',
          elevationM: 810,
          location: { type: 'Point', coordinates: [35.1987, 31.99] },
        }),
        fakeManager,
      );
      expect(recordAuditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'update',
          entity: 'villages',
          entityId: existing.id,
        }),
        fakeManager,
      );
      expect(cacheBumpVersionMock).toHaveBeenCalledWith('villages:collection');
      expect(cacheDelMock).toHaveBeenCalledWith(
        `villages:detail:${existing.id}`,
      );
      expect(result.version).toBe(2);
    });

    it('throws ConflictException when expected version does not match existing version', async () => {
      findByIdMock.mockResolvedValue(makeVillage({ version: 3 }));

      await expect(
        service.update(
          '22222222-2222-4222-8222-222222222222',
          { version: 2, nameEn: 'Stale Update' },
          actor,
        ),
      ).rejects.toThrow(ConflictException);

      expect(updateWithVersionMock).not.toHaveBeenCalled();
      expect(cacheBumpVersionMock).not.toHaveBeenCalled();
      expect(cacheDelMock).not.toHaveBeenCalled();
    });

    it('throws ConflictException when atomic updateWithVersion affects 0 rows', async () => {
      findByIdMock.mockResolvedValue(makeVillage({ version: 1 }));
      updateWithVersionMock.mockResolvedValue(null);

      await expect(
        service.update(
          '22222222-2222-4222-8222-222222222222',
          { version: 1, nameEn: 'Race Update' },
          actor,
        ),
      ).rejects.toThrow(ConflictException);

      expect(recordAuditMock).not.toHaveBeenCalled();
      expect(cacheBumpVersionMock).not.toHaveBeenCalled();
    });

    it('throws BadRequestException if only latitude is provided when existing location is missing', async () => {
      findByIdMock.mockResolvedValue(makeVillage({ location: undefined }));

      await expect(
        service.update(
          '22222222-2222-4222-8222-222222222222',
          { version: 1, latitude: 31.97 },
          actor,
        ),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFoundException when village does not exist', async () => {
      findByIdMock.mockResolvedValue(null);

      await expect(
        service.update('missing-id', { version: 1, nameEn: 'Test' }, actor),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('soft deletes village, records delete audit log, and invalidates cache', async () => {
      const existing = makeVillage();
      findByIdMock.mockResolvedValue(existing);
      softDeleteMock.mockResolvedValue(undefined);

      await service.remove(existing.id, actor);

      expect(softDeleteMock).toHaveBeenCalledWith(existing.id, fakeManager);
      expect(recordAuditMock).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'delete',
          entity: 'villages',
          entityId: existing.id,
          after: null,
        }),
        fakeManager,
      );
      expect(cacheBumpVersionMock).toHaveBeenCalledWith('villages:collection');
      expect(cacheDelMock).toHaveBeenCalledWith(
        `villages:detail:${existing.id}`,
      );
    });

    it('throws NotFoundException if village does not exist', async () => {
      findByIdMock.mockResolvedValue(null);

      await expect(service.remove('missing-id', actor)).rejects.toThrow(
        NotFoundException,
      );
      expect(softDeleteMock).not.toHaveBeenCalled();
      expect(cacheBumpVersionMock).not.toHaveBeenCalled();
    });
  });

  describe('findNearbyVillages & searchVillagesByName', () => {
    it('passes radius in meters, formats distanceKm to 3 decimals, and caches with 60s TTL', async () => {
      const rows: RawVillageSearchRow[] = [
        {
          id: 'v-1',
          name_ar: 'بيرزيت',
          name_en: 'Birzeit',
          normalized_name: 'بيرزيت',
          governorate_id: null,
          municipality_id: null,
          location: { type: 'Point', coordinates: [35.1987, 31.9712] },
          elevation_m: 780,
          area_km2: '4.50',
          distance_km: '1.23456',
        },
      ];
      findNearbyMock.mockResolvedValue(rows);

      const result = await service.findNearbyVillages(31.97, 35.19, 5, 10);

      expect(findNearbyMock).toHaveBeenCalledWith(31.97, 35.19, 5000, 10);
      expect(result[0].distanceKm).toBe(1.235);
      expect(result[0].areaKm2).toBe(4.5);
      expect(cacheSetMock).toHaveBeenCalledWith(
        'villages:nearby:v0:lat=31.9700:lng=35.1900:r=5.00:l=10',
        result,
        60,
      );
    });

    it('normalizes search query, formats similarity to 4 decimals, and caches with 60s TTL', async () => {
      const rows: RawVillageSearchRow[] = [
        {
          id: 'v-1',
          name_ar: 'بيرزيت',
          name_en: 'Birzeit',
          normalized_name: 'بيرزيت',
          governorate_id: null,
          municipality_id: null,
          location: null,
          elevation_m: null,
          area_km2: null,
          similarity: '0.857142',
        },
      ];
      searchByNormalizedNameMock.mockResolvedValue(rows);

      const result = await service.searchVillagesByName('بِيرزَيت', 15);

      expect(searchByNormalizedNameMock).toHaveBeenCalledWith('بيرزيت', 15);
      expect(result[0].similarity).toBe(0.8571);
      expect(cacheSetMock).toHaveBeenCalledWith(
        `villages:search:v0:q=${encodeURIComponent('بيرزيت')}:l=15`,
        result,
        60,
      );
    });
  });
});