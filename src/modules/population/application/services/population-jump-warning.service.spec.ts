import { describe, it, expect, jest } from '@jest/globals';

import { PopulationJumpWarningService } from './population-jump-warning.service';
import type { PopulationRepositoryPort } from '../../domain/ports/population.repository.port';
import type { SourceLookupPort } from '../../domain/ports/source-lookup.port';

describe('PopulationJumpWarningService batch lookup', () => {
  const villageId = '92bb0000-0000-4000-8000-000000000001';

  it('loads both adjacent years using one batch query', async () => {
    const batch = jest.fn(async () => []);
    const single = jest.fn(async () => []);

    const repository = {
      findByVillageAndYears: batch,
      findByVillageAndYear: single,
    } as unknown as PopulationRepositoryPort;

    const sourceLookup = {
      findById: jest.fn(),
    } as unknown as SourceLookupPort;

    const warnings = await PopulationJumpWarningService.check(
      repository,
      sourceLookup,
      villageId,
      2000,
      1500,
    );

    expect(batch).toHaveBeenCalledTimes(1);
    expect(batch).toHaveBeenCalledWith(villageId, [1999, 2001]);
    expect(single).not.toHaveBeenCalled();
    expect(warnings).toEqual([]);
  });

  it('preserves compatibility with single-year lookup', async () => {
    const single = jest.fn(async () => []);

    const repository = {
      findByVillageAndYear: single,
    } as unknown as PopulationRepositoryPort;

    const sourceLookup = {
      findById: jest.fn(),
    } as unknown as SourceLookupPort;

    const warnings = await PopulationJumpWarningService.check(
      repository,
      sourceLookup,
      villageId,
      2000,
      1500,
    );

    expect(single).toHaveBeenCalledTimes(2);
    expect(warnings).toEqual([]);
  });
});
