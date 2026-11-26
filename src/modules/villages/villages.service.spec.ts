import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { VillagesService } from './villages.service';
import {
  IVillagesRepository,
  VILLAGES_REPOSITORY,
} from './repositories/villages.repository.interface';
import { VillageEntity } from './entities/village.entity';

describe('VillagesService', () => {
  let service: VillagesService;
  let repo: jest.Mocked<IVillagesRepository>;

  const mockVillage: VillageEntity = {
    id: '11111111-1111-1111-1111-111111111111',
    nameAr: 'بيت فوريك',
    nameEn: 'Beit Furik',
    normalizedName: 'بيت فوريك',
    location: { type: 'Point', coordinates: [35.335, 32.175] },
    elevationM: 540,
    areaKm2: 12.5,
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as VillageEntity;

  beforeEach(async () => {
    const mockRepo: jest.Mocked<IVillagesRepository> = {
      findAll: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      findNearby: jest.fn(),
      searchByName: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VillagesService,
        { provide: VILLAGES_REPOSITORY, useValue: mockRepo },
      ],
    }).compile();

    service = module.get<VillagesService>(VillagesService);
    repo = module.get(VILLAGES_REPOSITORY);
  });

  it('creates a village with GeoJSON [lng, lat] coordinates and normalized Arabic name', async () => {
    repo.create.mockResolvedValue(mockVillage);

    const result = await service.create({
      nameAr: 'بَيْت فُورِيك',
      nameEn: 'Beit Furik',
      latitude: 32.175,
      longitude: 35.335,
    });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        location: { type: 'Point', coordinates: [35.335, 32.175] },
      }),
    );
    expect(result.latitude).toBe(32.175);
    expect(result.longitude).toBe(35.335);
  });

  it('returns nearby villages mapped with distanceKm', async () => {
    repo.findNearby.mockResolvedValue([
      { village: mockVillage, distanceKm: 4.25 },
    ]);

    const result = await service.findNearbyVillages(32.2, 35.3, 10, 10);
    expect(repo.findNearby).toHaveBeenCalledWith(32.2, 35.3, 10, 10);
    expect(result).toHaveLength(1);
    expect(result[0].distanceKm).toBe(4.25);
    expect(result[0].nameEn).toBe('Beit Furik');
  });

  it('searches villages with normalized Arabic query', async () => {
    repo.searchByName.mockResolvedValue([mockVillage]);

    const result = await service.searchVillagesByName('بَيْت فُورِيك', 15);
    expect(repo.searchByName).toHaveBeenCalledWith(
      expect.any(String),
      'بَيْت فُورِيك',
      15,
    );
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(mockVillage.id);
  });

  it('throws NotFoundException when village id does not exist', async () => {
    repo.findById.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws BadRequestException when updating only latitude without longitude', async () => {
    repo.findById.mockResolvedValue(mockVillage);

    await expect(
      service.update(mockVillage.id, { latitude: 32.2 }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns paginated village list', async () => {
    repo.findAll.mockResolvedValue({ items: [mockVillage], total: 1 });

    const result = await service.findAll({ page: 1, limit: 20 });
    expect(result.data).toHaveLength(1);
    expect(result.meta).toEqual({
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });
  });
});