import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageEntity } from './entities/village.entity';
import { VillagesService } from './villages.service';

describe('VillagesService', () => {
  let service: VillagesService;
  let audit: { record: jest.Mock };
  let mockManager: { getRepository: jest.Mock };
  let mockVillageRepo: {
    create: jest.Mock;
    save: jest.Mock;
    createQueryBuilder: jest.Mock;
  };

  const mockActor = {
    sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    email: 'editor@qaryati.test',
    role: 'editor',
  } as CurrentUserPayload;

  beforeEach(async () => {
    mockVillageRepo = {
      create: jest.fn((data: Partial<VillageEntity>) => ({
        id: '44444444-4444-4444-4444-444444444444',
        ...data,
      })),
      save: jest.fn((entity: VillageEntity) => Promise.resolve(entity)),
      createQueryBuilder: jest.fn(),
    };

    mockManager = {
      getRepository: jest.fn().mockReturnValue(mockVillageRepo),
    };

    const mockDataSource = {
      transaction: jest.fn((cb: (manager: unknown) => Promise<unknown>) =>
        cb(mockManager),
      ),
    };
    audit = { record: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VillagesService,
        { provide: getRepositoryToken(VillageEntity), useValue: mockVillageRepo },
        { provide: DataSource, useValue: mockDataSource },
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = module.get<VillagesService>(VillagesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates a village with GeoJSON [lng, lat] coordinates and records an audit entry', async () => {
    const saved = await service.create(
      {
        nameAr: 'بيرزيت',
        nameEn: 'Birzeit',
        latitude: 31.97,
        longitude: 35.2,
      },
      mockActor,
    );

    expect(saved.location).toEqual({
      type: 'Point',
      coordinates: [35.2, 31.97],
    });
    expect(saved.createdBy).toBe(mockActor.sub);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: mockActor.sub,
        action: 'create',
        entity: 'villages',
        entityId: saved.id,
      }),
      mockManager,
    );
  });
});