import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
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
    jest.resetAllMocks();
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

  it('create() saves the activity with villageId and createdBy', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.create.mockResolvedValue({ id: 'a1' });
    const result = await service.create(
      'v1',
      { type: EconomicActivityType.CROP, name: 'زيتون' },
      'u1',
    );
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        villageId: 'v1',
        name: 'زيتون',
        createdBy: 'u1',
      }),
    );
    expect(result).toEqual({ id: 'a1' });
  });

  it('findByVillage() returns items with pagination info', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findByVillage.mockResolvedValue([[{ id: 'a1' }], 1]);
    const result = await service.findByVillage('v1', { page: 2, size: 10 });
    expect(result).toEqual({
      items: [{ id: 'a1' }],
      total: 1,
      page: 2,
      size: 10,
    });
  });

  it('update() throws 400 when no fields are provided', async () => {
    await expect(service.update('a1', {}, 'u1', 'editor')).rejects.toThrow(
      BadRequestException,
    );
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('update() throws 404 when activity does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(
      service.update('x', { name: 'جديد' }, 'u1', 'editor'),
    ).rejects.toThrow(NotFoundException);
  });

  it('update() throws 403 when an editor is not the owner', async () => {
    repo.findById.mockResolvedValue({ id: 'a1', createdBy: 'u2' });
    await expect(
      service.update('a1', { name: 'جديد' }, 'u1', 'editor'),
    ).rejects.toThrow(ForbiddenException);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it.each([
    ['editor', 'u1'],
    ['verifier', 'u2'],
    ['admin', 'u2'],
  ] as const)('update() allows %s (owner: %s)', async (role, ownerId) => {
    repo.findById.mockResolvedValue({ id: 'a1', createdBy: ownerId });
    repo.update.mockResolvedValue({ id: 'a1', name: 'جديد' });
    await service.update('a1', { name: 'جديد' }, 'u1', role);
    expect(repo.update).toHaveBeenCalledWith('a1', { name: 'جديد' });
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
