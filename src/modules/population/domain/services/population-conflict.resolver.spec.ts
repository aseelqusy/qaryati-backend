
import {
  PopulationConflictResolver,
  type PopulationCandidate,
} from './population-conflict.resolver';

import { PopulationRecord } from '../entities/population-record.entity';
import { PopulationStatus } from '../entities/population-status.enum';

describe('PopulationConflictResolver', () => {
  function candidate(
    id: string,
    status: PopulationStatus,
    reliability: number,
    updatedAt: string = '2026-01-01',
  ): PopulationCandidate {
    return {
      record: {
        toPrimitives: () => ({
          id,
          status,
          updatedAt: new Date(updatedAt),
        }),
      } as unknown as PopulationRecord,

      reliability,
    };
  }

  it('should return no primary for empty records', () => {
    const result = PopulationConflictResolver.resolve([]);

    expect(result.primary).toBeNull();
    expect(result.alternatives).toEqual([]);
    expect(result.hasAlternatives).toBe(false);
  });

  it('should prioritize verified records', () => {
    const verified = candidate(
      'a', PopulationStatus.VERIFIED, 2,
    );

    const pending = candidate(
      'b', PopulationStatus.PENDING, 5,
    );

    const result = PopulationConflictResolver.resolve([
      pending,
      verified,
    ]);

    expect(result.primary).toBe(verified);
    expect(result.alternatives).toEqual([pending]);
    expect(result.hasAlternatives).toBe(true);
  });

  it('should prioritize higher source reliability', () => {
    const first = candidate(
      'a', PopulationStatus.VERIFIED, 3,
    );

    const second = candidate(
      'b', PopulationStatus.VERIFIED, 5,
    );

    const result = PopulationConflictResolver.resolve([
      first,
      second,
    ]);

    expect(result.primary).toBe(second);
    expect(result.alternatives).toEqual([first]);
  });

  it('should prioritize newer records when reliability is equal', () => {
    const oldRecord = candidate(
      'a', PopulationStatus.VERIFIED, 5, '2025-01-01',
    );

    const newRecord = candidate(
      'b', PopulationStatus.VERIFIED, 5, '2026-01-01',
    );

    const result = PopulationConflictResolver.resolve([
      oldRecord,
      newRecord,
    ]);

    expect(result.primary).toBe(newRecord);
  });

  it('should use record ID to resolve ties', () => {
    const first = candidate(
      'a', PopulationStatus.VERIFIED, 5,
    );

    const second = candidate(
      'b', PopulationStatus.VERIFIED, 5,
    );

    const result = PopulationConflictResolver.resolve([
      second,
      first,
    ]);

    expect(result.primary).toBe(first);
  });

  it('should not select an unverified record as primary', () => {
    const pending = candidate(
      'a', PopulationStatus.PENDING, 5,
    );

    const rejected = candidate(
      'b', PopulationStatus.REJECTED, 4,
    );

    const result = PopulationConflictResolver.resolve([
      pending,
      rejected,
    ]);

    expect(result.primary).toBeNull();
    expect(result.alternatives).toHaveLength(2);
    expect(result.hasAlternatives).toBe(true);
  });

  it('should report no alternatives for one verified record', () => {
    const verified = candidate(
      'a', PopulationStatus.VERIFIED, 5,
    );

    const result = PopulationConflictResolver.resolve([
      verified,
    ]);

    expect(result.primary).toBe(verified);
    expect(result.alternatives).toEqual([]);
    expect(result.hasAlternatives).toBe(false);
  });
});
