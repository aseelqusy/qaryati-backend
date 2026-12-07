import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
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

  it('create() saves the facility with villageId and createdBy', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.create.mockResolvedValue({ id: 'f1' });
    const result = await service.create(
      'v1',
      { type: FacilityType.SCHOOL, name: 'مدرسة' },
      'u1',
    );
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        villageId: 'v1',
        name: 'مدرسة',
        createdBy: 'u1',
      }),
    );
    expect(result).toEqual({ id: 'f1' });
  });

  it('findByVillage() returns items with pagination info', async () => {
    repo.villageExists.mockResolvedValue(true);
    repo.findByVillage.mockResolvedValue([[{ id: 'f1' }], 1]);
    const result = await service.findByVillage('v1', { page: 1, size: 20 });
    expect(result).toEqual({
      items: [{ id: 'f1' }],
      total: 1,
      page: 1,
      size: 20,
    });
  });

  it('update() throws 400 when no fields are provided', async () => {
    await expect(service.update('f1', {}, 'u1', 'editor')).rejects.toThrow(
      BadRequestException,
    );
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('update() throws 404 when facility does not exist', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(
      service.update('x', { name: 'جديد' }, 'u1', 'editor'),
    ).rejects.toThrow(NotFoundException);
  });

  it('update() throws 403 when an editor is not the owner', async () => {
    repo.findById.mockResolvedValue({ id: 'f1', createdBy: 'u2' });
    await expect(
      service.update('f1', { name: 'جديد' }, 'u1', 'editor'),
    ).rejects.toThrow(ForbiddenException);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it.each([
    ['editor', 'u1'],
    ['verifier', 'u2'],
    ['admin', 'u2'],
  ] as const)('update() allows %s (owner: %s)', async (role, ownerId) => {
    repo.findById.mockResolvedValue({ id: 'f1', createdBy: ownerId });
    repo.update.mockResolvedValue({ id: 'f1', name: 'جديد' });
    await service.update('f1', { name: 'جديد' }, 'u1', role);
    expect(repo.update).toHaveBeenCalledWith('f1', { name: 'جديد' });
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
