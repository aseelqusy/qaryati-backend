import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EconomicActivitiesService } from './economic-activities.service';
import { ECONOMIC_ACTIVITIES_REPOSITORY } from './repositories/economic-activities.repository.interface';
import { EconomicActivityType } from './entities/economic-activity.entity';

describe('EconomicActivitiesService', () => {
  let service: EconomicActivitiesService;

  const repo = {
    findByVillage: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    villageExists: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        EconomicActivitiesService,
        { provide: ECONOMIC_ACTIVITIES_REPOSITORY, useValue: repo },
      ],
    }).compile();
    service = module.get(EconomicActivitiesService);
  });

  it('create() throws 404 when village does not exist', async () => {
    repo.villageExists.mockResolvedValue(false);
    await expect(
      service.create('v1', { type: EconomicActivityType.CROP, name: 'زيتون' }),
    ).rejects.toThrow(NotFoundException);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('create() saves the activity with villageId', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.create.mockResolvedValue({ id: 'a1' });
    const result = await service.create('v1', {
      type: EconomicActivityType.CROP,
      name: 'زيتون',
    });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ villageId: 'v1', name: 'زيتون' }),
    );
    expect(result).toEqual({ id: 'a1' });
  });

  it('findByVillage() returns items with pagination info', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findByVillage.mockResolvedValue([[{ id: 'a1' }], 1]);
    const result = await service.findByVillage('v1', { page: 2, size: 10 });
    expect(result).toEqual({ items: [{ id: 'a1' }], total: 1, page: 2, size: 10 });
  });

  it('update() throws 404 when activity does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.update('x', { name: 'جديد' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('remove() soft deletes an existing activity', async () => {
    repo.findById.mockResolvedValue({ id: 'a1' });
    repo.softDelete.mockResolvedValue(true);
    await service.remove('a1');
    expect(repo.softDelete).toHaveBeenCalledWith('a1');
  });

  it('remove() throws 404 when activity does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.remove('x')).rejects.toThrow(NotFoundException);
  });
});