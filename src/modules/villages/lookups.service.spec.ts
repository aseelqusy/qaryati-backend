import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { AuditService } from '../../common/audit/audit-service.port';
import type { CurrentUserPayload } from '../../common/decorators/current-user.decorator';
import { LookupsService } from './lookups.service';
import {
  ILookupsRepository,
  LOOKUPS_REPOSITORY,
} from './repositories/lookups.repository.interface';
import { GovernorateEntity } from './entities/governorate.entity';
import { MunicipalityEntity } from './entities/municipality.entity';

describe('LookupsService', () => {
  let service: LookupsService;
  let repo: jest.Mocked<ILookupsRepository>;
  let audit: { record: jest.Mock };
  let mockManager: Record<string, unknown>;

  const mockActor = {
    sub: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    email: 'editor@qaryati.test',
    role: 'editor',
  } as CurrentUserPayload;

  const mockGovernorate: GovernorateEntity = {
    id: '11111111-1111-1111-1111-111111111111',
    nameAr: 'رام الله والبيرة',
    nameEn: 'Ramallah and Al-Bireh',
    municipalities: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockMunicipality: MunicipalityEntity = {
    id: '22222222-2222-2222-2222-222222222222',
    governorateId: mockGovernorate.id,
    governorate: mockGovernorate,
    nameAr: 'بلدية بيرزيت',
    nameEn: 'Birzeit Municipality',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockRepo: jest.Mocked<ILookupsRepository> = {
      findAllGovernorates: jest.fn(),
      findGovernorateById: jest.fn(),
      findGovernorateByNames: jest.fn(),
      createGovernorate: jest.fn(),
      saveGovernorate: jest.fn(),
      findMunicipalities: jest.fn(),
      findMunicipalityById: jest.fn(),
      createMunicipality: jest.fn(),
      saveMunicipality: jest.fn(),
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
        LookupsService,
        { provide: LOOKUPS_REPOSITORY, useValue: mockRepo },
        { provide: DataSource, useValue: mockDataSource },
        { provide: AuditService, useValue: audit },
      ],
    }).compile();

    service = module.get<LookupsService>(LookupsService);
    repo = module.get(LOOKUPS_REPOSITORY);
  });

  it('lists governorates mapped to response DTOs', async () => {
    repo.findAllGovernorates.mockResolvedValue([mockGovernorate]);
    const result = await service.findAllGovernorates();
    expect(result).toHaveLength(1);
    expect(result[0].nameEn).toBe('Ramallah and Al-Bireh');
  });

  it('throws ConflictException when creating a duplicate governorate', async () => {
    repo.findGovernorateByNames.mockResolvedValue(mockGovernorate);
    await expect(
      service.createGovernorate(
        {
          nameAr: 'رام الله والبيرة',
          nameEn: 'Ramallah and Al-Bireh',
        },
        mockActor,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('throws NotFoundException when creating a municipality with unknown governorateId', async () => {
    repo.findGovernorateById.mockResolvedValue(null);
    await expect(
      service.createMunicipality(
        {
          governorateId: '99999999-9999-9999-9999-999999999999',
          nameAr: 'بلدية بيرزيت',
          nameEn: 'Birzeit Municipality',
        },
        mockActor,
      ),
    ).rejects.toThrow(NotFoundException);
  });

  it('creates a municipality and records an audit entry when governorate exists', async () => {
    repo.findGovernorateById.mockResolvedValue(mockGovernorate);
    repo.createMunicipality.mockResolvedValue(mockMunicipality);

    const result = await service.createMunicipality(
      {
        governorateId: mockGovernorate.id,
        nameAr: 'بلدية بيرزيت',
        nameEn: 'Birzeit Municipality',
      },
      mockActor,
    );

    expect(result.id).toBe(mockMunicipality.id);
    expect(result.governorateId).toBe(mockGovernorate.id);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: mockActor.sub,
        action: 'create',
        entity: 'municipalities',
        entityId: mockMunicipality.id,
      }),
      mockManager,
    );
  });
});