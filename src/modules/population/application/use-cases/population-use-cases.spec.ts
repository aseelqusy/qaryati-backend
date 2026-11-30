
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { CreatePopulationUseCase } from './create-population.use-case';
import { UpdatePopulationUseCase } from './update-population.use-case';
import { VerifyPopulationUseCase } from './verify-population.use-case';
import { RejectPopulationUseCase } from './reject-population.use-case';
import { DeletePopulationUseCase } from './delete-population.use-case';
import { ReadPopulationUseCase } from './read-population.use-case';
import { PopulationGrowthUseCase } from './population-growth.use-case';

import { PopulationRecord } from '../../domain/entities/population-record.entity';
import { PopulationStatus } from '../../domain/entities/population-status.enum';

import type { PopulationRepositoryPort } from '../../domain/ports/population.repository.port';
import type { VillageLookupPort } from '../../domain/ports/village-lookup.port';
import type { SourceLookupPort } from '../../domain/ports/source-lookup.port';
import type { PopulationGrowthPort } from '../../domain/ports/population-growth.port';

describe('Population Use Cases', () => {
  const repository = {
    findById: jest.fn(),
    findByVillage: jest.fn(),
    findByVillageAndYear: jest.fn(),
    exists: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
  };

  const villageLookup = {
    exists: jest.fn(),
  };

  const sourceLookup = {
    findById: jest.fn(),
  };

  const growth = {
    getGrowthReport: jest.fn(),
  };

  const repo =
    repository as unknown as PopulationRepositoryPort;

  const villages =
    villageLookup as unknown as VillageLookupPort;

  const sources =
    sourceLookup as unknown as SourceLookupPort;

  const growthPort =
    growth as unknown as PopulationGrowthPort;

  const create = new CreatePopulationUseCase(
    repo, villages, sources,
  );

  const update = new UpdatePopulationUseCase(
    repo, sources,
  );

  const verify = new VerifyPopulationUseCase(repo);

  const reject = new RejectPopulationUseCase(repo);

  const remove = new DeletePopulationUseCase(repo);

  const read = new ReadPopulationUseCase(
    repo, villages, sources,
  );

  const growthReport = new PopulationGrowthUseCase(
    growthPort, villages,
  );

  let record: PopulationRecord;

  const createCommand = {
    villageId: 'village-1',
    value: 5000,
    referenceYear: 2020,
    sourceId: 'source-1',
    createdBy: 'editor-1',
  };

  const reviewCommand = {
    id: 'record-1',
    expectedVersion: 1,
    userId: 'verifier-1',
    role: 'verifier' as const,
  };

  const updateCommand = {
    id: 'record-1',
    expectedVersion: 1,
    userId: 'editor-1',
    role: 'editor' as const,
    value: 6000,
  };

  const deleteCommand = {
    id: 'record-1',
    expectedVersion: 1,
    userId: 'admin-1',
    role: 'admin' as const,
  };

  beforeEach(() => {
    jest.resetAllMocks();

    record = PopulationRecord.create(
      'record-1',
      'village-1',
      5000,
      2020,
      'source-1',
      'editor-1',
    );

    villageLookup.exists.mockResolvedValue(true);

    sourceLookup.findById.mockResolvedValue({
      id: 'source-1',
      reliability: 5,
    });

    repository.exists.mockResolvedValue(false);
    repository.findById.mockResolvedValue(record);
    repository.findByVillage.mockResolvedValue([record]);

    repository.findByVillageAndYear
      .mockResolvedValue([]);

    repository.create.mockImplementation(
      async (value: PopulationRecord) => value,
    );

    repository.update.mockResolvedValue(true);
    repository.softDelete.mockResolvedValue(true);

    growth.getGrowthReport.mockResolvedValue([]);
  });

  describe('CreatePopulationUseCase', () => {
    it('should create a pending record', async () => {
      const result = await create.execute(createCommand);

      expect(result.record.toPrimitives().status)
        .toBe(PopulationStatus.PENDING);

      expect(result.record.toPrimitives().value)
        .toBe(5000);

      expect(repository.create)
        .toHaveBeenCalledTimes(1);

      expect(result.warnings).toEqual([]);
    });

    it('should reject invalid population values', async () => {
      await expect(
        create.execute({
          ...createCommand,
          value: -100,
        }),
      ).rejects.toThrow(BadRequestException);

      expect(repository.create)
        .not.toHaveBeenCalled();
    });

    it('should reject a missing village', async () => {
      villageLookup.exists.mockResolvedValue(false);

      await expect(
        create.execute(createCommand),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject a missing source', async () => {
      sourceLookup.findById.mockResolvedValue(null);

      await expect(
        create.execute(createCommand),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject duplicate records', async () => {
      repository.exists.mockResolvedValue(true);

      await expect(
        create.execute(createCommand),
      ).rejects.toThrow(ConflictException);

      expect(repository.create)
        .not.toHaveBeenCalled();
    });
  });

  describe('UpdatePopulationUseCase', () => {
    it('should allow editors to update their own records', async () => {
      const result = await update.execute(updateCommand);

      expect(result.record.toPrimitives().value)
        .toBe(6000);

      expect(repository.update)
        .toHaveBeenCalledWith(record, 1);
    });

    it('should forbid viewers from updating records', async () => {
      await expect(
        update.execute({
          ...updateCommand,
          role: 'viewer',
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(repository.update)
        .not.toHaveBeenCalled();
    });

    it('should forbid editors from updating other records', async () => {
      await expect(
        update.execute({
          ...updateCommand,
          userId: 'another-editor',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject stale versions', async () => {
      await expect(
        update.execute({
          ...updateCommand,
          expectedVersion: 2,
        }),
      ).rejects.toThrow(ConflictException);

      expect(repository.update)
        .not.toHaveBeenCalled();
    });

    it('should reject concurrent modification', async () => {
      repository.update.mockResolvedValue(false);

      await expect(
        update.execute(updateCommand),
      ).rejects.toThrow(ConflictException);
    });

    it('should reset verified records to pending', async () => {
      record.verify('verifier-1');

      const result = await update.execute(updateCommand);

      expect(result.record.toPrimitives().status)
        .toBe(PopulationStatus.PENDING);

      expect(result.record.toPrimitives().verifiedBy)
        .toBeNull();
    });

    it('should avoid unnecessary updates', async () => {
      await update.execute({
        ...updateCommand,
        value: 5000,
      });

      expect(repository.update)
        .not.toHaveBeenCalled();
    });

    it('should reject duplicate updates', async () => {
      repository.exists.mockResolvedValue(true);

      await expect(
        update.execute(updateCommand),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('VerifyPopulationUseCase', () => {
    it('should allow verifiers to verify records', async () => {
      const result = await verify.execute(reviewCommand);

      expect(result.toPrimitives().status)
        .toBe(PopulationStatus.VERIFIED);

      expect(result.toPrimitives().verifiedBy)
        .toBe('verifier-1');
    });

    it('should forbid editors from verifying records', async () => {
      await expect(
        verify.execute({
          ...reviewCommand,
          role: 'editor',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject stale versions', async () => {
      await expect(
        verify.execute({
          ...reviewCommand,
          expectedVersion: 2,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should reject concurrent verification conflicts', async () => {
      repository.update.mockResolvedValue(false);

      await expect(
        verify.execute(reviewCommand),
      ).rejects.toThrow(ConflictException);
    });

    it('should not verify an already verified record', async () => {
      record.verify('verifier-1');

      await expect(
        verify.execute(reviewCommand),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('RejectPopulationUseCase', () => {
    it('should reject a record with a reason', async () => {
      const result = await reject.execute({
        ...reviewCommand,
        reason: 'Incorrect population data',
      });

      expect(result.toPrimitives().status)
        .toBe(PopulationStatus.REJECTED);

      expect(result.toPrimitives().rejectionReason)
        .toBe('Incorrect population data');
    });

    it('should require a rejection reason', async () => {
      await expect(
        reject.execute({
          ...reviewCommand,
          reason: '   ',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should forbid editors from rejecting records', async () => {
      await expect(
        reject.execute({
          ...reviewCommand,
          role: 'editor',
          reason: 'Incorrect data',
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject stale versions', async () => {
      await expect(
        reject.execute({
          ...reviewCommand,
          expectedVersion: 2,
          reason: 'Incorrect data',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('DeletePopulationUseCase', () => {
    it('should allow admins to delete records', async () => {
      await remove.execute(deleteCommand);

      expect(repository.softDelete)
        .toHaveBeenCalledWith('record-1', 1);
    });

    it('should forbid editors from deleting records', async () => {
      await expect(
        remove.execute({
          ...deleteCommand,
          role: 'editor',
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(repository.softDelete)
        .not.toHaveBeenCalled();
    });

    it('should reject stale versions', async () => {
      await expect(
        remove.execute({
          ...deleteCommand,
          expectedVersion: 2,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should reject concurrent deletion conflicts', async () => {
      repository.softDelete.mockResolvedValue(false);

      await expect(
        remove.execute(deleteCommand),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('ReadPopulationUseCase', () => {
    it('should batch load unique sources and preserve conflict resolution', async () => {
  const first = PopulationRecord.create(
    'record-1',
    'village-1',
    5000,
    2020,
    'source-1',
    'editor-1',
  );

  const second = PopulationRecord.create(
    'record-2',
    'village-1',
    6000,
    2020,
    'source-2',
    'editor-1',
  );

  const third = PopulationRecord.create(
    'record-3',
    'village-1',
    5500,
    2021,
    'source-1',
    'editor-1',
  );

  first.verify('verifier-1');
  second.verify('verifier-1');
  third.verify('verifier-1');

  repository.findByVillage.mockResolvedValue([
    first,
    second,
    third,
  ]);

  const batchLookup = {
    findById: jest.fn(),
    findByIds: jest.fn().mockResolvedValue([
      { id: 'source-1', reliability: 5 },
      { id: 'source-2', reliability: 3 },
    ]),
  };

  const batchRead = new ReadPopulationUseCase(
    repo,
    villages,
    batchLookup,
  );

  const result = await batchRead.execute('village-1');

  expect(batchLookup.findByIds)
    .toHaveBeenCalledTimes(1);

  expect(batchLookup.findByIds)
    .toHaveBeenCalledWith(['source-1', 'source-2']);

  expect(batchLookup.findById)
    .not.toHaveBeenCalled();

  expect(result).toHaveLength(2);

  expect(result[0].primary?.id).toBe('record-1');

  expect(result[0].alternatives[0].id)
    .toBe('record-2');

  expect(result[0].hasAlternatives).toBe(true);

  expect(result[1].primary?.id).toBe('record-3');
});
    it('should hide pending records from viewers', async () => {
      const result = await read.execute('village-1');

      expect(result).toEqual([]);
    });

    it('should show pending records to editors', async () => {
      const result = await read.execute(
        'village-1',
        'editor',
      );

      expect(result).toHaveLength(1);
      expect(result[0].primary).toBeNull();

      expect(result[0].alternatives[0].status)
        .toBe(PopulationStatus.PENDING);
    });

    it('should show verified records to viewers', async () => {
      record.verify('verifier-1');

      const result = await read.execute('village-1');

      expect(result).toHaveLength(1);

      expect(result[0].primary?.value).toBe(5000);
    });

    it('should reject missing villages', async () => {
      villageLookup.exists.mockResolvedValue(false);

      await expect(
        read.execute('missing-village'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('PopulationGrowthUseCase', () => {
    it('should request the population growth report', async () => {
      const result = await growthReport.execute(
        'village-1',
      );

      expect(result).toEqual([]);

      expect(growth.getGrowthReport)
        .toHaveBeenCalledWith('village-1');
    });

    it('should reject missing villages', async () => {
      villageLookup.exists.mockResolvedValue(false);

      await expect(
        growthReport.execute('missing-village'),
      ).rejects.toThrow(NotFoundException);

      expect(growth.getGrowthReport)
        .not.toHaveBeenCalled();
    });
  });
});
