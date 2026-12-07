import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageNamesService } from './village-names.service';
import {
  IVillageNamesRepository,
  VILLAGE_NAMES_REPOSITORY,
} from './repositories/village-names.repository.interface';
import {
  VillageNameEntity,
  VillageNameType,
} from './entities/village-name.entity';

describe('VillageNamesService', () => {
  let service: VillageNamesService;
  let repo: jest.Mocked<IVillageNamesRepository>;
  let audit: { record: jest.Mock };
  let mockManager: Record<string, unknown>;

  const villageId = '11111111-1111-1111-1111-111111111111';
  const sourceId = '22222222-2222-2222-2222-222222222222';
  const mockActor = {
    sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    email: 'editor@qaryati.test',
    role: 'editor',
  } as CurrentUserPayload;

  const mockName: VillageNameEntity = {
    id: '33333333-3333-3333-3333-333333333333',
    villageId,
    name: 'Beit Furik',
    nameType: VillageNameType.TRANSLITERATION,
    language: 'en',
    notes: 'Common English spelling',
    sourceId,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as VillageNameEntity;

  beforeEach(async () => {
    const mockRepo: jest.Mocked<IVillageNamesRepository> = {
      villageExists: jest.fn(),
      sourceExists: jest.fn(),
      findByVillageId: jest.fn(),
      findById: jest.fn(),
      findDuplicate: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    mockManager = {};
    const mockDataSource = {
      transaction: jest.fn((cb: (manager: unknown) => Promise<unknown>) =>
        cb(mockManager),
      ),
    };
    audit = { record: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VillageNamesService,
        { provide: VILLAGE_NAMES_REPOSITORY, useValue: mockRepo },
        { provide: DataSource, useValue: mockDataSource },
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = module.get<VillageNamesService>(VillageNamesService);
    repo = module.get(VILLAGE_NAMES_REPOSITORY);
  });

  it('lists names mapped to response DTOs for an existing village', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findByVillageId.mockResolvedValue([mockName]);

    const result = await service.findByVillage(villageId);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Beit Furik');
    expect(result[0].sourceId).toBe(sourceId);
  });

  it('throws NotFoundException when village does not exist', async () => {
    repo.villageExists.mockResolvedValue(false);

    await expect(
      service.create(
        villageId,
        {
          name: 'Beit Furik',
          nameType: VillageNameType.TRANSLITERATION,
        },
        mockActor,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when sourceId does not exist', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.sourceExists.mockResolvedValue(false);

    await expect(
      service.create(
        villageId,
        {
          name: 'Beit Furik',
          nameType: VillageNameType.TRANSLITERATION,
          sourceId,
        },
        mockActor,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ConflictException when duplicate name and type exist', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.sourceExists.mockResolvedValue(true);
    repo.findDuplicate.mockResolvedValue(mockName);

    await expect(
      service.create(
        villageId,
        {
          name: 'Beit Furik',
          nameType: VillageNameType.TRANSLITERATION,
          sourceId,
        },
        mockActor,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('creates a village name and records an audit entry when valid', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.sourceExists.mockResolvedValue(true);
    repo.findDuplicate.mockResolvedValue(null);
    repo.create.mockResolvedValue(mockName);

    const result = await service.create(
      villageId,
      {
        name: 'Beit Furik',
        nameType: VillageNameType.TRANSLITERATION,
        language: 'en',
        sourceId,
      },
      mockActor,
    );

    expect(result.id).toBe(mockName.id);
    expect(result.nameType).toBe(VillageNameType.TRANSLITERATION);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: mockActor.sub,
        action: 'create',
        entity: 'village_names',
        entityId: mockName.id,
      }),
      mockManager,
    );
  });
});