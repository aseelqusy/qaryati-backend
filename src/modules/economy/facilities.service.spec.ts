import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FacilitiesService } from './facilities.service';
import { FACILITIES_REPOSITORY } from './repositories/facilities.repository.interface';
import { FacilityType } from './entities/facility.entity';

describe('FacilitiesService', () => {
  let service: FacilitiesService;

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
        FacilitiesService,
        { provide: FACILITIES_REPOSITORY, useValue: repo },
      ],
    }).compile();
    service = module.get(FacilitiesService);
  });

  it('create() throws 404 when village does not exist', async () => {
    repo.villageExists.mockResolvedValue(false);
    await expect(
      service.create('v1', { type: FacilityType.SCHOOL, name: 'مدرسة' }),
    ).rejects.toThrow(NotFoundException);
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('create() saves the facility with villageId', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.create.mockResolvedValue({ id: 'f1' });
    const result = await service.create('v1', {
      type: FacilityType.SCHOOL,
      name: 'مدرسة',
    });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ villageId: 'v1', name: 'مدرسة' }),
    );
    expect(result).toEqual({ id: 'f1' });
  });

  it('findByVillage() returns items with pagination info', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findByVillage.mockResolvedValue([[{ id: 'f1' }], 1]);
    const result = await service.findByVillage('v1', { page: 1, size: 20 });
    expect(result).toEqual({ items: [{ id: 'f1' }], total: 1, page: 1, size: 20 });
  });

  it('update() throws 404 when facility does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.update('x', { name: 'جديد' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('remove() soft deletes an existing facility', async () => {
    repo.findById.mockResolvedValue({ id: 'f1' });
    repo.softDelete.mockResolvedValue(true);
    await service.remove('f1');
    expect(repo.softDelete).toHaveBeenCalledWith('f1');
  });

  it('remove() throws 404 when facility does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.remove('x')).rejects.toThrow(NotFoundException);
  });
});