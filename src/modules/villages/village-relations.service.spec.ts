import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { VillageRelationsService } from './village-relations.service';
import {
  IVillageRelationsRepository,
  VILLAGE_RELATIONS_REPOSITORY,
} from './repositories/village-relations.repository.interface';
import {
  VillageRelationEntity,
  VillageRelationType,
} from './entities/village-relation.entity';

describe('VillageRelationsService', () => {
  let service: VillageRelationsService;
  let repo: jest.Mocked<IVillageRelationsRepository>;
  let audit: { record: jest.Mock };
  let mockManager: Record<string, unknown>;

  const villageA = '11111111-1111-1111-1111-111111111111';
  const villageB = '22222222-2222-2222-2222-222222222222';
  const mockActor = {
    sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    email: 'editor@qaryati.test',
    role: 'editor',
  } as CurrentUserPayload;

  const mockRelation: VillageRelationEntity = {
    id: '33333333-3333-3333-3333-333333333333',
    villageId: villageA,
    relatedVillageId: villageB,
    relationType: VillageRelationType.NEIGHBOR,
    distanceKm: 3.5,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as VillageRelationEntity;

  beforeEach(async () => {
    const mockRepo: jest.Mocked<IVillageRelationsRepository> = {
      villageExists: jest.fn(),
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
        VillageRelationsService,
        { provide: VILLAGE_RELATIONS_REPOSITORY, useValue: mockRepo },
        { provide: DataSource, useValue: mockDataSource },
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = module.get<VillageRelationsService>(VillageRelationsService);
    repo = module.get(VILLAGE_RELATIONS_REPOSITORY);
  });

  it('lists relations mapped to response DTOs for an existing village', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findByVillageId.mockResolvedValue([mockRelation]);

    const result = await service.findByVillage(villageA);
    expect(result).toHaveLength(1);
    expect(result[0].relatedVillageId).toBe(villageB);
    expect(result[0].distanceKm).toBe(3.5);
  });

  it('throws BadRequestException when relating a village to itself', async () => {
    await expect(
      service.create(
        villageA,
        {
          relatedVillageId: villageA,
          relationType: VillageRelationType.NEIGHBOR,
        },
        mockActor,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when related village does not exist', async () => {
    repo.villageExists.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    await expect(
      service.create(
        villageA,
        {
          relatedVillageId: villageB,
          relationType: VillageRelationType.NEARBY_CITY,
        },
        mockActor,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ConflictException when relation already exists', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findDuplicate.mockResolvedValue(mockRelation);

    await expect(
      service.create(
        villageA,
        {
          relatedVillageId: villageB,
          relationType: VillageRelationType.NEIGHBOR,
        },
        mockActor,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('creates a village relation and records an audit entry when valid', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findDuplicate.mockResolvedValue(null);
    repo.create.mockResolvedValue(mockRelation);

    const result = await service.create(
      villageA,
      {
        relatedVillageId: villageB,
        relationType: VillageRelationType.NEIGHBOR,
        distanceKm: 3.5,
      },
      mockActor,
    );

    expect(result.id).toBe(mockRelation.id);
    expect(result.relationType).toBe(VillageRelationType.NEIGHBOR);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: mockActor.sub,
        action: 'create',
        entity: 'village_relations',
        entityId: mockRelation.id,
      }),
      mockManager,
    );
  });
});