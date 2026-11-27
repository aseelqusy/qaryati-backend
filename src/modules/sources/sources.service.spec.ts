
import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';

import { SourcesService } from './sources.service';
import { SourceEntity } from './entities/source.entity';

import type {
  SourcesRepository,
} from './repositories/sources.repository.interface';

describe('SourcesService', () => {
  let service: SourcesService;

  const repository = {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  const source = Object.assign(new SourceEntity(), {
    id: 'source-1',
    title: 'Population Census',
    author: null,
    publisher: 'Statistics Department',
    year: 2020,
    url: null,
    sourceType: 'report',
    reliability: 5,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
  });

  beforeEach(() => {
    jest.resetAllMocks();

    service = new SourcesService(
      repository as unknown as SourcesRepository,
    );
  });

  it('should create a source', async () => {
    const dto = {
      title: 'Population Census',
      sourceType: 'report',
      reliability: 5,
    };

    repository.create.mockResolvedValue(source);

    const result = await service.create(
      dto,
      'editor-1',
    );

    expect(repository.create).toHaveBeenCalledWith({
      ...dto,
      createdBy: 'editor-1',
    });

    expect(result.id).toBe(source.id);
    expect(result.title).toBe(dto.title);
    expect(result.reliability).toBe(5);
  });

  it('should return paginated sources', async () => {
    repository.findAll.mockResolvedValue([
      [source],
      21,
    ]);

    const result = await service.findAll(1, 20);

    expect(repository.findAll)
      .toHaveBeenCalledWith(1, 20);

    expect(result.data).toHaveLength(1);

    expect(result.meta).toEqual({
      page: 1,
      size: 20,
      total: 21,
      totalPages: 2,
    });
  });

  it('should use default pagination parameters', async () => {
    repository.findAll.mockResolvedValue([[], 0]);

    await service.findAll();

    expect(repository.findAll)
      .toHaveBeenCalledWith(1, 20);
  });

  it('should return empty results', async () => {
    repository.findAll.mockResolvedValue([[], 0]);

    const result = await service.findAll();

    expect(result.data).toEqual([]);
    expect(result.meta.total).toBe(0);
    expect(result.meta.totalPages).toBe(0);
  });

  it.each([
    [0, 20],
    [-1, 20],
    [1, 0],
    [1, -5],
    [1, 101],
    [1.5, 20],
    [1, 2.5],
    [NaN, 20],
    [Number.MAX_SAFE_INTEGER, 100],
  ])(
    'should reject invalid pagination: page=%s, size=%s',
    async (page, size) => {
      await expect(
        service.findAll(page, size),
      ).rejects.toThrow(BadRequestException);

      expect(repository.findAll)
        .not.toHaveBeenCalled();
    },
  );

  it('should find a source by ID', async () => {
    repository.findById.mockResolvedValue(source);

    const result = await service.findById('source-1');

    expect(result.id).toBe('source-1');
    expect(result.title).toBe('Population Census');
  });

  it('should reject a nonexistent source ID', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(
      service.findById('missing-source'),
    ).rejects.toThrow(NotFoundException);
  });

  it('should update a source', async () => {
    const updatedSource = {
      ...source,
      title: 'Updated Census',
    };

    repository.update.mockResolvedValue(true);

    repository.findById.mockResolvedValue(
      updatedSource,
    );

    const result = await service.update(
      'source-1',
      { title: 'Updated Census' },
    );

    expect(repository.update).toHaveBeenCalledWith(
      'source-1',
      { title: 'Updated Census' },
    );

    expect(result.title).toBe('Updated Census');
  });

  it('should reject an empty update', async () => {
    await expect(
      service.update('source-1', {}),
    ).rejects.toThrow(BadRequestException);

    expect(repository.update)
      .not.toHaveBeenCalled();
  });

  it('should reject updating a missing source', async () => {
    repository.update.mockResolvedValue(false);

    await expect(
      service.update('missing-source', {
        title: 'New Title',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
